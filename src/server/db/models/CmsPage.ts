import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class CmsPage extends Model<InferAttributes<CmsPage>, InferCreationAttributes<CmsPage>> {
  declare id: CreationOptional<string>;
  declare slug: string;
  declare locale: string;
  declare title: string;
  declare metaTitle: CreationOptional<string | null>;
  declare metaDescription: CreationOptional<string | null>;
  declare published: CreationOptional<boolean>;
  declare publishedAt: CreationOptional<Date | null>;
  declare blocks: CreationOptional<unknown[]>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initCmsPageModel(sequelize: Sequelize) {
  CmsPage.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      slug: { type: DataTypes.STRING(120), allowNull: false },
      locale: { type: DataTypes.STRING(5), allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      metaTitle: { type: DataTypes.STRING(200), allowNull: true },
      metaDescription: { type: DataTypes.STRING(500), allowNull: true },
      published: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      publishedAt: { type: DataTypes.DATE, allowNull: true },
      blocks: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "cms_pages",
      modelName: "CmsPage",
      indexes: [
        { unique: true, fields: ["slug", "locale"] },
        { fields: ["published", "locale"] },
      ],
    },
  );
}
