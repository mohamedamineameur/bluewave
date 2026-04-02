import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class NotificationTemplate extends Model<
  InferAttributes<NotificationTemplate>,
  InferCreationAttributes<NotificationTemplate>
> {
  declare id: CreationOptional<string>;
  declare key: string;
  declare channel: "email" | "sms";
  declare subjectFr: string | null;
  declare subjectEn: string | null;
  declare bodyFr: string;
  declare bodyEn: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initNotificationTemplateModel(sequelize: Sequelize) {
  NotificationTemplate.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      key: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      channel: { type: DataTypes.ENUM("email", "sms"), allowNull: false },
      subjectFr: { type: DataTypes.STRING(200), allowNull: true },
      subjectEn: { type: DataTypes.STRING(200), allowNull: true },
      bodyFr: { type: DataTypes.TEXT, allowNull: false },
      bodyEn: { type: DataTypes.TEXT, allowNull: false },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "notification_templates",
      modelName: "NotificationTemplate",
      indexes: [{ unique: true, fields: ["key"] }, { fields: ["channel"] }],
    },
  );
}

