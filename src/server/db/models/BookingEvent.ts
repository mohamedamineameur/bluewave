import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class BookingEvent extends Model<
  InferAttributes<BookingEvent>,
  InferCreationAttributes<BookingEvent>
> {
  declare id: CreationOptional<string>;
  declare bookingId: string;
  declare type: string;
  declare payload: Record<string, unknown>;
  declare actorUserId: string | null;
  declare createdAt: CreationOptional<Date>;
}

export function initBookingEventModel(sequelize: Sequelize) {
  BookingEvent.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      bookingId: { type: DataTypes.UUID, allowNull: false },
      type: { type: DataTypes.STRING(60), allowNull: false },
      payload: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      actorUserId: { type: DataTypes.UUID, allowNull: true },
      createdAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "booking_events",
      modelName: "BookingEvent",
      timestamps: false,
      indexes: [{ fields: ["bookingId", "createdAt"] }, { fields: ["type"] }],
    },
  );
}

