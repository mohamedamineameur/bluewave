import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/server/auth/auth";
import { getDb } from "@/server/db";
import { User } from "@/server/db/models/User";

const UpdateProfileSchema = z.object({
  firstName: z.string().max(120).nullable().optional(),
  lastName: z.string().max(120).nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
  locale: z.string().max(10).optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  getDb();
  const user = await User.findByPk(session.user.id);
  if (!user) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    locale: user.locale,
  });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = UpdateProfileSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  getDb();
  const user = await User.findByPk(session.user.id);
  if (!user) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (parsed.data.firstName !== undefined) user.firstName = parsed.data.firstName;
  if (parsed.data.lastName !== undefined) user.lastName = parsed.data.lastName;
  if (parsed.data.phone !== undefined) user.phone = parsed.data.phone;
  if (parsed.data.locale !== undefined) user.locale = parsed.data.locale;
  await user.save();

  return NextResponse.json({ ok: true });
}

