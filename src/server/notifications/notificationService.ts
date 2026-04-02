import { NotificationDelivery } from "@/server/db/models/NotificationDelivery";
import { NotificationJob } from "@/server/db/models/NotificationJob";
import { NotificationTemplate } from "@/server/db/models/NotificationTemplate";
import { renderTemplate } from "@/server/notifications/templateRender";

import { sendEmail } from "./providers/emailProvider";
import { sendSms } from "./providers/smsProvider";

const MAX_ATTEMPTS = 5;

export async function enqueueNotificationJob(params: {
  templateKey: string;
  channel: "email" | "sms";
  to: string;
  locale: "fr" | "en";
  payload: Record<string, unknown>;
  scheduledFor: Date;
}) {
  await NotificationJob.create({
    templateKey: params.templateKey,
    channel: params.channel,
    to: params.to,
    locale: params.locale,
    payload: params.payload,
    scheduledFor: params.scheduledFor,
    status: "pending",
    attempts: 0,
    lastError: null,
  });
}

export async function runDueNotificationJobs(now = new Date()) {
  const jobs = await NotificationJob.findAll({
    where: { status: "pending" },
    order: [["scheduledFor", "ASC"]],
    limit: 50,
  });

  const due = jobs.filter((j) => j.scheduledFor.getTime() <= now.getTime());

  for (const job of due) {
    if (job.attempts >= MAX_ATTEMPTS) {
      job.status = "failed";
      await job.save();
      continue;
    }

    job.status = "processing";
    await job.save();

    try {
      const tpl = await NotificationTemplate.findOne({ where: { key: job.templateKey } });
      if (!tpl) {
        throw new Error("Template not found");
      }

      const body = renderTemplate(job.locale === "fr" ? tpl.bodyFr : tpl.bodyEn, job.payload);

      let providerMessageId: string | null = null;
      if (job.channel === "email") {
        const subject =
          renderTemplate(job.locale === "fr" ? tpl.subjectFr ?? "" : tpl.subjectEn ?? "", job.payload) ||
          "BlueWave";
        const sent = await sendEmail({ to: job.to, subject, text: body });
        providerMessageId = sent.providerMessageId;
      } else {
        const sent = await sendSms({ to: job.to, body });
        providerMessageId = sent.providerMessageId;
      }

      await NotificationDelivery.create({
        jobId: job.id,
        providerMessageId,
        status: "sent",
        sentAt: new Date(),
      });

      job.status = "sent";
      job.lastError = null;
      await job.save();
    } catch (err) {
      await NotificationDelivery.create({
        jobId: job.id,
        providerMessageId: null,
        status: "failed",
        sentAt: new Date(),
      });

      job.attempts += 1;
      job.status = job.attempts >= MAX_ATTEMPTS ? "failed" : "pending";
      job.lastError = err instanceof Error ? err.message : "unknown_error";
      await job.save();
    }
  }

  return { processed: due.length };
}

