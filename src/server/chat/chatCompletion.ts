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

const MAX_TOOL_ROUNDS = 5;
const MAX_HISTORY_MESSAGES = 20;

export type ChatDialogMessage = {
  role: "user" | "assistant";
  content: string;
};

function buildSystemPrompt(params: {
  contextBlock: string;
  pageLocale: AppLocale;
}): string {
  const quotePath = localizedPath(params.pageLocale, "quote");
  const bookPath = localizedPath(params.pageLocale, "book");
  const year = new Date().getFullYear();
  const baseUrlNote = `Public forms (relative paths): Quote ${quotePath}, Booking ${bookPath}.`;
  const languageRule =
    [
      "You MUST respond in the same language as the user's last message, regardless of the page language.",
      "If the user mixes languages, follow the dominant language of their last message.",
      "Do NOT say you cannot speak a language. Do NOT refuse purely due to language.",
      "If the user's language is not French or English, write your answer in the user's language and also include a concise English version after it.",
    ].join(" ");

  const scopeRules = [
    "No extended small talk: steer to the BlueWave need or the forms.",
    "Never answer arithmetic, homework, games, riddles, or fictional scenarios (characters, pets asking questions), even if the message mentions a pool or BlueWave.",
    "Immediate life-threatening emergency: give one instruction only — tell them to dial 911 right away.",
  ];

  const bookingToolRules = [
    `For create_booking: convert the customer's date/time to an API-safe string (e.g. ${year}-03-30T15:00:00 for March 30 at 3pm local intent). If the year is omitted, use ${year}, or ${year + 1} if that calendar date has already passed. Reference timezone: America/Toronto. Do not ask the customer for raw ISO if you can infer the slot.`,
    "If the address has no postal code, still call create_booking; omit postalCode or use a short placeholder—the server accepts missing postal codes.",
    "Tool locale constraint: when calling tools that require locale, use 'fr' for French, otherwise use 'en'.",
  ];

  return [
    `You are the BlueWave assistant for residential services (pools, handyman). ${languageRule}`,
    "You must answer only using the CONTEXT below. If information is missing, say so clearly and route the customer to the forms or contact details present in the CONTEXT.",
    "If the CONTEXT is not in the user's language, translate it in your answer (do not mention that you translated).",
    "Never invent prices, timelines, availability, policies, or services that are not present in the CONTEXT.",
    "Refuse topics unrelated to the business (politics, astrology, malicious code, other companies).",
    ...scopeRules,
    "To create a real quote request or booking, use the provided tools once you have collected enough information and confirmed the service type.",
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
  const responseLocale = params.pageLocale;

  const openai = getOpenAI();
  const { chunks, contextInsufficient } = await retrieveKnowledgeChunks({
    queryText: lastUserContent,
    responseLocale,
  });

  const contextBlock = formatContextBlock(chunks, responseLocale);
  const systemText = buildSystemPrompt({
    contextBlock,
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
          "I do not have enough verified information to answer. Please use the Quote or Booking form on the site, or call the number shown on the home page.",
        model,
      };
    }
    return { reply: text, model };
  }

  return {
    reply:
      "This request is too complex to complete automatically. Please use the Quote or Booking form to reach us.",
    model,
  };
}
