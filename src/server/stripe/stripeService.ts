import { Booking } from "@/server/db/models/Booking";
import { BookingEvent } from "@/server/db/models/BookingEvent";
import { Payment } from "@/server/db/models/Payment";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";
import { StripeWebhookEvent } from "@/server/db/models/StripeWebhookEvent";

import { getStripe } from "./stripeClient";

export async function createCheckoutSession(params: { bookingId: string; userId: string }) {
  const booking = await Booking.findOne({ where: { id: params.bookingId, userId: params.userId } });
  if (!booking) return { ok: false as const, error: "booking_not_found" as const };

  const offering = await ServiceOffering.findByPk(booking.serviceOfferingId);
  if (!offering) return { ok: false as const, error: "offering_not_found" as const };

  const stripe = getStripe();
  const appUrl = process.env.PUBLIC_APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: offering.currency.toLowerCase(),
          unit_amount: offering.basePriceCents,
          product_data: {
            name: offering.titleFr,
          },
        },
      },
    ],
    metadata: { bookingId: booking.id, userId: params.userId },
    success_url: `${appUrl}/fr/compte?payment=success`,
    cancel_url: `${appUrl}/fr/compte?payment=cancelled`,
  });

  await Payment.create({
    bookingId: booking.id,
    provider: "stripe",
    providerId: session.id,
    amountCents: offering.basePriceCents,
    currency: offering.currency,
    status: "checkout_created",
  });

  await BookingEvent.create({
    bookingId: booking.id,
    type: "checkout_created",
    payload: { provider: "stripe", sessionId: session.id },
    actorUserId: params.userId,
  });

  return { ok: true as const, checkoutUrl: session.url! };
}

export async function processStripeWebhookEvent(params: { eventId: string; type: string; payload: unknown }) {
  const existing = await StripeWebhookEvent.findOne({ where: { eventId: params.eventId } });
  if (existing?.processedAt) {
    return { ok: true as const, deduped: true as const };
  }

  const record = existing
    ? existing
    : await StripeWebhookEvent.create({
        eventId: params.eventId,
        type: params.type,
        payload: params.payload as Record<string, unknown>,
        processedAt: null,
      });

  if (params.type === "checkout.session.completed") {
    const obj = params.payload as { data?: { object?: { id?: string; metadata?: { bookingId?: string } } } };
    const sessionId = obj.data?.object?.id;
    const bookingId = obj.data?.object?.metadata?.bookingId;

    if (sessionId && bookingId) {
      await Payment.update({ status: "paid" }, { where: { provider: "stripe", providerId: sessionId } });
      await BookingEvent.create({
        bookingId,
        type: "payment_received",
        payload: { provider: "stripe", sessionId },
        actorUserId: null,
      });
    }
  }

  record.processedAt = new Date();
  await record.save();
  return { ok: true as const, deduped: false as const };
}

