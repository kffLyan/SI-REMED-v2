import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { z } from "zod";

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsedCredentials = z
          .object({ email: z.string().email(), password: z.string().min(6) })
          .safeParse(credentials);

        if (parsedCredentials.success) {
          const { email, password } = parsedCredentials.data;
          
          console.log("🔍 [AUTH] Mencari user dengan email:", email); // LOG 1
          
          const user = await prisma.user.findUnique({ where: { email } });
          
          console.log("🔍 [AUTH] User ditemukan?", !!user); // LOG 2
          
          if (!user) {
            console.log("❌ [AUTH] User tidak ditemukan di database");
            return null;
          }
          
          const passwordsMatch = await bcrypt.compare(password, user.password);
          console.log("🔍 [AUTH] Password cocok?", passwordsMatch); // LOG 3
          
          if (passwordsMatch) {
            console.log("✅ [AUTH] Login berhasil!");
            return user;
          }
        }
        console.log("❌ [AUTH] Validasi gagal");
        return null;
      },
    }),
  ],
});