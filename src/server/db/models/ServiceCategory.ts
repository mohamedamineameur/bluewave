import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class ServiceCategory extends Model<
  InferAttributes<ServiceCategory>,
  InferCreationAttributes<ServiceCategory>
> {
  declare id: CreationOptional<string>;
  declare key: "pool" | "handyman";
  declare titleFr: string;
  declare titleEn: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initServiceCategoryModel(sequelize: Sequelize) {
  ServiceCategory.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      key: { type: DataTypes.ENUM("pool", "handyman"), allowNull: false, unique: true },
      titleFr: { type: DataTypes.STRING(120), allowNull: false },
      titleEn: { type: DataTypes.STRING(120), allowNull: false },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "service_categories",
      modelName: "ServiceCategory",
      indexes: [{ unique: true, fields: ["key"] }],
    },
  );
}

