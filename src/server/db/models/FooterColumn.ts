import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class FooterColumn extends Model<
  InferAttributes<FooterColumn>,
  InferCreationAttributes<FooterColumn>
> {
  declare id: CreationOptional<string>;
  declare slug: string;
  declare titleFr: string;
  declare titleEn: string;
  declare position: number;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initFooterColumnModel(sequelize: Sequelize) {
  FooterColumn.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      slug: { type: DataTypes.STRING(64), allowNull: false, unique: true },
      titleFr: { type: DataTypes.STRING(120), allowNull: false },
      titleEn: { type: DataTypes.STRING(120), allowNull: false },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "footer_columns",
      modelName: "FooterColumn",
      indexes: [{ unique: true, fields: ["slug"] }, { fields: ["position"] }, { fields: ["isActive"] }],
    },
  );
}

