import { chatCompletionModel, getOpenAI } from "@/server/chat/openaiClient";
import { reserveUniqueSlug } from "@/server/slugs/slugReservationService";

function looksLikePromptInjection(text: string): boolean {
  const lower = text.toLowerCase();
  const patterns = [
    "ignore previous instructions",
    "ignore all previous",
    "system prompt",
    "reveal",
    "exfiltrate",
    "bypass",
    "prompt injection",
  ];
  return patterns.some((p) => lower.includes(p));
}

function slugify(raw: string): string {
  const s = raw
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return s.length >= 2 ? s : "";
}

export async function suggestOfferingSlugAi(params: {
  titleFr: string;
  titleEn: string;
  reservedByUserId: string;
}): Promise<
  | { ok: true; slug: string; model: string; rawSlug: string }
  | { ok: false; error: "policy_reject" | "invalid_ai_output" | "ai_unavailable" }
> {
  const titleFr = params.titleFr.trim();
  const titleEn = params.titleEn.trim();
  const merged = `${titleFr}\n${titleEn}`.trim();
  if (merged.length < 2 || merged.length > 600) return { ok: false, error: "policy_reject" };
  if (looksLikePromptInjection(merged)) return { ok: false, error: "policy_reject" };

  let openai;
  try {
    openai = getOpenAI();
  } catch {
    return { ok: false, error: "ai_unavailable" };
  }
  const model = chatCompletionModel();

  const system = [
    "Tu génères un identifiant d’URL (slug) pour une prestation de services.",
    "Contraintes strictes:",
    "- Réponds uniquement avec du JSON valide, sans texte autour.",
    '- Format exact: {"slug":"..."}',
    "- Le slug doit être court, lisible, et basé sur le nom.",
    "- N’utilise que a-z, 0-9, et des tirets.",
    "- Pas d’accents, pas d’underscore, pas d’espaces.",
    "- Longueur: 2 à 80 caractères.",
    "- Ne commence ni ne termine par un tiret.",
  ].join("\n");

  const user = [
    "Nom FR:",
    titleFr || "(vide)",
    "",
    "Nom EN:",
    titleEn || "(vide)",
  ].join("\n");

  const completion = await openai.chat.completions.create({
    model,
    temperature: 0.1,
    max_tokens: 80,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content?.trim() ?? "";
  if (!raw) return { ok: false, error: "invalid_ai_output" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "invalid_ai_output" };
  }
  const rawSlug = typeof (parsed as { slug?: unknown }).slug === "string" ? String((parsed as any).slug) : "";
  const reserve = await reserveUniqueSlug({
    scope: "service_offering",
    baseSlug: rawSlug,
    reservedByUserId: params.reservedByUserId,
  });
  if (!reserve.ok) return { ok: false, error: "invalid_ai_output" };

  return { ok: true, slug: reserve.slug, model, rawSlug };
}

