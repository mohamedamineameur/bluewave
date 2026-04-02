import "./load-env";
import { hash } from "bcryptjs";

import { assignRoleToUser, ensureCoreRoles } from "@/server/auth/roles";
import { getDb } from "@/server/db";
import { User } from "@/server/db/models/User";

type RoleArg = "admin" | "staff";

function parseArg(flag: string): string | null {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return null;
  return process.argv[idx + 1] ?? null;
}

function parseRole(value: string | null): RoleArg {
  if (value === "staff") return "staff";
  return "admin";
}

async function main() {
  const emailRaw = parseArg("--email");
  const password = parseArg("--password");
  const role = parseRole(parseArg("--role"));

  if (!emailRaw || !password) {
    throw new Error(
      "Usage: npm run auth:make-admin -- --email admin@bluewave.ca --password 'StrongPassword123!' [--role admin|staff]",
    );
  }

  const email = emailRaw.trim().toLowerCase();
  if (!email.includes("@")) {
    throw new Error("Invalid email format.");
  }
  if (password.length < 10) {
    throw new Error("Password must contain at least 10 characters.");
  }

  const sequelize = getDb();
  await sequelize.authenticate();
  await ensureCoreRoles();

  const passwordHash = await hash(password, 12);
  const [user, created] = await User.findOrCreate({
    where: { email },
    defaults: {
      email,
      passwordHash,
      firstName: null,
      lastName: null,
      phone: null,
      locale: "fr",
      status: "active",
    },
  });

  if (!created) {
    user.passwordHash = passwordHash;
    user.status = "active";
    await user.save();
  }

  await assignRoleToUser(user.id, role);
  console.log(`User ${email} is now active with role ${role}.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

