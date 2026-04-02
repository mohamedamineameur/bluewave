import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class Address extends Model<InferAttributes<Address>, InferCreationAttributes<Address>> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare label: string | null;
  declare line1: string;
  declare line2: string | null;
  declare city: string;
  declare region: string;
  declare postalCode: string;
  declare country: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initAddressModel(sequelize: Sequelize) {
  Address.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      userId: { type: DataTypes.UUID, allowNull: false },
      label: { type: DataTypes.STRING(80), allowNull: true },
      line1: { type: DataTypes.STRING(180), allowNull: false },
      line2: { type: DataTypes.STRING(180), allowNull: true },
      city: { type: DataTypes.STRING(120), allowNull: false },
      region: { type: DataTypes.STRING(120), allowNull: false },
      postalCode: { type: DataTypes.STRING(30), allowNull: false },
      country: { type: DataTypes.STRING(2), allowNull: false, defaultValue: "CA" },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "addresses",
      modelName: "Address",
      indexes: [{ fields: ["userId"] }],
    },
  );
}

