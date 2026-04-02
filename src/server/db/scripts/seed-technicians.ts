import "./load-env";
import { hash } from "bcryptjs";

import { assignRoleToUser, ensureCoreRoles } from "@/server/auth/roles";
import { getDb } from "@/server/db";
import { User } from "@/server/db/models/User";

const TECHNICIANS = [
  {
    email: "marie@bluewave.ca",
    firstName: "Marie",
    lastName: "Dubois",
    phone: "+15145550101",
  },
  {
    email: "jean@bluewave.ca",
    firstName: "Jean",
    lastName: "Tremblay",
    phone: "+15145550102",
  },
  {
    email: "sophie@bluewave.ca",
    firstName: "Sophie",
    lastName: "Gagnon",
    phone: "+15145550103",
  },
] as const;

function parseArg(flag: string): string | null {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return null;
  return process.argv[idx + 1] ?? null;
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

async function main() {
  const password = parseArg("--password");
  const resetPassword = hasFlag("--reset-password");

  if (!password || password.length < 10) {
    throw new Error(
      "Usage: npm run db:seed-technicians -- --password 'Min10chars!' [--reset-password]\n" +
        "Creates or updates technician accounts (role staff). Existing users get staff; use --reset-password to replace their password.",
    );
  }

  const sequelize = getDb();
  await sequelize.authenticate();
  await ensureCoreRoles();

  const passwordHash = await hash(password, 12);

  for (const row of TECHNICIANS) {
    const email = row.email.trim().toLowerCase();
    const [user, created] = await User.findOrCreate({
      where: { email },
      defaults: {
        email,
        passwordHash,
        firstName: row.firstName,
        lastName: row.lastName,
        phone: row.phone,
        locale: "fr",
        status: "active",
      },
    });

    if (!created) {
      user.firstName = row.firstName;
      user.lastName = row.lastName;
      user.phone = row.phone;
      user.status = "active";
      if (resetPassword) {
        user.passwordHash = passwordHash;
      }
      await user.save();
    }

    await assignRoleToUser(user.id, "staff");
    console.log(`${created ? "Created" : "Updated"} staff user ${email}`);
  }

  console.log(`Done. ${TECHNICIANS.length} technician(s) with role staff.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
