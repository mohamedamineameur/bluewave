import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class StripeWebhookEvent extends Model<
  InferAttributes<StripeWebhookEvent>,
  InferCreationAttributes<StripeWebhookEvent>
> {
  declare id: CreationOptional<string>;
  declare eventId: string;
  declare type: string;
  declare receivedAt: CreationOptional<Date>;
  declare processedAt: Date | null;
  declare payload: Record<string, unknown>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initStripeWebhookEventModel(sequelize: Sequelize) {
  StripeWebhookEvent.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      eventId: { type: DataTypes.STRING(191), allowNull: false, unique: true },
      type: { type: DataTypes.STRING(120), allowNull: false },
      receivedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      processedAt: { type: DataTypes.DATE, allowNull: true },
      payload: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "stripe_webhook_events",
      modelName: "StripeWebhookEvent",
      indexes: [{ unique: true, fields: ["eventId"] }, { fields: ["type", "receivedAt"] }],
    },
  );
}

