import { getSequelize } from "./sequelize";
import { initModels } from "./models";

let initialized = false;

export function getDb() {
  const sequelize = getSequelize();
  if (!initialized) {
    initModels(sequelize);
    initialized = true;
  }
  return sequelize;
}

