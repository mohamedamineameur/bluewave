import crypto from "node:crypto";

import { QuoteRequest } from "@/server/db/models/QuoteRequest";

import type { CreateQuoteRequestInput } from "./quoteSchemas";

function generatePublicRef(): string {
  return crypto.randomBytes(5).toString("hex").toUpperCase();
}

export async function createQuoteRequest(input: CreateQuoteRequestInput) {
  // Collision probability is negligible, but still guard with a few retries due to unique constraint.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const created = await QuoteRequest.create({
        publicRef: generatePublicRef(),
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        category: input.category,
        description: input.description,
        address: input.address ?? null,
        preferredDates: input.preferredDates ?? null,
        locale: input.locale,
        status: "new",
      });

      return { id: created.id, publicRef: created.publicRef };
    } catch (err) {
      if (err instanceof Error && "name" in err && (err as { name?: string }).name === "SequelizeUniqueConstraintError") {
        continue;
      }
      throw err;
    }
  }

  throw new Error("Could not allocate reference");
}

export async function listQuoteRequests() {
  const rows = await QuoteRequest.findAll({ order: [["createdAt", "DESC"]], limit: 200 });
  return rows.map((r) => ({
    id: r.id,
    publicRef: r.publicRef,
    name: r.name,
    email: r.email,
    phone: r.phone,
    category: r.category,
    status: r.status,
    createdAt: r.createdAt,
  }));
}

