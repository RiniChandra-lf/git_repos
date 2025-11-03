import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import AzureADProvider from "next-auth/providers/azure-ad";
import { z } from "zod";
import axios from "axios";

const { handlers, auth, signIn, signOut } = NextAuth({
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

          try {
            // Call Vue 2 portal's login API
            const vueResponse = await axios.post(
              "https://dhi-api.staging.90d.io/api/v1/login",
              { user: { email: 'vamsi@automatad.com', password: 'admin123' } },
              { headers: { "Content-Type": "application/json" } }
            );

            const vueUserData = vueResponse.data.data;
            console.log("Vue portal login API response:", vueResponse.data);

            // Call React portal's login API
            const reactResponse = await axios.post(
              "https://dev-geograph-api.localfactor.ai/auth/login",
              { email: 'narendra@localfactor.ai', password: 'Narendra@4488' },
              { headers: { "Content-Type": "application/json" } }
            );

            const reactUserData = reactResponse.data.data;
            console.log("React portal login API response:", reactResponse.data);

            if (vueUserData && vueUserData.email && vueUserData.token && reactUserData && reactUserData.token) {
              return {
                id: vueUserData.uid || reactUserData.email,
                email: credentials.email,
                name: credentials.email.split("@")[0],
                role: vueUserData.roles?.[0] || "user",
                userData: {
                  vue: {
                    abilities: vueUserData.abilities || [],
                    email: vueUserData.email,
                    roles: vueUserData.roles || ["user"],
                    token: vueUserData.token,
                    uid: vueUserData.uid,
                  },
                  react: {
                    email: credentials.email,
                    token: reactUserData.token,
                    refreshToken: reactUserData.refreshToken,
                    refreshExpiry: reactUserData.refreshExpiry,
                  },
                },
              };
            }
            console.error("Invalid data from APIs:", { vueUserData, reactUserData });
            return null;
          } catch (error) {
            console.error("Login API error:", error.response?.data || error.message);
            return null;
          }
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
      authorization: {
        params: {
          scope: "openid email profile User.Read",
          prompt: "consent",
          response_type: "code",
          response_mode: "query",
        },
      },
      checks: ["pkce"],
      async profile(profile, tokens) {
        try {
          // Call Vue 2 portal's login API (fallback)
          const vueResponse = await axios.post(
            "https://dhi-api.staging.90d.io/api/v1/login",
            { user: { email: 'vamsi@automatad.com', password: "admin123" } },
            { headers: { "Content-Type": "application/json" } }
          ).catch((error) => {
            console.warn("Vue portal Microsoft SSO failed:", error.response?.data);
            return { data: {} }; // Fallback empty response
          });

          const vueUserData = vueResponse.data.data || {};

          // Call React portal's login API (try dedicated endpoint)
          const reactEndpoint = "https://dev-geograph-api.localfactor.ai/auth/microsoft";
          const reactResponse = await axios.post(
            reactEndpoint,
            { email: 'narendra@localfactor.ai', password: 'Narendra@4488'},
            { headers: { "Content-Type": "application/json" } }
          ).catch(async (error) => {
            console.warn("React portal Microsoft SSO endpoint failed, falling back to /auth/login:", error.response?.data);
            return axios.post(
              "https://dev-geograph-api.localfactor.ai/auth/login",
              { email: 'narendra@localfactor.ai', password: 'Narendra@4488' },
              { headers: { "Content-Type": "application/json" } }
            );
          });

          const reactUserData = reactResponse.data.data;
          console.log("React portal Microsoft SSO login API response:", reactResponse.data);

          if ((vueUserData.email && vueUserData.token) || (reactUserData && reactUserData.token)) {
            return {
              id: vueUserData.uid || profile.email,
              email: profile.email,
              name: profile.name || profile.email.split("@")[0],
              role: vueUserData.roles?.[0] || "user",
              userData: {
                vue: vueUserData.email
                  ? {
                      abilities: vueUserData.abilities || [],
                      email: vueUserData.email,
                      roles: vueUserData.roles || ["user"],
                      token: vueUserData.token,
                      uid: vueUserData.uid,
                    }
                  : {},
                react: {
                  email: profile.email,
                  token: reactUserData.token,
                  refreshToken: reactUserData.refreshToken,
                  refreshExpiry: reactUserData.refreshExpiry,
                },
              },
            };
          }
          console.error("Invalid data from Microsoft SSO login:", { vueUserData, reactUserData });
          return null;
        } catch (error) {
          console.error("Microsoft SSO login API error:", error.response?.data || error.message);
          return null;
        }
      },
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      console.log("JWT callback:", { user });
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.role = user.role;
        token.userData = user.userData; // Store dummy user object
      }
      return token;
    },
    async session({ session, token }) {
      console.log("Session callback:", { token });
      if (token) {
        session.user.id = token.id;
        session.user.email = token.email;
        session.user.name = token.name;
        session.user.role = token.role;
        session.userData = token.userData; // Pass to session
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      console.log("Redirect callback:", { url, baseUrl });
      if (url.includes("/api/auth/callback") || url.includes("/api/auth/signin") || url === baseUrl || url === `${baseUrl}/login`) {
        return `${baseUrl}/dashboard`;
      }
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      if (url.startsWith(baseUrl)) return url;
      return `${baseUrl}/dashboard`;
    },
  },
});

export const { GET, POST } = handlers;