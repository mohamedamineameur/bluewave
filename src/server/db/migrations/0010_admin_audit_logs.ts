import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "admin_audit_logs",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        actorUserId: { type: "UUID", allowNull: false },
        action: { type: "VARCHAR(120)", allowNull: false },
        entityType: { type: "VARCHAR(80)", allowNull: false },
        entityId: { type: "UUID", allowNull: true },
        payload: { type: "JSONB", allowNull: false, defaultValue: queryInterface.sequelize.literal("'{}'::jsonb") },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
      },
      { transaction },
    );

    await queryInterface.addIndex("admin_audit_logs", ["actorUserId", "createdAt"], { transaction });
    await queryInterface.addIndex("admin_audit_logs", ["action"], { transaction });
    await queryInterface.addIndex("admin_audit_logs", ["entityType"], { transaction });
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("admin_audit_logs", { transaction });
  });
}

