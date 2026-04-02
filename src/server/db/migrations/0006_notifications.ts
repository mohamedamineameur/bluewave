import type { QueryInterface } from "sequelize";

export async function up(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "notification_templates",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        key: { type: "VARCHAR(80)", allowNull: false, unique: true },
        channel: { type: "VARCHAR(10)", allowNull: false },
        subjectFr: { type: "VARCHAR(200)", allowNull: true },
        subjectEn: { type: "VARCHAR(200)", allowNull: true },
        bodyFr: { type: "TEXT", allowNull: false },
        bodyEn: { type: "TEXT", allowNull: false },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addIndex("notification_templates", ["channel"], { transaction });

    await queryInterface.createTable(
      "notification_jobs",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        templateKey: { type: "VARCHAR(80)", allowNull: false },
        channel: { type: "VARCHAR(10)", allowNull: false },
        "to": { type: "VARCHAR(320)", allowNull: false },
        locale: { type: "VARCHAR(2)", allowNull: false },
        payload: { type: "JSONB", allowNull: false, defaultValue: queryInterface.sequelize.literal("'{}'::jsonb") },
        scheduledFor: { type: "TIMESTAMPTZ", allowNull: false },
        status: { type: "VARCHAR(16)", allowNull: false, defaultValue: "pending" },
        attempts: { type: "INTEGER", allowNull: false, defaultValue: 0 },
        lastError: { type: "TEXT", allowNull: true },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addIndex("notification_jobs", ["status", "scheduledFor"], { transaction });
    await queryInterface.addIndex("notification_jobs", ["templateKey"], { transaction });

    await queryInterface.createTable(
      "notification_deliveries",
      {
        id: {
          type: "UUID",
          primaryKey: true,
          allowNull: false,
          defaultValue: queryInterface.sequelize.literal("gen_random_uuid()"),
        },
        jobId: {
          type: "UUID",
          allowNull: false,
          references: { model: "notification_jobs", key: "id" },
          onDelete: "CASCADE",
        },
        providerMessageId: { type: "VARCHAR(191)", allowNull: true },
        status: { type: "VARCHAR(10)", allowNull: false },
        sentAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        createdAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") },
        updatedAt: { type: "TIMESTAMPTZ", allowNull: false, defaultValue: queryInterface.sequelize.literal("now()") }
      },
      { transaction },
    );
    await queryInterface.addIndex("notification_deliveries", ["jobId"], { transaction });
    await queryInterface.addIndex("notification_deliveries", ["sentAt"], { transaction });

    await queryInterface.sequelize.query(
      `INSERT INTO notification_templates (key, channel, "subjectFr", "subjectEn", "bodyFr", "bodyEn") VALUES
       ('booking_confirmation_email','email','Confirmation de réservation','Booking confirmation','Votre réservation {{publicRef}} est reçue.','Your booking {{publicRef}} was received.'),
       ('booking_confirmation_sms','sms',NULL,NULL,'BlueWave: réservation {{publicRef}} reçue.','BlueWave: booking {{publicRef}} received.'),
       ('booking_reminder_email','email','Rappel de rendez-vous','Appointment reminder','Rappel: votre rendez-vous {{publicRef}} est prévu le {{scheduledStart}}.','Reminder: your appointment {{publicRef}} is scheduled for {{scheduledStart}}.'),
       ('booking_reminder_sms','sms',NULL,NULL,'BlueWave: rappel {{publicRef}} le {{scheduledStart}}.','BlueWave: reminder {{publicRef}} at {{scheduledStart}}.')`,
      { transaction },
    );
  });
}

export async function down(queryInterface: QueryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("notification_deliveries", { transaction });
    await queryInterface.dropTable("notification_jobs", { transaction });
    await queryInterface.dropTable("notification_templates", { transaction });
  });
}

