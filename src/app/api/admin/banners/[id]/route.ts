import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import { eliminarArchivoStorage } from "@/lib/supabase-storage";
import { bannerBodySchema } from "@/lib/banners-admin";

export async function PUT(
    request: Request,
    context: { params: { id: string } }
) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarBanners")) {
            return NextResponse.json(
                { error: "No tienes permisos para editar banners." },
                { status: 403 }
            );
        }

        const { id } = context.params;
        const existente = await prisma.bannerPromocion.findUnique({ where: { id } });

        if (!existente) {
            return NextResponse.json(
                { error: "Banner no encontrado." },
                { status: 404 }
            );
        }

        const body = await request.json();
        const validacion = bannerBodySchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Datos del banner inválidos.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;
        const premioIdLimpio = data.premioId ? data.premioId : null;

        if (premioIdLimpio) {
            const existePremio = await prisma.premio.findUnique({
                where: { id: premioIdLimpio },
                select: { id: true },
            });
            if (!existePremio) {
                return NextResponse.json(
                    { error: "El premio vinculado no existe." },
                    { status: 400 }
                );
            }
        }

        const actualizado = await prisma.bannerPromocion.update({
            where: { id },
            data: {
                titulo: data.titulo,
                subtitulo: data.subtitulo || null,
                textoBoton: data.textoBoton || "Participar ahora",
                imagenPngUrl: data.imagenPngUrl,
                imagenPngPath: data.imagenPngPath || null,
                animacion: data.animacion,
                orden: data.orden,
                activo: data.activo,
                premioId: premioIdLimpio,
            },
            include: {
                premio: {
                    select: { id: true, titulo: true, slug: true, estado: true },
                },
            },
        });

        revalidatePath("/");
        revalidatePath("/admin/banners");

        return NextResponse.json({
            mensaje: "Banner actualizado correctamente.",
            banner: actualizado,
        });
    } catch (error) {
        console.error("Error en PUT /api/admin/banners/[id]:", error);
        return NextResponse.json(
            { error: "Error al actualizar el banner." },
            { status: 500 }
        );
    }
}

export async function DELETE(
    _request: Request,
    context: { params: { id: string } }
) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarBanners")) {
            return NextResponse.json(
                { error: "No tienes permisos para eliminar banners." },
                { status: 403 }
            );
        }

        const { id } = context.params;
        const banner = await prisma.bannerPromocion.findUnique({ where: { id } });

        if (!banner) {
            return NextResponse.json(
                { error: "Banner no encontrado." },
                { status: 404 }
            );
        }

        await prisma.bannerPromocion.delete({ where: { id } });
        await eliminarArchivoStorage(banner.imagenPngPath);

        revalidatePath("/");
        revalidatePath("/admin/banners");

        return NextResponse.json({ mensaje: "Banner eliminado correctamente." });
    } catch (error) {
        console.error("Error en DELETE /api/admin/banners/[id]:", error);
        return NextResponse.json(
            { error: "Error al eliminar el banner." },
            { status: 500 }
        );
    }
}