import twilio from "twilio";

export type SmsMessage = {
  to: string;
  body: string;
};

export async function sendSms(message: SmsMessage) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;

  if (!sid || !token || !from) {
    throw new Error("Twilio is not configured");
  }

  const client = twilio(sid, token);
  const res = await client.messages.create({
    from,
    to: message.to,
    body: message.body,
  });

  return { providerMessageId: res.sid ?? null };
}

