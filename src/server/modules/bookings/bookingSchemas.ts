import { z } from "zod";

export const ParsedDateTimeString = z
  .string()
  .trim()
  .min(4)
  .max(100)
  .refine((s) => !Number.isNaN(Date.parse(s)), { message: "invalid_datetime" })
  .transform((s) => new Date(s).toISOString());

export const PostalCodeOrPlaceholder = z.preprocess(
  (val) => {
    if (val == null) return "Non fourni";
    const t = String(val).trim();
    return t.length >= 3 ? t.slice(0, 30) : "Non fourni";
  },
  z.string().min(3).max(30),
);

export const GuestBookingContactSchema = z.object({
  email: z.string().email(),
  phone: z.string().trim().max(30).optional().nullable(),
  firstName: z.string().trim().max(120).optional().nullable(),
  lastName: z.string().trim().max(120).optional().nullable(),
  locale: z.enum(["fr", "en"]).optional(),
});

export const CreateBookingSchema = z.object({
  serviceOfferingId: z.string().uuid(),
  scheduledStart: ParsedDateTimeString,
  notesClient: z.string().trim().max(2000).optional().nullable(),
  address: z.object({
    label: z.string().trim().max(80).optional().nullable(),
    line1: z.string().trim().min(3).max(180),
    line2: z.string().trim().max(180).optional().nullable(),
    city: z.string().trim().min(2).max(120),
    region: z.string().trim().min(2).max(120),
    postalCode: PostalCodeOrPlaceholder,
    country: z.string().trim().length(2).default("CA"),
  }),
  guest: GuestBookingContactSchema.optional(),
});

export type CreateBookingBody = z.infer<typeof CreateBookingSchema>;
export type CreateBookingInput = Omit<CreateBookingBody, "guest">;

export const UpdateBookingSchema = z
  .object({
    action: z.enum(["cancel", "reschedule"]),
    scheduledStart: ParsedDateTimeString.optional(),
  })
  .superRefine((v, ctx) => {
    if (v.action === "reschedule" && !v.scheduledStart) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "scheduledStart is required for reschedule" });
    }
  });

export type UpdateBookingInput = z.infer<typeof UpdateBookingSchema>;

