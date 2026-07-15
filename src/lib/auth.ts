import { type NextAuthOptions, getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isRole, type Role } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: Role;
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
        });
        if (!user) return null;
        if (user.isBlocked) throw new Error("BLOCKED");

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;

        await prisma.user.update({ where: { id: user.id }, data: { lastSeenAt: new Date() } });
        await logActivity(user.id, "LOGIN", `Вход в систему (${user.email})`);

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.avatarUrl ?? undefined,
          role: isRole(user.role) ? user.role : "EMPLOYEE",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = (user as unknown as SessionUser).id;
        token.role = (user as unknown as SessionUser).role;
      }
      // Allow client-side session.update({ name }) to refresh the JWT without re-login
      if (trigger === "update" && session?.name) {
        token.name = session.name;
      }
      // Re-check role/blocked status against DB on every request so role changes
      // or blocking take effect without forcing the user to log out manually.
      if (token.id) {
        const fresh = await prisma.user.findUnique({ where: { id: token.id as string } });
        if (!fresh || fresh.isBlocked) {
          token.blocked = true;
        } else {
          token.blocked = false;
          token.role = isRole(fresh.role) ? fresh.role : "EMPLOYEE";
          token.name = fresh.name;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as SessionUser).id = token.id as string;
        (session.user as SessionUser).role = (token.role as Role) ?? "EMPLOYEE";
        session.user.name = (token.name as string) ?? session.user.name;
        (session as unknown as { blocked?: boolean }).blocked = !!token.blocked;
      }
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      if (token?.id) {
        await logActivity(token.id as string, "LOGOUT", "Выход из системы");
      }
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export function getSession() {
  return getServerSession(authOptions);
}

export async function requireUserId(): Promise<string> {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  if ((session as unknown as { blocked?: boolean }).blocked) throw new Error("BLOCKED");
  return (session.user as SessionUser).id;
}

export async function requireCurrentUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session?.user) throw new Error("UNAUTHORIZED");
  if ((session as unknown as { blocked?: boolean }).blocked) throw new Error("BLOCKED");
  return session.user as SessionUser;
}

/**
 * Same as requireCurrentUser but never throws — returns null instead.
 * Use this in background/polling actions (heartbeat, unread counters, etc.)
 * where a blocked or expired session should fail silently instead of
 * spamming the server log / triggering the dev error overlay on every poll.
 */
export async function getCurrentUserSafe(): Promise<SessionUser | null> {
  try {
    const session = await getSession();
    if (!session?.user) return null;
    if ((session as unknown as { blocked?: boolean }).blocked) return null;
    return session.user as SessionUser;
  } catch {
    return null;
  }
}
