import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "payments",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        bookingId: {
          type: "UUID",
          allowNull: false,
          references: { model: "bookings", key: "id" },
          onDelete: "CASCADE",
        },
        provider: { type: "VARCHAR(20)", allowNull: false, defaultValue: "stripe" },
        providerId: { type: "VARCHAR(191)", allowNull: false, unique: true },
        amountCents: { type: "INTEGER", allowNull: false },
        currency: { type: "VARCHAR(3)", allowNull: false, defaultValue: "CAD" },
        status: { type: "VARCHAR(24)", allowNull: false },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addIndex("payments", ["bookingId"], { transaction });
    await queryInterface.addIndex("payments", ["provider", "providerId"], { unique: true, transaction });

    await queryInterface.createTable(
      "stripe_webhook_events",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        eventId: { type: "VARCHAR(191)", allowNull: false, unique: true },
        type: { type: "VARCHAR(120)", allowNull: false },
        receivedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        processedAt: { type: "TIMESTAMPTZ", allowNull: true },
        payload: { type: "JSONB", allowNull: false, defaultValue: queryInterface.sequelize.literal("'{}'::jsonb") },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addIndex("stripe_webhook_events", ["type", "receivedAt"], { transaction });
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("stripe_webhook_events", { transaction });
    await queryInterface.dropTable("payments", { transaction });
  });
}

