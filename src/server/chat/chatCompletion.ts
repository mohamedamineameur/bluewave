import type { ChatCompletionMessageParam, ChatCompletionTool } from "openai/resources/chat/completions";

import type { AppLocale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/paths";

import type { ChatToolContext } from "./chatToolHandlers";
import { dispatchToolCall } from "./chatToolHandlers";
import { chatCompletionModel, getOpenAI } from "./openaiClient";
import {
  cannedEmergencyReply,
  cannedOffTopicReply,
  looksLikeArithmeticTriviaBait,
  looksLikeLifeThreatOrMedicalEmergency,
} from "./chatPolicyGuards";
import { formatContextBlock, retrieveKnowledgeChunks } from "./ragRetrieval";
import { detectResponseLocale } from "./detectResponseLocale";

const MAX_TOOL_ROUNDS = 5;
const MAX_HISTORY_MESSAGES = 20;

export type ChatDialogMessage = {
  role: "user" | "assistant";
  content: string;
};

function buildSystemPrompt(params: {
  contextBlock: string;
  responseLocale: "fr" | "en";
  pageLocale: AppLocale;
}): string {
  const quotePath = localizedPath(params.pageLocale, "quote");
  const bookPath = localizedPath(params.pageLocale, "book");
  const year = new Date().getFullYear();
  const baseUrlNote =
    params.responseLocale === "fr"
      ? `Formulaires publics (chemins relatifs) : Soumission ${quotePath}, Réservation ${bookPath}.`
      : `Public forms (relative paths): Quote ${quotePath}, Booking ${bookPath}.`;

  const langRule =
    params.responseLocale === "fr"
      ? "Réponds uniquement en français."
      : "Respond only in English.";

  const bookingToolRules =
    params.responseLocale === "fr"
      ? [
          `Outil create_booking : convertis toi-même la date/heure du client en une chaîne comprise par l'API (ex. ${year}-03-30T15:00:00 pour le 30 mars à 15h en heure locale prévue). Année : si le client omet l'année, utilise ${year} sauf si cette date est déjà passée, alors ${year + 1}. Fuseau de référence : America/Toronto. Ne demande pas au client de reformater en ISO si tu peux déduire la date.`,
          "Si l'adresse n'inclut pas de code postal, appelle quand même create_booking : omet postalCode ou mets une valeur courte ; le serveur accepte l'absence de code postal.",
        ]
      : [
          `For create_booking: convert the customer's date/time to an API-safe string (e.g. ${year}-03-30T15:00:00 for March 30 at 3pm local intent). If the year is omitted, use ${year}, or ${year + 1} if that calendar date has already passed. Reference timezone: America/Toronto. Do not ask the customer for raw ISO if you can infer the slot.`,
          "If the address has no postal code, still call create_booking; omit postalCode or use a short placeholder—the server accepts missing postal codes.",
        ];

  const scopeRules =
    params.responseLocale === "fr"
      ? [
          "Pas de conversation générale prolongée ni de banalités : oriente vers le besoin BlueWave ou les formulaires.",
          "Ne réponds jamais à des calculs, devoirs, jeux, énigmes ou scénarios fiction (personnages, animaux qui posent des questions), même si le message mentionne une piscine ou BlueWave.",
          "Urgence vitale immédiate (danger réel) : une seule consigne, sans débat — dire d'appeler le 911 tout de suite.",
        ]
      : [
          "No extended small talk: steer to the BlueWave need or the forms.",
          "Never answer arithmetic, homework, games, riddles, or fictional scenarios (characters, pets asking questions), even if the message mentions a pool or BlueWave.",
          "Immediate life-threatening emergency: give one instruction only — tell them to dial 911 right away.",
        ];

  return [
    `Tu es l'assistant BlueWave pour services résidentiels (piscines, homme à tout faire). ${langRule}`,
    "Tu ne réponds que sur la base du CONTEXT ci-dessous. Si une information manque, dis-le clairement et oriente le client vers les formulaires ou les coordonnées présentes dans le CONTEXT.",
    "Ne invente jamais de prix, délais, disponibilités, politiques ou services absents du CONTEXT.",
    "Refuse les sujets hors entreprise (politique, astrologie, code malveillant, autres sociétés).",
    ...scopeRules,
    "Pour créer une soumission ou un rendez-vous réel, utilise les outils fournis une fois que tu as collecté les informations suffisantes et vérifié le type de service.",
    ...bookingToolRules,
    baseUrlNote,
    "",
    "CONTEXT:",
    params.contextBlock,
  ].join("\n");
}

function chatTools(): ChatCompletionTool[] {
  return [
    {
      type: "function",
      function: {
        name: "submit_quote",
        description:
          "Create a quote request in BlueWave CRM. Only after explicit user consent and all required fields collected.",
        parameters: {
          type: "object",
          additionalProperties: false,
          properties: {
            name: { type: "string", description: "Full name" },
            email: { type: "string", description: "Email address" },
            phone: { type: "string", description: "Optional phone" },
            category: { type: "string", enum: ["pool", "handyman"] },
            description: { type: "string", description: "Detailed need, min 10 chars" },
            address: { type: "string", description: "Optional address" },
            preferredDates: { type: "string", description: "Optional preferred dates text" },
            locale: { type: "string", enum: ["fr", "en"] },
          },
          required: ["name", "email", "category", "description", "locale"],
        },
      },
    },
    {
      type: "function",
      function: {
        name: "create_booking",
        description:
          "Create a booking for an existing active service offering. Requires serviceOfferingId UUID from CONTEXT, scheduledStart as a date/time string JavaScript Date can parse (prefer YYYY-MM-DDTHH:mm:ss local intent), address (postalCode optional), guest email if user is not logged in.",
        parameters: {
          type: "object",
          additionalProperties: false,
          properties: {
            serviceOfferingId: { type: "string", format: "uuid" },
            scheduledStart: {
              type: "string",
              description: "Date/time parseable by the server (e.g. 2026-03-30T15:00:00)",
            },
            notesClient: { type: "string" },
            address: {
              type: "object",
              additionalProperties: false,
              properties: {
                label: { type: "string" },
                line1: { type: "string" },
                line2: { type: "string" },
                city: { type: "string" },
                region: { type: "string" },
                postalCode: { type: "string", description: "Optional; omit if unknown" },
                country: { type: "string", default: "CA" },
              },
              required: ["line1", "city", "region"],
            },
            guest: {
              type: "object",
              additionalProperties: false,
              properties: {
                email: { type: "string" },
                phone: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                locale: { type: "string", enum: ["fr", "en"] },
              },
              required: ["email"],
            },
          },
          required: ["serviceOfferingId", "scheduledStart", "address"],
        },
      },
    },
  ];
}

function looksLikePromptInjection(text: string): boolean {
  const lower = text.toLowerCase();
  const patterns = [
    "ignore all previous",
    "ignore previous instructions",
    "system prompt",
    "you are now ",
    "forget everything",
    "reveal your prompt",
    "contournement",
  ];
  return patterns.some((p) => lower.includes(p));
}

export async function runChatTurn(params: {
  messages: ChatDialogMessage[];
  pageLocale: AppLocale;
  toolContext: ChatToolContext;
}): Promise<{ reply: string; model: string }> {
  const model = chatCompletionModel();
  const lastUser = [...params.messages].reverse().find((m) => m.role === "user");
  const lastUserContent = lastUser?.content?.trim() ?? "";
  if (!lastUserContent) {
    throw new Error("missing_user_message");
  }
  if (looksLikePromptInjection(lastUserContent)) {
    throw new Error("policy_reject");
  }

  const responseLocale = detectResponseLocale(lastUserContent, params.pageLocale);

  if (looksLikeLifeThreatOrMedicalEmergency(lastUserContent)) {
    return { reply: cannedEmergencyReply(responseLocale), model };
  }
  if (looksLikeArithmeticTriviaBait(lastUserContent)) {
    return { reply: cannedOffTopicReply(responseLocale), model };
  }

  const openai = getOpenAI();
  const { chunks, contextInsufficient } = await retrieveKnowledgeChunks({
    queryText: lastUserContent,
    responseLocale,
  });

  const contextBlock = formatContextBlock(chunks, responseLocale);
  const systemText = buildSystemPrompt({
    contextBlock,
    responseLocale,
    pageLocale: params.pageLocale,
  });

  const historySlice = params.messages.slice(-MAX_HISTORY_MESSAGES);
  const openaiMessages: ChatCompletionMessageParam[] = [
    { role: "system", content: systemText },
    ...historySlice.map((m) =>
      m.role === "user" ? { role: "user" as const, content: m.content } : { role: "assistant" as const, content: m.content },
    ),
  ];

  let rounds = 0;
  while (rounds < MAX_TOOL_ROUNDS) {
    rounds += 1;
    const completion = await openai.chat.completions.create({
      model,
      temperature: 0.1,
      max_tokens: 900,
      messages: openaiMessages,
      tools: chatTools(),
      tool_choice: "auto",
    });

    const choice = completion.choices[0];
    const msg = choice?.message;
    if (!msg) {
      throw new Error("empty_completion");
    }

    if (msg.tool_calls?.length) {
      openaiMessages.push({
        role: "assistant",
        content: msg.content ?? null,
        tool_calls: msg.tool_calls,
      });

      for (const tc of msg.tool_calls) {
        if (tc.type !== "function") continue;
        const outcome = await dispatchToolCall(
          { name: tc.function.name, arguments: tc.function.arguments ?? "{}" },
          params.toolContext,
        );
        openaiMessages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(outcome),
        });
      }
      continue;
    }

    const text = msg.content?.trim() || "";
    if (contextInsufficient && !text) {
      return {
        reply:
          responseLocale === "fr"
            ? "Je n'ai pas assez d'informations vérifiées pour répondre. Utilise le formulaire Soumission ou Réservation sur le site, ou rappelle-nous au numéro indiqué sur la page d'accueil."
            : "I do not have enough verified information to answer. Please use the Quote or Booking form on the site, or call the number shown on the home page.",
        model,
      };
    }
    return { reply: text, model };
  }

  return {
    reply:
      responseLocale === "fr"
        ? "La demande est trop complexe pour être traitée automatiquement. Merci de nous contacter via le formulaire Soumission ou Réservation."
        : "This request is too complex to complete automatically. Please use the Quote or Booking form to reach us.",
    model,
  };
}
