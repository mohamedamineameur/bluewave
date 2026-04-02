import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class SiteSetting extends Model<
  InferAttributes<SiteSetting>,
  InferCreationAttributes<SiteSetting>
> {
  declare id: CreationOptional<string>;
  declare key: string;
  declare value: Record<string, unknown>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initSiteSettingModel(sequelize: Sequelize) {
  SiteSetting.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      key: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      value: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "site_settings",
      modelName: "SiteSetting",
      indexes: [{ unique: true, fields: ["key"] }],
    },
  );
}

