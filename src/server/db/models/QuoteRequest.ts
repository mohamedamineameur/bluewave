import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export type QuoteRequestStatus = "new" | "in_review" | "answered" | "closed";

export class QuoteRequest extends Model<
  InferAttributes<QuoteRequest>,
  InferCreationAttributes<QuoteRequest>
> {
  declare id: CreationOptional<string>;
  declare publicRef: string;
  declare name: string;
  declare email: string;
  declare phone: string | null;
  declare category: "pool" | "handyman";
  declare description: string;
  declare address: string | null;
  declare preferredDates: string | null;
  declare locale: string;
  declare status: QuoteRequestStatus;
  declare assignedStaffUserId: string | null;
  declare internalNotes: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initQuoteRequestModel(sequelize: Sequelize) {
  QuoteRequest.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      publicRef: { type: DataTypes.STRING(32), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(180), allowNull: false },
      email: { type: DataTypes.CITEXT, allowNull: false, validate: { isEmail: true } },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      category: { type: DataTypes.ENUM("pool", "handyman"), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: false },
      address: { type: DataTypes.TEXT, allowNull: true },
      preferredDates: { type: DataTypes.TEXT, allowNull: true },
      locale: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "fr" },
      status: {
        type: DataTypes.ENUM("new", "in_review", "answered", "closed"),
        allowNull: false,
        defaultValue: "new",
      },
      assignedStaffUserId: { type: DataTypes.UUID, allowNull: true },
      internalNotes: { type: DataTypes.TEXT, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "quote_requests",
      modelName: "QuoteRequest",
      indexes: [{ unique: true, fields: ["publicRef"] }, { fields: ["status", "createdAt"] }],
    },
  );
}

