import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "quote_requests",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        publicRef: { type: "VARCHAR(32)", allowNull: false, unique: true },
        name: { type: "VARCHAR(180)", allowNull: false },
        email: { type: "CITEXT", allowNull: false },
        phone: { type: "VARCHAR(30)", allowNull: true },
        category: { type: "VARCHAR(24)", allowNull: false },
        description: { type: "TEXT", allowNull: false },
        address: { type: "TEXT", allowNull: true },
        preferredDates: { type: "TEXT", allowNull: true },
        locale: { type: "VARCHAR(10)", allowNull: false, defaultValue: "fr" },
        status: { type: "VARCHAR(24)", allowNull: false, defaultValue: "new" },
        createdAt: {
          type: "TIMESTAMPTZ",
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("now()"),
        },
        updatedAt: {
          type: "TIMESTAMPTZ",
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("now()"),
        },
      },
      { transaction },
    );

    await queryInterface.addIndex("quote_requests", ["status", "createdAt"], { transaction });
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("quote_requests", { transaction });
  });
}

