import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";

const editarUsuarioSchema = z.object({
    nombre: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres").max(120),
    email: z.string().trim().email("Correo electrónico no válido"),
    password: z
        .string()
        .trim()
        .optional()
        .refine(
            (val) => !val || val.length >= 6,
            "Si cambias la contraseña, debe tener al menos 6 caracteres"
        ),
    rol: z.enum(["ADMIN", "ASISTENTE"]),
    activo: z.boolean(),
    permValidarPagos: z.boolean(),
    permGestionarPremios: z.boolean(),
    permEditarConfig: z.boolean(),
    permImprimirTickets: z.boolean(),
    permEjecutarSorteo: z.boolean(),
    permGestionarUsuarios: z.boolean(),
    permVerReportes: z.boolean(),
    permGestionarBanners: z.boolean(),
});

export async function PUT(
    request: Request,
    context: { params: { id: string } }
) {
    try {
        const actual = await obtenerUsuarioActual();
        if (!tienePermiso(actual, "permGestionarUsuarios")) {
            return NextResponse.json(
                { error: "No tienes permisos para editar usuarios." },
                { status: 403 }
            );
        }

        const { id } = context.params;
        const usuarioObjetivo = await prisma.usuario.findUnique({ where: { id } });

        if (!usuarioObjetivo) {
            return NextResponse.json(
                { error: "Usuario no encontrado." },
                { status: 404 }
            );
        }

        const body = await request.json();
        const validacion = editarUsuarioSchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Datos inválidos al editar usuario.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;
        const emailNormalizado = data.email.toLowerCase();

        // Evitar desactivarse o quitarse el rol ADMIN a uno mismo
        if (actual?.id === id) {
            if (!data.activo) {
                return NextResponse.json(
                    { error: "No puedes desactivar tu propia cuenta." },
                    { status: 400 }
                );
            }
            if (usuarioObjetivo.rol === "ADMIN" && data.rol !== "ADMIN") {
                return NextResponse.json(
                    { error: "No puedes quitarte el rol de Administrador a ti mismo." },
                    { status: 400 }
                );
            }
        }

        // Evitar dejar el sistema sin administradores activos
        if (
            usuarioObjetivo.rol === "ADMIN" &&
            (data.rol !== "ADMIN" || !data.activo)
        ) {
            const otrosAdmins = await prisma.usuario.count({
                where: {
                    rol: "ADMIN",
                    activo: true,
                    NOT: { id },
                },
            });

            if (otrosAdmins === 0) {
                return NextResponse.json(
                    {
                        error:
                            "Debe existir al menos un Administrador activo en el sistema.",
                    },
                    { status: 400 }
                );
            }
        }

        // Verificar correo duplicado en otro usuario
        if (emailNormalizado !== usuarioObjetivo.email) {
            const duplicado = await prisma.usuario.findUnique({
                where: { email: emailNormalizado },
                select: { id: true },
            });
            if (duplicado) {
                return NextResponse.json(
                    { error: "Ese correo ya pertenece a otro usuario." },
                    { status: 409 }
                );
            }
        }

        const esAdmin = data.rol === "ADMIN";
        const passwordHash = data.password
            ? await bcrypt.hash(data.password, 10)
            : undefined;

        const actualizado = await prisma.usuario.update({
            where: { id },
            data: {
                nombre: data.nombre,
                email: emailNormalizado,
                ...(passwordHash ? { passwordHash } : {}),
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

        return NextResponse.json({
            mensaje: "Usuario actualizado correctamente.",
            usuario: actualizado,
        });
    } catch (error) {
        console.error("Error en PUT /api/admin/usuarios/[id]:", error);
        return NextResponse.json(
            { error: "Error al actualizar el usuario." },
            { status: 500 }
        );
    }
}

export async function DELETE(
    _request: Request,
    context: { params: { id: string } }
) {
    try {
        const actual = await obtenerUsuarioActual();
        if (!tienePermiso(actual, "permGestionarUsuarios")) {
            return NextResponse.json(
                { error: "No tienes permisos para eliminar usuarios." },
                { status: 403 }
            );
        }

        const { id } = context.params;

        if (actual?.id === id) {
            return NextResponse.json(
                { error: "No puedes eliminar tu propia cuenta." },
                { status: 400 }
            );
        }

        const objetivo = await prisma.usuario.findUnique({ where: { id } });
        if (!objetivo) {
            return NextResponse.json(
                { error: "Usuario no encontrado." },
                { status: 404 }
            );
        }

        if (objetivo.rol === "ADMIN") {
            const otrosAdmins = await prisma.usuario.count({
                where: {
                    rol: "ADMIN",
                    activo: true,
                    NOT: { id },
                },
            });
            if (otrosAdmins === 0) {
                return NextResponse.json(
                    { error: "No puedes eliminar al único Administrador activo." },
                    { status: 400 }
                );
            }
        }

        await prisma.usuario.delete({ where: { id } });

        return NextResponse.json({ mensaje: "Usuario eliminado correctamente." });
    } catch (error) {
        console.error("Error en DELETE /api/admin/usuarios/[id]:", error);
        return NextResponse.json(
            { error: "Error al eliminar el usuario." },
            { status: 500 }
        );
    }
}