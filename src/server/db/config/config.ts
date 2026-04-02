export type DbConfig = {
  username: string;
  password: string;
  database: string;
  host: string;
  port: number;
  dialect: "postgres";
  ssl: boolean;
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function envNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid numeric environment variable: ${name}`);
  }
  return parsed;
}

export function getDbConfig(): DbConfig {
  return {
    username: requireEnv("DB_USER"),
    password: requireEnv("DB_PASSWORD"),
    database: requireEnv("DB_NAME"),
    host: requireEnv("DB_HOST"),
    port: envNumber("DB_PORT", 5432),
    dialect: "postgres",
    ssl: process.env.DB_SSL === "true",
  };
}

