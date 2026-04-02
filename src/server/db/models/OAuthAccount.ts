import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from "sequelize";

export class OAuthAccount extends Model<
  InferAttributes<OAuthAccount>,
  InferCreationAttributes<OAuthAccount>
> {
  declare id: CreationOptional<string>;
  declare userId: string;
  declare provider: string;
  declare providerAccountId: string;
  declare type: string;
  declare accessToken: string | null;
  declare refreshToken: string | null;
  declare expiresAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initOAuthAccountModel(sequelize: Sequelize) {
  OAuthAccount.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      userId: { type: DataTypes.UUID, allowNull: false },
      provider: { type: DataTypes.STRING(50), allowNull: false },
      providerAccountId: { type: DataTypes.STRING(191), allowNull: false },
      type: { type: DataTypes.STRING(30), allowNull: false, defaultValue: "oauth" },
      accessToken: { type: DataTypes.TEXT, allowNull: true },
      refreshToken: { type: DataTypes.TEXT, allowNull: true },
      expiresAt: { type: DataTypes.DATE, allowNull: true },
      createdAt: DataTypes.DATE,
      updatedAt: DataTypes.DATE,
    },
    {
      sequelize,
      tableName: "oauth_accounts",
      modelName: "OAuthAccount",
      indexes: [{ unique: true, fields: ["provider", "providerAccountId"] }, { fields: ["userId"] }],
    },
  );
}

