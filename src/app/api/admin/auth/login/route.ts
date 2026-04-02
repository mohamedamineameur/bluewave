import { NextResponse } from "next/server";
import { z } from "zod";

import { authorizeAdminCredentials } from "@/server/auth/adminCredentials";
import { createAdminSessionCookie } from "@/server/auth/adminSession";
import { logAdminAction } from "@/server/audit/adminAudit";
import { getDb } from "@/server/db";

const AdminLoginSchema = z.object({
  email: z.email().max(320),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  getDb();
  const json = await request.json().catch(() => null);
  const parsed = AdminLoginSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json({ error: "validation_failed" }, { status: 400 });
  }

  const user = await authorizeAdminCredentials(parsed.data.email, parsed.data.password);
  if (!user) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }

  await createAdminSessionCookie(user.id);
  await logAdminAction({
    actorUserId: user.id,
    action: "admin_login",
    entityType: "session",
    payload: { email: user.email },
  });
  return NextResponse.json({ ok: true });
}

