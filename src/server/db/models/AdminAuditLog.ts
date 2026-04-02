import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class AdminAuditLog extends Model<
  InferAttributes<AdminAuditLog>,
  InferCreationAttributes<AdminAuditLog>
> {
  declare id: CreationOptional<string>;
  declare actorUserId: string;
  declare action: string;
  declare entityType: string;
  declare entityId: string | null;
  declare payload: Record<string, unknown>;
  declare createdAt: CreationOptional<Date>;
}

export function initAdminAuditLogModel(sequelize: Sequelize) {
  AdminAuditLog.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      actorUserId: { type: DataTypes.UUID, allowNull: false },
      action: { type: DataTypes.STRING(120), allowNull: false },
      entityType: { type: DataTypes.STRING(80), allowNull: false },
      entityId: { type: DataTypes.UUID, allowNull: true },
      payload: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      createdAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "admin_audit_logs",
      modelName: "AdminAuditLog",
      timestamps: false,
      updatedAt: false,
      indexes: [{ fields: ["actorUserId", "createdAt"] }, { fields: ["action"] }, { fields: ["entityType"] }],
    },
  );
}

