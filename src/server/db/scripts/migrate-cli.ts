import "./load-env";
import { runMigrations } from "../migrate";

async function main() {
  await runMigrations();
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

