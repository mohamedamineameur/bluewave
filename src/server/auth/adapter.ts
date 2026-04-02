import type { Adapter, AdapterAccount, AdapterSession, AdapterUser } from "next-auth/adapters";

import { getDb } from "@/server/db";
import { OAuthAccount } from "@/server/db/models/OAuthAccount";
import { Session } from "@/server/db/models/Session";
import { User } from "@/server/db/models/User";
import { assignRoleToUser, ensureCoreRoles } from "@/server/auth/roles";

export function sequelizeAdapter(): Adapter {
  const ensureDb = () => {
    getDb();
  };

  return {
    async createUser(user: Omit<AdapterUser, "id">) {
      ensureDb();
      if (!user.email) {
        throw new Error("Email is required");
      }
      const created = await User.create({
        email: user.email,
        firstName: (user.name ?? null) ? user.name?.split(" ").slice(0, 1).join(" ") ?? null : null,
        lastName: (user.name ?? null) ? user.name?.split(" ").slice(1).join(" ") ?? null : null,
        locale: "fr",
        status: "active",
      });
      await ensureCoreRoles();
      await assignRoleToUser(created.id, "client");
      return {
        id: created.id,
        email: created.email,
        emailVerified: null,
        name: user.name ?? null,
        image: null,
      };
    },

    async getUser(id: string) {
      ensureDb();
      const u = await User.findByPk(id);
      if (!u) return null;
      return {
        id: u.id,
        email: u.email,
        emailVerified: null,
        name: [u.firstName, u.lastName].filter(Boolean).join(" ") || null,
        image: null,
      };
    },

    async getUserByEmail(email: string) {
      ensureDb();
      const u = await User.findOne({ where: { email } });
      if (!u) return null;
      return {
        id: u.id,
        email: u.email,
        emailVerified: null,
        name: [u.firstName, u.lastName].filter(Boolean).join(" ") || null,
        image: null,
      };
    },

    async getUserByAccount({
      provider,
      providerAccountId,
    }: Pick<AdapterAccount, "provider" | "providerAccountId">) {
      ensureDb();
      const account = await OAuthAccount.findOne({ where: { provider, providerAccountId } });
      if (!account) return null;
      const u = await User.findByPk(account.userId);
      if (!u) return null;
      return {
        id: u.id,
        email: u.email,
        emailVerified: null,
        name: [u.firstName, u.lastName].filter(Boolean).join(" ") || null,
        image: null,
      };
    },

    async updateUser(user: Partial<AdapterUser> & Pick<AdapterUser, "id">) {
      ensureDb();
      const u = await User.findByPk(user.id);
      if (!u) {
        throw new Error("User not found");
      }
      if (user.email) u.email = user.email;
      if (user.name !== undefined) {
        const parts = (user.name ?? "").trim().split(/\s+/).filter(Boolean);
        u.firstName = parts.length ? parts[0] : null;
        u.lastName = parts.length > 1 ? parts.slice(1).join(" ") : null;
      }
      await u.save();
      return {
        id: u.id,
        email: u.email,
        emailVerified: null,
        name: user.name ?? null,
        image: null,
      };
    },

    async deleteUser(userId: string) {
      ensureDb();
      await User.destroy({ where: { id: userId } });
    },

    async linkAccount(account: AdapterAccount) {
      ensureDb();
      await OAuthAccount.create({
        userId: account.userId,
        provider: account.provider,
        providerAccountId: account.providerAccountId,
        type: account.type,
        accessToken: account.access_token ?? null,
        refreshToken: account.refresh_token ?? null,
        expiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
      });
      return account;
    },

    async unlinkAccount({
      provider,
      providerAccountId,
    }: Pick<AdapterAccount, "provider" | "providerAccountId">) {
      ensureDb();
      await OAuthAccount.destroy({ where: { provider, providerAccountId } });
    },

    async createSession(session: AdapterSession) {
      ensureDb();
      const created = await Session.create({
        sessionToken: session.sessionToken,
        userId: session.userId,
        expiresAt: session.expires,
        ip: null,
        userAgentHash: null,
      });
      return { sessionToken: created.sessionToken, userId: created.userId, expires: created.expiresAt };
    },

    async getSessionAndUser(sessionToken: string) {
      ensureDb();
      const s = await Session.findOne({ where: { sessionToken } });
      if (!s) return null;
      const u = await User.findByPk(s.userId);
      if (!u) return null;
      return {
        session: { sessionToken: s.sessionToken, userId: s.userId, expires: s.expiresAt },
        user: {
          id: u.id,
          email: u.email,
          emailVerified: null,
          name: [u.firstName, u.lastName].filter(Boolean).join(" ") || null,
          image: null,
        },
      };
    },

    async updateSession(session: Partial<AdapterSession> & Pick<AdapterSession, "sessionToken">) {
      ensureDb();
      const s = await Session.findOne({ where: { sessionToken: session.sessionToken } });
      if (!s) return null;
      if (session.expires) s.expiresAt = session.expires;
      await s.save();
      return { sessionToken: s.sessionToken, userId: s.userId, expires: s.expiresAt };
    },

    async deleteSession(sessionToken: string) {
      ensureDb();
      await Session.destroy({ where: { sessionToken } });
    },
  };
}

