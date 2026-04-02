import { describe, expect, it, vi } from "vitest";

vi.mock("@/server/db/models/NotificationJob", () => ({
  NotificationJob: { findAll: vi.fn() },
}));
vi.mock("@/server/db/models/NotificationTemplate", () => ({
  NotificationTemplate: { findOne: vi.fn() },
}));
vi.mock("@/server/db/models/NotificationDelivery", () => ({
  NotificationDelivery: { create: vi.fn() },
}));
vi.mock("./providers/emailProvider", () => ({ sendEmail: vi.fn() }));
vi.mock("./providers/smsProvider", () => ({ sendSms: vi.fn() }));

import { NotificationDelivery } from "@/server/db/models/NotificationDelivery";
import { NotificationJob } from "@/server/db/models/NotificationJob";
import { NotificationTemplate } from "@/server/db/models/NotificationTemplate";
import { sendEmail } from "./providers/emailProvider";

import { runDueNotificationJobs } from "./notificationService";

describe("notificationService", () => {
  it("marks jobs failed after max attempts (error scenario)", async () => {
    const save = vi.fn();
    (NotificationJob.findAll as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: "j1",
        templateKey: "x",
        channel: "email",
        to: "a@b.com",
        locale: "fr",
        payload: {},
        scheduledFor: new Date("2026-01-01T00:00:00.000Z"),
        status: "pending",
        attempts: 5,
        save,
      },
    ]);

    const res = await runDueNotificationJobs(new Date("2026-01-02T00:00:00.000Z"));
    expect(res.processed).toBe(1);
    expect(save).toHaveBeenCalled();
  });

  it("sends email and records delivery (happy path)", async () => {
    const save = vi.fn();
    (NotificationJob.findAll as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      {
        id: "j2",
        templateKey: "t1",
        channel: "email",
        to: "a@b.com",
        locale: "en",
        payload: { publicRef: "R1" },
        scheduledFor: new Date("2026-01-01T00:00:00.000Z"),
        status: "pending",
        attempts: 0,
        save,
      },
    ]);
    (NotificationTemplate.findOne as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      subjectFr: "x",
      subjectEn: "Booking {{publicRef}}",
      bodyFr: "x",
      bodyEn: "Body {{publicRef}}",
    });
    (sendEmail as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ providerMessageId: "m1" });
    (NotificationDelivery.create as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({});

    const res = await runDueNotificationJobs(new Date("2026-01-02T00:00:00.000Z"));
    expect(res.processed).toBe(1);
    expect(sendEmail).toHaveBeenCalled();
  });
});

