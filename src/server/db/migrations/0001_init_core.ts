import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.query('CREATE EXTENSION IF NOT EXISTS "citext";');

  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "users",
      {
        id: { type: "UUID", primaryKey: true, allowNull: false, defaultValue: queryInterface.sequelize.literal("gen_random_uuid()") },
        email: { type: "CITEXT", allowNull: false, unique: true },
        firstName: { type: "VARCHAR(120)", allowNull: true },
        lastName: { type: "VARCHAR(120)", allowNull: true },
        phone: { type: "VARCHAR(30)", allowNull: true },
        locale: { type: "VARCHAR(10)", allowNull: false, defaultValue: "fr" },
        status: { type: "VARCHAR(16)", allowNull: false, defaultValue: "active" },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );

    await queryInterface.createTable(
      "roles",
      {
        id: { type: "UUID", primaryKey: true, allowNull: false, defaultValue: queryInterface.sequelize.literal("gen_random_uuid()") },
        key: { type: "VARCHAR(32)", allowNull: false, unique: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );

    await queryInterface.createTable(
      "user_roles",
      {
        userId: { type: "UUID", allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
        roleId: { type: "UUID", allowNull: false, references: { model: "roles", key: "id" }, onDelete: "CASCADE" },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addConstraint("user_roles", {
      fields: ["userId", "roleId"],
      type: "primary key",
      name: "pk_user_roles",
      transaction,
    });

    await queryInterface.createTable(
      "oauth_accounts",
      {
        id: { type: "UUID", primaryKey: true, allowNull: false, defaultValue: queryInterface.sequelize.literal("gen_random_uuid()") },
        userId: { type: "UUID", allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
        provider: { type: "VARCHAR(50)", allowNull: false },
        providerAccountId: { type: "VARCHAR(191)", allowNull: false },
        type: { type: "VARCHAR(30)", allowNull: false, defaultValue: "oauth" },
        accessToken: { type: "TEXT", allowNull: true },
        refreshToken: { type: "TEXT", allowNull: true },
        expiresAt: { type: "TIMESTAMPTZ", allowNull: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addConstraint("oauth_accounts", {
      fields: ["provider", "providerAccountId"],
      type: "unique",
      name: "uq_oauth_accounts_provider_providerAccountId",
      transaction,
    });

    await queryInterface.createTable(
      "sessions",
      {
        id: { type: "UUID", primaryKey: true, allowNull: false, defaultValue: queryInterface.sequelize.literal("gen_random_uuid()") },
        sessionToken: { type: "VARCHAR(191)", allowNull: false, unique: true },
        userId: { type: "UUID", allowNull: false, references: { model: "users", key: "id" }, onDelete: "CASCADE" },
        expiresAt: { type: "TIMESTAMPTZ", allowNull: false },
        ip: { type: "VARCHAR(64)", allowNull: true },
        userAgentHash: { type: "VARCHAR(128)", allowNull: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("sessions", { transaction });
    await queryInterface.dropTable("oauth_accounts", { transaction });
    await queryInterface.dropTable("user_roles", { transaction });
    await queryInterface.dropTable("roles", { transaction });
    await queryInterface.dropTable("users", { transaction });
  });
}

