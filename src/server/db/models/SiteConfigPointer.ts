import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class SiteConfigPointer extends Model<
  InferAttributes<SiteConfigPointer>,
  InferCreationAttributes<SiteConfigPointer>
> {
  declare siteId: string;
  declare publishedVersionId: string | null;
  declare draftVersionId: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initSiteConfigPointerModel(sequelize: Sequelize) {
  SiteConfigPointer.init(
    {
      siteId: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
      publishedVersionId: { type: DataTypes.UUID, allowNull: true },
      draftVersionId: { type: DataTypes.UUID, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "site_config_pointers",
      modelName: "SiteConfigPointer",
    },
  );
}

