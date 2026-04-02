import type { AppLocale } from "@/i18n/routing";
import { getDb } from "@/server/db";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";
import { CreateBookingSchema } from "@/server/modules/bookings/bookingSchemas";
import { createBooking } from "@/server/modules/bookings/bookingService";
import { resolveUserIdForBooking } from "@/server/modules/bookings/guestBookingUser";
import { CreateQuoteRequestSchema, type CreateQuoteRequestInput } from "@/server/modules/quotes/quoteSchemas";
import { createQuoteRequest } from "@/server/modules/quotes/quoteService";

export type ChatToolContext = {
  sessionUserId: string | undefined;
  pageLocale: AppLocale;
};

export type ToolOutcome =
  | { ok: true; tool: string; summary: Record<string, unknown> }
  | { ok: false; tool: string; error: string; details?: unknown };

export async function handleSubmitQuote(
  raw: unknown,
  ctx: ChatToolContext,
): Promise<ToolOutcome> {
  const parsed = CreateQuoteRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, tool: "submit_quote", error: "validation_failed", details: parsed.error.flatten() };
  }

  const locale = parsed.data.locale ?? (ctx.pageLocale === "en" ? "en" : "fr");
  const payload: CreateQuoteRequestInput = { ...parsed.data, locale };

  getDb();
  try {
    const created = await createQuoteRequest(payload);
    return {
      ok: true,
      tool: "submit_quote",
      summary: { publicRef: created.publicRef, id: created.id },
    };
  } catch {
    return { ok: false, tool: "submit_quote", error: "create_failed" };
  }
}

export async function handleCreateBooking(raw: unknown, ctx: ChatToolContext): Promise<ToolOutcome> {
  const parsed = CreateBookingSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, tool: "create_booking", error: "validation_failed", details: parsed.error.flatten() };
  }

  getDb();
  const offering = await ServiceOffering.findOne({
    where: { id: parsed.data.serviceOfferingId, isActive: true },
  });
  if (!offering) {
    return { ok: false, tool: "create_booking", error: "offering_not_found_or_inactive" };
  }

  const { guest, ...bookingInput } = parsed.data;
  const resolved = await resolveUserIdForBooking(ctx.sessionUserId, guest);
  if (!resolved.ok) {
    return { ok: false, tool: "create_booking", error: resolved.error };
  }

  const created = await createBooking(resolved.userId, bookingInput);
  if (!created.ok) {
    return { ok: false, tool: "create_booking", error: created.error };
  }

  return {
    ok: true,
    tool: "create_booking",
    summary: { publicRef: created.publicRef, bookingId: created.bookingId },
  };
}

export type ParsedToolCall = { name: string; arguments: string };

export async function dispatchToolCall(
  call: ParsedToolCall,
  ctx: ChatToolContext,
): Promise<ToolOutcome> {
  let args: unknown = {};
  try {
    args = call.arguments.trim() ? JSON.parse(call.arguments) : {};
  } catch {
    return { ok: false, tool: call.name, error: "invalid_json_arguments" };
  }

  if (call.name === "submit_quote") {
    return handleSubmitQuote(args, ctx);
  }
  if (call.name === "create_booking") {
    return handleCreateBooking(args, ctx);
  }
  return { ok: false, tool: call.name, error: "unknown_tool" };
}
