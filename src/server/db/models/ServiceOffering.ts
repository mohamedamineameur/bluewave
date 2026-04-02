import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class ServiceOffering extends Model<
  InferAttributes<ServiceOffering>,
  InferCreationAttributes<ServiceOffering>
> {
  declare id: CreationOptional<string>;
  declare categoryId: string;
  declare slug: string;
  declare titleFr: string;
  declare titleEn: string;
  declare descriptionFr: string | null;
  declare descriptionEn: string | null;
  declare baseDurationMin: number;
  declare basePriceCents: number;
  declare currency: string;
  declare isActive: boolean;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initServiceOfferingModel(sequelize: Sequelize) {
  ServiceOffering.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      categoryId: { type: DataTypes.UUID, allowNull: false },
      slug: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      titleFr: { type: DataTypes.STRING(180), allowNull: false },
      titleEn: { type: DataTypes.STRING(180), allowNull: false },
      descriptionFr: { type: DataTypes.TEXT, allowNull: true },
      descriptionEn: { type: DataTypes.TEXT, allowNull: true },
      baseDurationMin: { type: DataTypes.INTEGER, allowNull: false },
      basePriceCents: { type: DataTypes.INTEGER, allowNull: false },
      currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: "CAD" },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "service_offerings",
      modelName: "ServiceOffering",
      indexes: [
        { unique: true, fields: ["slug"] },
        { fields: ["categoryId"] },
        { fields: ["isActive"] },
      ],
    },
  );
}

