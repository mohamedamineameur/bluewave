import { z } from "zod";

export const AssignTechnicianSchema = z.object({
  bookingId: z.string().uuid(),
  staffUserId: z.string().uuid(),
});

export type AssignTechnicianInput = z.infer<typeof AssignTechnicianSchema>;

