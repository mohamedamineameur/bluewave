import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export type NotificationJobStatus = "pending" | "processing" | "sent" | "failed" | "cancelled";

export class NotificationJob extends Model<
  InferAttributes<NotificationJob>,
  InferCreationAttributes<NotificationJob>
> {
  declare id: CreationOptional<string>;
  declare templateKey: string;
  declare channel: "email" | "sms";
  declare to: string;
  declare locale: "fr" | "en";
  declare payload: Record<string, unknown>;
  declare scheduledFor: Date;
  declare status: NotificationJobStatus;
  declare attempts: number;
  declare lastError: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initNotificationJobModel(sequelize: Sequelize) {
  NotificationJob.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      templateKey: { type: DataTypes.STRING(80), allowNull: false },
      channel: { type: DataTypes.ENUM("email", "sms"), allowNull: false },
      to: { type: DataTypes.STRING(320), allowNull: false },
      locale: { type: DataTypes.ENUM("fr", "en"), allowNull: false },
      payload: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      scheduledFor: { type: DataTypes.DATE, allowNull: false },
      status: {
        type: DataTypes.ENUM("pending", "processing", "sent", "failed", "cancelled"),
        allowNull: false,
        defaultValue: "pending",
      },
      attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      lastError: { type: DataTypes.TEXT, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "notification_jobs",
      modelName: "NotificationJob",
      indexes: [{ fields: ["status", "scheduledFor"] }, { fields: ["templateKey"] }],
    },
  );
}

