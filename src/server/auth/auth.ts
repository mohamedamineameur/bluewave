import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

import { authorizeAdminCredentials } from "./adminCredentials";
import { sequelizeAdapter } from "./adapter";

export const authOptions: NextAuthOptions = {
  adapter: sequelizeAdapter(),
  session: { strategy: "database" },
  providers: [
    Credentials({
      id: "admin-credentials",
      name: "AdminCredentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "");
        const password = String(credentials?.password ?? "");
        return authorizeAdminCredentials(email, password);
      },
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
      }
      return token;
    },
    async session({ session, user, token }) {
      if (session.user) {
        const resolvedUserId = user?.id ?? token?.sub;
        if (resolvedUserId) {
          session.user.id = resolvedUserId;
        }
      }
      return session;
    },
  },
};

export function auth() {
  return getServerSession(authOptions);
}

