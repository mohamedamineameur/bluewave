import { chatCompletionModel, getOpenAI } from "@/server/chat/openaiClient";
import type { SiteConfig } from "@/types/siteConfig";
import { applySiteConfigPatch, SiteConfigPatchSchema } from "./siteConfigPatch";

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

export async function generateAndApplyAiPatch(params: {
  instruction: string;
  baseConfig: SiteConfig;
}): Promise<
  | { ok: true; patch: unknown; nextConfig: SiteConfig; model: string }
  | { ok: false; error: "policy_reject" | "invalid_ai_output" | "invalid_patch" | "patch_failed" }
> {
  const instruction = params.instruction.trim();
  if (instruction.length < 3 || instruction.length > 3000) return { ok: false, error: "policy_reject" };
  if (looksLikePromptInjection(instruction)) return { ok: false, error: "policy_reject" };

  const openai = getOpenAI();
  const model = chatCompletionModel();

  const system = [
    "Tu es un assistant de personnalisation de site web.",
    "Tu ne produis jamais de code, jamais de HTML/JS/CSS.",
    "Tu ne fais que proposer un JSON strict au format suivant:",
    '{ "ops": [ { "op": "set" | "unset" | "arrayInsert" | "arrayRemove" | "arrayMove", "path": "/...", ... } ] }',
    "Règles:",
    "- Réponds uniquement avec du JSON valide, sans texte autour.",
    "- Les paths utilisent JSON Pointer (ex: /theme/colors/primary).",
    "- Ne modifie pas schemaVersion.",
    "- Pour réordonner les blocks: path=/pages/home/blocks et arrayMove/from/to.",
    "- Pour modifier le hero: /pages/home/blocks/<index>/title/fr, etc.",
    "- Types de blocs possibles sur la page d'accueil: home.hero, home.features, home.cta, home.prose, home.testimonials, home.faq, global.footer.",
  ].join("\n");

  const user = [
    "Instruction:",
    instruction,
    "",
    "Config actuelle (base):",
    JSON.stringify(params.baseConfig),
  ].join("\n");

  const completion = await openai.chat.completions.create({
    model,
    temperature: 0.1,
    max_tokens: 800,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content?.trim() ?? "";
  if (!raw) return { ok: false, error: "invalid_ai_output" };

  let patchUnknown: unknown;
  try {
    patchUnknown = JSON.parse(raw);
  } catch {
    return { ok: false, error: "invalid_ai_output" };
  }

  const patchParsed = SiteConfigPatchSchema.safeParse(patchUnknown);
  if (!patchParsed.success) return { ok: false, error: "invalid_patch" };

  const applied = applySiteConfigPatch(params.baseConfig, patchParsed.data);
  if ("error" in applied) return { ok: false, error: "patch_failed" };

  return { ok: true, patch: patchParsed.data, nextConfig: applied.config as SiteConfig, model };
}

