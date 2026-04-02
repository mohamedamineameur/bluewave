import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class Session extends Model<InferAttributes<Session>, InferCreationAttributes<Session>> {
  declare id: CreationOptional<string>;
  declare sessionToken: string;
  declare userId: string;
  declare expiresAt: Date;
  declare ip: string | null;
  declare userAgentHash: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initSessionModel(sequelize: Sequelize) {
  Session.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      sessionToken: { type: DataTypes.STRING(191), allowNull: false, unique: true },
      userId: { type: DataTypes.UUID, allowNull: false },
      expiresAt: { type: DataTypes.DATE, allowNull: false },
      ip: { type: DataTypes.STRING(64), allowNull: true },
      userAgentHash: { type: DataTypes.STRING(128), allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "sessions",
      modelName: "Session",
      indexes: [{ unique: true, fields: ["sessionToken"] }, { fields: ["userId"] }],
    },
  );
}

