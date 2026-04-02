import { Sequelize } from "sequelize";

import { getDbConfig } from "./config/config";

let sequelizeSingleton: Sequelize | null = null;

export function getSequelize(): Sequelize {
  if (sequelizeSingleton) {
    return sequelizeSingleton;
  }

  const cfg = getDbConfig();

  sequelizeSingleton = new Sequelize(cfg.database, cfg.username, cfg.password, {
    host: cfg.host,
    port: cfg.port,
    dialect: "postgres",
    logging: false,
    dialectOptions: cfg.ssl ? { ssl: { require: true, rejectUnauthorized: true } } : undefined,
  });

  return sequelizeSingleton;
}

