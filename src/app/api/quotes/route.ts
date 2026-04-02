import { NextResponse } from "next/server";

import { getDb } from "@/server/db";
import { CreateQuoteRequestSchema } from "@/server/modules/quotes/quoteSchemas";
import { createQuoteRequest } from "@/server/modules/quotes/quoteService";

export async function POST(request: Request) {
  getDb();

  const json = await request.json().catch(() => null);
  const parsed = CreateQuoteRequestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const created = await createQuoteRequest(parsed.data);
  return NextResponse.json(created, { status: 201 });
}

