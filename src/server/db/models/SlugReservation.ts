import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export type SlugScope = "service_offering";
export type SlugReservationStatus = "reserved" | "claimed";

export class SlugReservation extends Model<
  InferAttributes<SlugReservation>,
  InferCreationAttributes<SlugReservation>
> {
  declare id: CreationOptional<string>;
  declare scope: SlugScope;
  declare slug: string;
  declare status: SlugReservationStatus;
  declare reservedByUserId: string | null;
  declare expiresAt: Date | null;
  declare entityType: string | null;
  declare entityId: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initSlugReservationModel(sequelize: Sequelize) {
  SlugReservation.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      scope: { type: DataTypes.STRING(40), allowNull: false },
      slug: { type: DataTypes.STRING(80), allowNull: false },
      status: { type: DataTypes.STRING(16), allowNull: false },
      reservedByUserId: { type: DataTypes.UUID, allowNull: true },
      expiresAt: { type: DataTypes.DATE, allowNull: true },
      entityType: { type: DataTypes.STRING(40), allowNull: true },
      entityId: { type: DataTypes.UUID, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "slug_reservations",
      modelName: "SlugReservation",
      indexes: [
        { unique: true, fields: ["scope", "slug"] },
        { fields: ["scope", "status"] },
        { fields: ["expiresAt"] },
        { fields: ["entityType", "entityId"] },
      ],
    },
  );
}

