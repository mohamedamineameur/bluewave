import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class NotificationDelivery extends Model<
  InferAttributes<NotificationDelivery>,
  InferCreationAttributes<NotificationDelivery>
> {
  declare id: CreationOptional<string>;
  declare jobId: string;
  declare providerMessageId: string | null;
  declare status: "sent" | "failed";
  declare sentAt: CreationOptional<Date>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initNotificationDeliveryModel(sequelize: Sequelize) {
  NotificationDelivery.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      jobId: { type: DataTypes.UUID, allowNull: false },
      providerMessageId: { type: DataTypes.STRING(191), allowNull: true },
      status: { type: DataTypes.ENUM("sent", "failed"), allowNull: false },
      sentAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "notification_deliveries",
      modelName: "NotificationDelivery",
      indexes: [{ fields: ["jobId"] }, { fields: ["sentAt"] }],
    },
  );
}

