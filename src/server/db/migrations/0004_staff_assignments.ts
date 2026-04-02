import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "technician_assignments",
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
        staffUserId: {
          type: "UUID",
          allowNull: false,
          references: { model: "users", key: "id" },
          onDelete: "CASCADE",
        },
        assignedAt: {
          type: "TIMESTAMPTZ",
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("now()"),
        },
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
    await queryInterface.addConstraint("technician_assignments", {
      fields: ["bookingId", "staffUserId"],
      type: "unique",
      name: "uq_technician_assignments_booking_staff",
      transaction,
    });
    await queryInterface.addIndex("technician_assignments", ["staffUserId", "assignedAt"], {
      transaction,
    });
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("technician_assignments", { transaction });
  });
}

