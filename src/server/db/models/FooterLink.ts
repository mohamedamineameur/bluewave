import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class FooterLink extends Model<InferAttributes<FooterLink>, InferCreationAttributes<FooterLink>> {
  declare id: CreationOptional<string>;
  declare footerColumnId: string;
  declare labelFr: string;
  declare labelEn: string;
  declare href: string;
  declare position: number;
  declare isExternal: CreationOptional<boolean>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initFooterLinkModel(sequelize: Sequelize) {
  FooterLink.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      footerColumnId: { type: DataTypes.UUID, allowNull: false },
      labelFr: { type: DataTypes.STRING(120), allowNull: false },
      labelEn: { type: DataTypes.STRING(120), allowNull: false },
      href: { type: DataTypes.STRING(500), allowNull: false },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      isExternal: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "footer_links",
      modelName: "FooterLink",
      indexes: [
        { fields: ["footerColumnId"] },
        { fields: ["position"] },
        { fields: ["isActive"] },
        { fields: ["footerColumnId", "position"] },
      ],
    },
  );
}

