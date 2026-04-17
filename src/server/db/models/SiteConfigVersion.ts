import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export type SiteConfigVersionStatus = "draft" | "published" | "archived";

export class SiteConfigVersion extends Model<
  InferAttributes<SiteConfigVersion>,
  InferCreationAttributes<SiteConfigVersion>
> {
  declare id: CreationOptional<string>;
  declare siteId: string;
  declare version: number;
  declare status: SiteConfigVersionStatus;
  declare note: string;
  declare configJson: Record<string, unknown>;
  declare createdBy: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initSiteConfigVersionModel(sequelize: Sequelize) {
  SiteConfigVersion.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      siteId: { type: DataTypes.UUID, allowNull: false },
      version: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.STRING(16), allowNull: false },
      note: { type: DataTypes.STRING(240), allowNull: false, defaultValue: "" },
      configJson: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      createdBy: { type: DataTypes.UUID, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "site_config_versions",
      modelName: "SiteConfigVersion",
      indexes: [
        { unique: true, fields: ["siteId", "version"] },
        { fields: ["siteId", "status"] },
        { fields: ["createdAt"] },
      ],
    },
  );
}

