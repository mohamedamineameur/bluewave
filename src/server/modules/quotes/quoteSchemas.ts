import { z } from "zod";

export const QuoteCategorySchema = z.enum(["pool", "handyman"]);

export const CreateQuoteRequestSchema = z.object({
  name: z.string().trim().min(2).max(180),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(7).max(30).optional().nullable(),
  category: QuoteCategorySchema,
  description: z.string().trim().min(10).max(4000),
  address: z.string().trim().min(5).max(1000).optional().nullable(),
  preferredDates: z.string().trim().min(2).max(1000).optional().nullable(),
  locale: z.enum(["fr", "en"]),
});

export type CreateQuoteRequestInput = z.infer<typeof CreateQuoteRequestSchema>;

