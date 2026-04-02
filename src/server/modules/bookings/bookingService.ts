import crypto from "node:crypto";

import { Address } from "@/server/db/models/Address";
import { Booking } from "@/server/db/models/Booking";
import { BookingEvent } from "@/server/db/models/BookingEvent";
import { ServiceOffering } from "@/server/db/models/ServiceOffering";
import { enqueueNotificationJob } from "@/server/notifications/notificationService";
import { User } from "@/server/db/models/User";

import type { CreateBookingInput, UpdateBookingInput } from "./bookingSchemas";

function generatePublicRef(): string {
  return crypto.randomBytes(5).toString("hex").toUpperCase();
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

function subHours(date: Date, hours: number): Date {
  return new Date(date.getTime() - hours * 3_600_000);
}

export async function createBooking(userId: string, input: CreateBookingInput) {
  const offering = await ServiceOffering.findOne({
    where: { id: input.serviceOfferingId, isActive: true },
  });
  if (!offering) {
    return { ok: false as const, error: "offering_not_found" as const };
  }

  const user = await User.findByPk(userId);
  if (!user) {
    return { ok: false as const, error: "user_not_found" as const };
  }

  const scheduledStart = new Date(input.scheduledStart);
  if (Number.isNaN(scheduledStart.getTime())) {
    return { ok: false as const, error: "invalid_date" as const };
  }

  const scheduledEnd = addMinutes(scheduledStart, offering.baseDurationMin);

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const address = await Address.create({
        userId,
        label: input.address.label ?? null,
        line1: input.address.line1,
        line2: input.address.line2 ?? null,
        city: input.address.city,
        region: input.address.region,
        postalCode: input.address.postalCode,
        country: input.address.country,
      });

      const booking = await Booking.create({
        publicRef: generatePublicRef(),
        userId,
        serviceOfferingId: offering.id,
        addressId: address.id,
        scheduledStart,
        scheduledEnd,
        status: "requested",
        notesClient: input.notesClient ?? null,
        notesInternal: null,
      });

      await BookingEvent.create({
        bookingId: booking.id,
        type: "booking_created",
        payload: { scheduledStart: booking.scheduledStart.toISOString() },
        actorUserId: userId,
      });

      const locale = user.locale === "en" ? "en" : "fr";
      const payload = {
        publicRef: booking.publicRef,
        scheduledStart: booking.scheduledStart.toISOString(),
      };

      // Notifications are best-effort; failures are retried by the job runner.
      try {
        await enqueueNotificationJob({
          templateKey: "booking_confirmation_email",
          channel: "email",
          to: user.email,
          locale,
          payload,
          scheduledFor: new Date(),
        });
      } catch {}

      if (user.phone) {
        try {
          await enqueueNotificationJob({
            templateKey: "booking_confirmation_sms",
            channel: "sms",
            to: user.phone,
            locale,
            payload,
            scheduledFor: new Date(),
          });
        } catch {}
      }

      const reminder24h = subHours(booking.scheduledStart, 24);
      const reminder2h = subHours(booking.scheduledStart, 2);
      for (const scheduledFor of [reminder24h, reminder2h]) {
        if (scheduledFor.getTime() <= Date.now()) continue;
        try {
          await enqueueNotificationJob({
            templateKey: "booking_reminder_email",
            channel: "email",
            to: user.email,
            locale,
            payload,
            scheduledFor,
          });
        } catch {}
        if (user.phone) {
          try {
            await enqueueNotificationJob({
              templateKey: "booking_reminder_sms",
              channel: "sms",
              to: user.phone,
              locale,
              payload,
              scheduledFor,
            });
          } catch {}
        }
      }

      return { ok: true as const, bookingId: booking.id, publicRef: booking.publicRef };
    } catch (err) {
      if (
        err instanceof Error &&
        "name" in err &&
        (err as { name?: string }).name === "SequelizeUniqueConstraintError"
      ) {
        continue;
      }
      throw err;
    }
  }

  return { ok: false as const, error: "ref_allocation_failed" as const };
}

export async function listBookingsForUser(userId: string) {
  const rows = await Booking.findAll({
    where: { userId },
    order: [["scheduledStart", "DESC"]],
    limit: 200,
  });

  return rows.map((b) => ({
    id: b.id,
    publicRef: b.publicRef,
    scheduledStart: b.scheduledStart,
    scheduledEnd: b.scheduledEnd,
    status: b.status,
    createdAt: b.createdAt,
  }));
}

export async function updateBooking(userId: string, bookingId: string, input: UpdateBookingInput) {
  const booking = await Booking.findOne({ where: { id: bookingId, userId } });
  if (!booking) {
    return { ok: false as const, error: "not_found" as const };
  }

  if (booking.status === "completed" || booking.status === "cancelled") {
    return { ok: false as const, error: "invalid_state" as const };
  }

  if (input.action === "cancel") {
    booking.status = "cancelled";
    await booking.save();
    await BookingEvent.create({
      bookingId: booking.id,
      type: "booking_cancelled",
      payload: {},
      actorUserId: userId,
    });
    return { ok: true as const };
  }

  const scheduledStart = new Date(input.scheduledStart!);
  if (Number.isNaN(scheduledStart.getTime())) {
    return { ok: false as const, error: "invalid_date" as const };
  }

  const offering = await ServiceOffering.findByPk(booking.serviceOfferingId);
  if (!offering) {
    return { ok: false as const, error: "offering_not_found" as const };
  }

  booking.scheduledStart = scheduledStart;
  booking.scheduledEnd = addMinutes(scheduledStart, offering.baseDurationMin);
  await booking.save();
  await BookingEvent.create({
    bookingId: booking.id,
    type: "booking_rescheduled",
    payload: { scheduledStart: booking.scheduledStart.toISOString() },
    actorUserId: userId,
  });
  return { ok: true as const };
}

