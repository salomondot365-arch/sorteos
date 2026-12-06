import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { RolSistema } from "@/types/next-auth";

export const authOptions: NextAuthOptions = {
    session: {
        strategy: "jwt",
        maxAge: 60 * 60 * 12, // 12 horas
    },
    pages: {
        signIn: "/admin/login",
        error: "/admin/login",
    },
    providers: [
        CredentialsProvider({
            name: "Credenciales",
            credentials: {
                email: { label: "Correo electrónico", type: "email" },
                password: { label: "Contraseña", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    throw new Error("Ingresa tu correo y contraseña.");
                }

                const emailNormalizado = credentials.email.trim().toLowerCase();

                const usuario = await prisma.usuario.findUnique({
                    where: { email: emailNormalizado },
                });

                if (!usuario) {
                    throw new Error("Correo o contraseña incorrectos.");
                }

                if (!usuario.activo) {
                    throw new Error("Tu cuenta está desactivada. Contacta al administrador.");
                }

                const passwordValido = await bcrypt.compare(
                    credentials.password,
                    usuario.passwordHash
                );

                if (!passwordValido) {
                    throw new Error("Correo o contraseña incorrectos.");
                }

                const esAdmin = usuario.rol === "ADMIN";

                return {
                    id: usuario.id,
                    nombre: usuario.nombre,
                    email: usuario.email,
                    rol: usuario.rol as RolSistema,
                    permValidarPagos: esAdmin ? true : usuario.permValidarPagos,
                    permGestionarPremios: esAdmin ? true : usuario.permGestionarPremios,
                    permEditarConfig: esAdmin ? true : usuario.permEditarConfig,
                    permImprimirTickets: esAdmin ? true : usuario.permImprimirTickets,
                    permEjecutarSorteo: esAdmin ? true : usuario.permEjecutarSorteo,
                    permGestionarUsuarios: esAdmin ? true : usuario.permGestionarUsuarios,
                    permVerReportes: esAdmin ? true : usuario.permVerReportes,
                    permGestionarBanners: esAdmin ? true : usuario.permGestionarBanners,
                };
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
                token.nombre = user.nombre;
                token.email = user.email;
                token.rol = user.rol;
                token.permValidarPagos = user.permValidarPagos;
                token.permGestionarPremios = user.permGestionarPremios;
                token.permEditarConfig = user.permEditarConfig;
                token.permImprimirTickets = user.permImprimirTickets;
                token.permEjecutarSorteo = user.permEjecutarSorteo;
                token.permGestionarUsuarios = user.permGestionarUsuarios;
                token.permVerReportes = user.permVerReportes;
                token.permGestionarBanners = user.permGestionarBanners;
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id;
                session.user.nombre = token.nombre;
                session.user.email = token.email;
                session.user.rol = token.rol;
                session.user.permValidarPagos = token.permValidarPagos;
                session.user.permGestionarPremios = token.permGestionarPremios;
                session.user.permEditarConfig = token.permEditarConfig;
                session.user.permImprimirTickets = token.permImprimirTickets;
                session.user.permEjecutarSorteo = token.permEjecutarSorteo;
                session.user.permGestionarUsuarios = token.permGestionarUsuarios;
                session.user.permVerReportes = token.permVerReportes;
                session.user.permGestionarBanners = token.permGestionarBanners;
            }
            return session;
        },
    },
    secret: process.env.NEXTAUTH_SECRET,
};