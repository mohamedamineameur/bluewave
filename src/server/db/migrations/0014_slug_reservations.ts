import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "slug_reservations",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        scope: { type: "VARCHAR(40)", allowNull: false },
        slug: { type: "VARCHAR(80)", allowNull: false },
        status: { type: "VARCHAR(16)", allowNull: false },
        reservedByUserId: { type: "UUID", allowNull: true, references: { model: "users", key: "id" }, onDelete: "SET NULL" },
        expiresAt: { type: "TIMESTAMPTZ", allowNull: true },
        entityType: { type: "VARCHAR(40)", allowNull: true },
        entityId: { type: "UUID", allowNull: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
      },
      { transaction },
    );

    await queryInterface.addIndex("slug_reservations", ["scope", "slug"], { unique: true, transaction });
    await queryInterface.addIndex("slug_reservations", ["scope", "status"], { transaction });
    await queryInterface.addIndex("slug_reservations", ["expiresAt"], { transaction });
    await queryInterface.addIndex("slug_reservations", ["entityType", "entityId"], { transaction });

    // Backfill: existing offerings are already unique by constraint, store them as claimed.
    await queryInterface.sequelize.query(
      `INSERT INTO slug_reservations (scope, slug, status, "reservedByUserId", "expiresAt", "entityType", "entityId")
       SELECT 'service_offering', slug, 'claimed', NULL, NULL, 'service_offering', id
       FROM service_offerings
       ON CONFLICT (scope, slug) DO NOTHING`,
      { transaction },
    );
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("slug_reservations", { transaction });
  });
}

