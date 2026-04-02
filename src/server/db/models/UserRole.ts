import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class UserRole extends Model<InferAttributes<UserRole>, InferCreationAttributes<UserRole>> {
  declare userId: string;
  declare roleId: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initUserRoleModel(sequelize: Sequelize) {
  UserRole.init(
    {
      userId: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
      roleId: { type: DataTypes.UUID, allowNull: false, primaryKey: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "user_roles",
      modelName: "UserRole",
      indexes: [
        { unique: true, fields: ["userId", "roleId"] },
        { fields: ["roleId"] },
      ],
    },
  );
}

