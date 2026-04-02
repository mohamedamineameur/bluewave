import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/server/auth/auth";
import { runChatTurn } from "@/server/chat/chatCompletion";
import { clientKeyFromRequest, rateLimitChat } from "@/server/chat/chatRateLimit";
import { CHAT_REQUEST_MAX_MESSAGES } from "@/lib/chatLimits";
import { isAppLocale, type AppLocale } from "@/i18n/routing";

const BodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .min(1)
    .max(CHAT_REQUEST_MAX_MESSAGES),
  locale: z.enum(["fr", "en"]),
});

export async function POST(request: Request) {
  const rl = rateLimitChat(clientKeyFromRequest(request));
  if (!rl.ok) {
    return NextResponse.json(
      { error: "rate_limited", retryAfterSec: rl.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const json = await request.json().catch(() => null);
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const last = parsed.data.messages[parsed.data.messages.length - 1];
  if (last?.role !== "user") {
    return NextResponse.json({ error: "last_message_must_be_user" }, { status: 400 });
  }

  const pageLocale = parsed.data.locale;
  if (!isAppLocale(pageLocale)) {
    return NextResponse.json({ error: "invalid_locale" }, { status: 400 });
  }

  const session = await auth();

  try {
    const { reply, model } = await runChatTurn({
      messages: parsed.data.messages,
      pageLocale: pageLocale as AppLocale,
      toolContext: { sessionUserId: session?.user?.id, pageLocale: pageLocale as AppLocale },
    });
    return NextResponse.json({ reply, model });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "error";
    if (msg === "policy_reject") {
      return NextResponse.json({ error: "policy_reject" }, { status: 400 });
    }
    if (msg === "missing_user_message") {
      return NextResponse.json({ error: "validation_failed" }, { status: 400 });
    }
    if (msg === "OPENAI_API_KEY is not set" || msg.includes("OPENAI_API_KEY")) {
      return NextResponse.json({ error: "chat_unavailable" }, { status: 503 });
    }
    console.error(err);
    return NextResponse.json({ error: "chat_failed" }, { status: 500 });
  }
}
