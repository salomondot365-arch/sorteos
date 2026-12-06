import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";

const crearUsuarioSchema = z.object({
    nombre: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(120),
    email: z.string().trim().email("Correo electrónico no válido"),
    password: z
        .string()
        .min(6, "La contraseña debe tener al menos 6 caracteres")
        .max(72),
    rol: z.enum(["ADMIN", "ASISTENTE"]),
    activo: z.boolean().default(true),
    permValidarPagos: z.boolean().default(true),
    permGestionarPremios: z.boolean().default(false),
    permEditarConfig: z.boolean().default(false),
    permImprimirTickets: z.boolean().default(true),
    permEjecutarSorteo: z.boolean().default(false),
    permGestionarUsuarios: z.boolean().default(false),
    permVerReportes: z.boolean().default(true),
    permGestionarBanners: z.boolean().default(false),
});

export async function GET() {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarUsuarios")) {
            return NextResponse.json(
                { error: "No tienes permisos para listar usuarios." },
                { status: 403 }
            );
        }

        const usuarios = await prisma.usuario.findMany({
            orderBy: [{ rol: "asc" }, { createdAt: "desc" }],
            select: {
                id: true,
                nombre: true,
                email: true,
                rol: true,
                activo: true,
                permValidarPagos: true,
                permGestionarPremios: true,
                permEditarConfig: true,
                permImprimirTickets: true,
                permEjecutarSorteo: true,
                permGestionarUsuarios: true,
                permVerReportes: true,
                permGestionarBanners: true,
                createdAt: true,
            },
        });

        return NextResponse.json({ usuarios });
    } catch (error) {
        console.error("Error en GET /api/admin/usuarios:", error);
        return NextResponse.json(
            { error: "Error al consultar usuarios." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const actual = await obtenerUsuarioActual();
        if (!tienePermiso(actual, "permGestionarUsuarios")) {
            return NextResponse.json(
                { error: "No tienes permisos para crear usuarios." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validacion = crearUsuarioSchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Revisa los datos del usuario.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;
        const emailNormalizado = data.email.toLowerCase();

        const existente = await prisma.usuario.findUnique({
            where: { email: emailNormalizado },
            select: { id: true },
        });

        if (existente) {
            return NextResponse.json(
                { error: "Ya existe un usuario registrado con ese correo." },
                { status: 409 }
            );
        }

        const passwordHash = await bcrypt.hash(data.password, 10);
        const esAdmin = data.rol === "ADMIN";

        const nuevoUsuario = await prisma.usuario.create({
            data: {
                nombre: data.nombre,
                email: emailNormalizado,
                passwordHash,
                rol: data.rol,
                activo: data.activo,
                permValidarPagos: esAdmin ? true : data.permValidarPagos,
                permGestionarPremios: esAdmin ? true : data.permGestionarPremios,
                permEditarConfig: esAdmin ? true : data.permEditarConfig,
                permImprimirTickets: esAdmin ? true : data.permImprimirTickets,
                permEjecutarSorteo: esAdmin ? true : data.permEjecutarSorteo,
                permGestionarUsuarios: esAdmin ? true : data.permGestionarUsuarios,
                permVerReportes: esAdmin ? true : data.permVerReportes,
                permGestionarBanners: esAdmin ? true : data.permGestionarBanners,
            },
            select: {
                id: true,
                nombre: true,
                email: true,
                rol: true,
                activo: true,
                permValidarPagos: true,
                permGestionarPremios: true,
                permEditarConfig: true,
                permImprimirTickets: true,
                permEjecutarSorteo: true,
                permGestionarUsuarios: true,
                permVerReportes: true,
                permGestionarBanners: true,
                createdAt: true,
            },
        });

        return NextResponse.json(
            {
                mensaje: "Usuario creado correctamente.",
                usuario: nuevoUsuario,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error en POST /api/admin/usuarios:", error);
        return NextResponse.json(
            { error: "Error al crear el usuario." },
            { status: 500 }
        );
    }
}