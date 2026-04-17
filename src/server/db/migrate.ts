import { getSequelize } from "./sequelize";

type MigrationModule = {
  up: (queryInterface: import("sequelize").QueryInterface) => Promise<void>;
  down: (queryInterface: import("sequelize").QueryInterface) => Promise<void>;
};

const MIGRATIONS: Array<{
  id: string;
  importPath: string;
}> = [
  { id: "0001_init_core", importPath: "./migrations/0001_init_core" },
  { id: "0002_quote_requests", importPath: "./migrations/0002_quote_requests" },
  { id: "0003_catalog_and_bookings", importPath: "./migrations/0003_catalog_and_bookings" },
  { id: "0004_staff_assignments", importPath: "./migrations/0004_staff_assignments" },
  { id: "0005_payments_and_stripe_webhooks", importPath: "./migrations/0005_payments_and_stripe_webhooks" },
  { id: "0006_notifications", importPath: "./migrations/0006_notifications" },
  { id: "0007_site_content", importPath: "./migrations/0007_site_content" },
  { id: "0008_user_password_hash", importPath: "./migrations/0008_user_password_hash" },
  { id: "0009_quote_crm_fields", importPath: "./migrations/0009_quote_crm_fields" },
  { id: "0010_admin_audit_logs", importPath: "./migrations/0010_admin_audit_logs" },
  { id: "0011_cms_pages", importPath: "./migrations/0011_cms_pages" },
  { id: "0012_knowledge_chunks", importPath: "./migrations/0012_knowledge_chunks" },
  { id: "0013_site_config_versions", importPath: "./migrations/0013_site_config_versions" },
  { id: "0014_slug_reservations", importPath: "./migrations/0014_slug_reservations" },
];

export async function runMigrations() {
  const sequelize = getSequelize();
  const qi = sequelize.getQueryInterface();

  await qi.createTable(
    "schema_migrations",
    {
      id: { type: "VARCHAR(64)", allowNull: false, primaryKey: true },
      appliedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: sequelize.literal("now()") },
    },
    { logging: false },
  ).catch(() => {
    // table already exists
  });

  const [rows] = (await sequelize.query("SELECT id FROM schema_migrations", { logging: false })) as [
    Array<{ id: string }>,
    unknown,
  ];
  const applied = new Set(rows.map((r) => r.id));

  for (const m of MIGRATIONS) {
    if (applied.has(m.id)) continue;
    const mod = (await import(m.importPath)) as MigrationModule;
    await sequelize.transaction(async (transaction) => {
      await mod.up(qi);
      await sequelize.query("INSERT INTO schema_migrations (id) VALUES ($1)", {
        bind: [m.id],
        transaction,
        logging: false,
      });
    });
  }
}

