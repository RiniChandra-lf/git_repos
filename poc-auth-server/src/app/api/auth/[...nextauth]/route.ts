import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import AzureADProvider from "next-auth/providers/azure-ad";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          console.log("Credentials authorize:", { credentials });
          const { email, password } = z
            .object({
              email: z.string().email(),
              password: z.string().min(8),
            })
            .parse(credentials);

          console.log("Looking up user with email:", email);
          const user = await prisma.user.findUnique({ where: { email } });
          console.log("User found:", user ? { email: user.email, name: user.name, hasPassword: !!user.password, storedHash: user.password } : null);

          if (!user?.password) {
            console.log("No user or password found for email:", email);
            throw new Error("User not found or no password set");
          }

          console.log("Comparing password for:", email, { inputPassword: password, storedHash: user.password });
          const isValid = await bcrypt.compare(password, user.password);
          console.log("Password valid:", isValid);

          if (!isValid) {
            console.log("Invalid password for:", email);
            throw new Error("Invalid password");
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          };
        } catch (error) {
          console.error("Authorize error:", error);
          return null;
        }
      },
    }),
    AzureADProvider({
      clientId: process.env.AUTH_AZURE_AD_CLIENT_ID!,
      clientSecret: process.env.AUTH_AZURE_AD_CLIENT_SECRET!,
      tenantId: process.env.AUTH_AZURE_AD_TENANT_ID!,
      authorization: { params: { scope: "openid email profile User.Read" } },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      console.log("SignIn callback:", { user, account, profile });
      // If an OAuth login (Azure AD), check if the user exists or create/link
      if (account?.provider === "azure-ad") {
        const existingUser = await prisma.user.findUnique({ where: { email: user.email } });
        if (!existingUser) {
          // Create new user if not exists
          console.log("Creating new user for Azure AD:", user.email);
        } else if (existingUser.id !== user.id) {
          console.log("Existing user found, ensuring account linkage:", user.email);
          const existingAccount = await prisma.account.findFirst({
            where: { provider: "azure-ad", providerAccountId: account.providerAccountId },
          });
          if (!existingAccount) {
            console.log("Linking Azure AD account to existing user:", user.email);
            await prisma.account.create({
              data: {
                userId: existingUser.id,
                provider: "azure-ad",
                providerAccountId: account.providerAccountId,
                access_token: account.access_token,
                expires_at: account.expires_at,
                refresh_token: account.refresh_token,
                id_token: account.id_token,
              },
            });
          }
        }
      }
      return true;
    },
    async jwt({ token, user, account }) {
      console.log("JWT callback:", { user, account });
      if (user && account) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.role = user.role || "user";
      }
      return token;
    },
    async session({ session, token }) {
      console.log("Session callback:", { token });
      if (token) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        session.user.role = token.role as string;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      console.log("Redirect callback:", { url, baseUrl, isOAuthCallback: url.includes("/api/auth/callback") });
      if (url.includes("/api/auth/callback") || url.includes("/api/auth/signin") || url === baseUrl || url === `${baseUrl}/login`) {
        console.log("Redirecting to /dashboard from:", url);
        return `${baseUrl}/dashboard`;
      }
      if (url.startsWith("/")) {
        console.log("Redirecting to relative:", `${baseUrl}${url}`);
        return `${baseUrl}${url}`;
      }
      if (url.startsWith(baseUrl)) {
        console.log("Redirecting to:", url);
        return url;
      }
      console.log("Fallback redirect to /dashboard from:", url);
      return `${baseUrl}/dashboard`;
    },
  },
  events: {
    async signIn({ user, account, isNewUser }) {
      console.log("Event: signIn:", { user, account, isNewUser });
    },
    async signOut({ session }) {
      console.log("Event: signOut:", { session });
    },
  },
});

export const { GET, POST } = handlers;