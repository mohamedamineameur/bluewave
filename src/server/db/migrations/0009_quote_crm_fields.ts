import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.addColumn(
      "quote_requests",
      "assignedStaffUserId",
      { type: "UUID", allowNull: true },
      { transaction },
    );
    await queryInterface.addColumn(
      "quote_requests",
      "internalNotes",
      { type: "TEXT", allowNull: true },
      { transaction },
    );
    await queryInterface.addIndex("quote_requests", ["assignedStaffUserId"], { transaction });
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.removeColumn("quote_requests", "internalNotes", { transaction });
    await queryInterface.removeColumn("quote_requests", "assignedStaffUserId", { transaction });
  });
}

