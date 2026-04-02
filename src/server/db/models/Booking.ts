import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export type BookingStatus =
  | "requested"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export class Booking extends Model<InferAttributes<Booking>, InferCreationAttributes<Booking>> {
  declare id: CreationOptional<string>;
  declare publicRef: string;
  declare userId: string;
  declare serviceOfferingId: string;
  declare addressId: string;
  declare scheduledStart: Date;
  declare scheduledEnd: Date;
  declare status: BookingStatus;
  declare notesClient: string | null;
  declare notesInternal: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initBookingModel(sequelize: Sequelize) {
  Booking.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      publicRef: { type: DataTypes.STRING(32), allowNull: false, unique: true },
      userId: { type: DataTypes.UUID, allowNull: false },
      serviceOfferingId: { type: DataTypes.UUID, allowNull: false },
      addressId: { type: DataTypes.UUID, allowNull: false },
      scheduledStart: { type: DataTypes.DATE, allowNull: false },
      scheduledEnd: { type: DataTypes.DATE, allowNull: false },
      status: {
        type: DataTypes.ENUM(
          "requested",
          "confirmed",
          "in_progress",
          "completed",
          "cancelled",
          "no_show",
        ),
        allowNull: false,
        defaultValue: "requested",
      },
      notesClient: { type: DataTypes.TEXT, allowNull: true },
      notesInternal: { type: DataTypes.TEXT, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "bookings",
      modelName: "Booking",
      indexes: [
        { unique: true, fields: ["publicRef"] },
        { fields: ["userId", "createdAt"] },
        { fields: ["status", "scheduledStart"] },
      ],
    },
  );
}

