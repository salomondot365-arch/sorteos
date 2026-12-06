import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import { bannerBodySchema } from "@/lib/banners-admin";

export async function GET() {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarBanners")) {
            return NextResponse.json(
                { error: "No tienes permisos para ver los banners." },
                { status: 403 }
            );
        }

        const banners = await prisma.bannerPromocion.findMany({
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            include: {
                premio: {
                    select: { id: true, titulo: true, slug: true, estado: true },
                },
            },
        });

        return NextResponse.json({ banners });
    } catch (error) {
        console.error("Error en GET /api/admin/banners:", error);
        return NextResponse.json(
            { error: "Error al obtener los banners." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarBanners")) {
            return NextResponse.json(
                { error: "No tienes permisos para crear banners." },
                { status: 403 }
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

        const nuevo = await prisma.bannerPromocion.create({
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

        return NextResponse.json(
            {
                mensaje: "Banner promocional creado correctamente.",
                banner: nuevo,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error en POST /api/admin/banners:", error);
        return NextResponse.json(
            { error: "Error al crear el banner." },
            { status: 500 }
        );
    }
}