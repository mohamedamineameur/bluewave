import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";

import { getDb } from "@/server/db";
import { getStripe } from "@/server/stripe/stripeClient";
import { processStripeWebhookEvent } from "@/server/stripe/stripeService";

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "webhook_not_configured" }, { status: 500 });
  }

  const stripe = getStripe();
  const signature = (await headers()).get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "missing_signature" }, { status: 400 });
  }

  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  getDb();
  await processStripeWebhookEvent({ eventId: event.id, type: event.type, payload: event as unknown });

  return NextResponse.json({ received: true });
}

