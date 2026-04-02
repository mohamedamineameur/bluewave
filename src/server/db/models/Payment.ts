import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export type PaymentStatus = "checkout_created" | "paid" | "failed" | "refunded";

export class Payment extends Model<InferAttributes<Payment>, InferCreationAttributes<Payment>> {
  declare id: CreationOptional<string>;
  declare bookingId: string;
  declare provider: "stripe";
  declare providerId: string;
  declare amountCents: number;
  declare currency: string;
  declare status: PaymentStatus;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initPaymentModel(sequelize: Sequelize) {
  Payment.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      bookingId: { type: DataTypes.UUID, allowNull: false },
      provider: { type: DataTypes.ENUM("stripe"), allowNull: false, defaultValue: "stripe" },
      providerId: { type: DataTypes.STRING(191), allowNull: false, unique: true },
      amountCents: { type: DataTypes.INTEGER, allowNull: false },
      currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: "CAD" },
      status: {
        type: DataTypes.ENUM("checkout_created", "paid", "failed", "refunded"),
        allowNull: false,
      },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "payments",
      modelName: "Payment",
      indexes: [{ unique: true, fields: ["provider", "providerId"] }, { fields: ["bookingId"] }],
    },
  );
}

