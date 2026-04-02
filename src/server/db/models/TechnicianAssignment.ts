import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class TechnicianAssignment extends Model<
  InferAttributes<TechnicianAssignment>,
  InferCreationAttributes<TechnicianAssignment>
> {
  declare id: CreationOptional<string>;
  declare bookingId: string;
  declare staffUserId: string;
  declare assignedAt: CreationOptional<Date>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initTechnicianAssignmentModel(sequelize: Sequelize) {
  TechnicianAssignment.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      bookingId: { type: DataTypes.UUID, allowNull: false },
      staffUserId: { type: DataTypes.UUID, allowNull: false },
      assignedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "technician_assignments",
      modelName: "TechnicianAssignment",
      indexes: [
        { unique: true, fields: ["bookingId", "staffUserId"] },
        { fields: ["staffUserId", "assignedAt"] },
      ],
    },
  );
}

