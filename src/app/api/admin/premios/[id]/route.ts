import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import { eliminarArchivoStorage } from "@/lib/supabase-storage";
import { generarSlug } from "@/lib/tickets-format";
import {
    normalizarDescuentoCantidad,
    normalizarEscalaPrecios,
} from "@/lib/precios-referidos";
import {
    premioBodySchema,
    serializarPremioAdmin,
    validarYNormalizarCanalSorteo,
} from "@/lib/premios-admin";

export async function GET(
    _request: Request,
    context: { params: { id: string } }
) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarPremios")) {
            return NextResponse.json(
                { error: "No tienes permisos para ver este premio." },
                { status: 403 }
            );
        }

        const premio = await prisma.premio.findUnique({
            where: { id: context.params.id },
            include: {
                imagenes: { orderBy: { orden: "asc" } },
                _count: {
                    select: {
                        tickets: { where: { anulado: false } },
                        inscripciones: true,
                    },
                },
            },
        });

        if (!premio) {
            return NextResponse.json(
                { error: "Premio no encontrado." },
                { status: 404 }
            );
        }

        return NextResponse.json({ premio: serializarPremioAdmin(premio) });
    } catch (error) {
        console.error("Error en GET /api/admin/premios/[id]:", error);
        return NextResponse.json(
            { error: "Error al consultar el premio." },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: Request,
    context: { params: { id: string } }
) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarPremios")) {
            return NextResponse.json(
                { error: "No tienes permisos para editar premios." },
                { status: 403 }
            );
        }

        const { id } = context.params;
        const existente = await prisma.premio.findUnique({
            where: { id },
            include: { imagenes: true },
        });

        if (!existente) {
            return NextResponse.json(
                { error: "Premio no encontrado." },
                { status: 404 }
            );
        }

        const body = await request.json();
        const validacion = premioBodySchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Datos inválidos al actualizar el premio.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;
        const esProximamente = data.estado === "PROXIMAMENTE";
        const slugFinal = generarSlug(data.slug || data.titulo);

        if (!slugFinal) {
            return NextResponse.json(
                { error: "El slug generado no es válido." },
                { status: 400 }
            );
        }

        if (slugFinal !== existente.slug) {
            const duplicado = await prisma.premio.findUnique({
                where: { slug: slugFinal },
                select: { id: true },
            });
            if (duplicado) {
                return NextResponse.json(
                    { error: "Ya existe otro premio con esa misma URL (slug)." },
                    { status: 409 }
                );
            }
        }

        const canalCheck = validarYNormalizarCanalSorteo(
            data.canalSorteoNombre,
            data.canalSorteoUrl
        );
        if (!canalCheck.ok) {
            return NextResponse.json({ error: canalCheck.error }, { status: 400 });
        }

        const fechaInicioDate = data.fechaInicio
            ? new Date(data.fechaInicio)
            : esProximamente
                ? existente.fechaInicio
                : new Date("invalid");

        const fechaSorteoDate = data.fechaSorteo
            ? new Date(data.fechaSorteo)
            : esProximamente
                ? existente.fechaSorteo
                : new Date("invalid");

        const fechaEntregaDate = data.fechaEntrega
            ? new Date(data.fechaEntrega)
            : null;

        if (
            Number.isNaN(fechaInicioDate.getTime()) ||
            Number.isNaN(fechaSorteoDate.getTime())
        ) {
            return NextResponse.json(
                { error: "Fechas de inicio o sorteo inválidas." },
                { status: 400 }
            );
        }

        if (fechaEntregaDate && Number.isNaN(fechaEntregaDate.getTime())) {
            return NextResponse.json(
                { error: "La fecha de entrega no es válida." },
                { status: 400 }
            );
        }

        const serieLimpia = (data.serieTicket || "").trim().toUpperCase();
        const serieFinal =
            serieLimpia || (esProximamente ? existente.serieTicket || "PRX" : "");

        if (!serieFinal) {
            return NextResponse.json(
                { error: "La serie del ticket es obligatoria (ej: E001)." },
                { status: 400 }
            );
        }

        if (!/^[A-Z0-9]+$/.test(serieFinal)) {
            return NextResponse.json(
                {
                    error:
                        "La serie del ticket solo puede contener letras y números sin espacios.",
                },
                { status: 400 }
            );
        }

        if (!esProximamente && data.esDePago && data.precioTicket <= 0) {
            return NextResponse.json(
                {
                    error:
                        "Si el premio es de pago, el precio del ticket debe ser mayor a 0.",
                },
                { status: 400 }
            );
        }

        const escalaNormalizada = normalizarEscalaPrecios(data.escalaPrecios);
        const escalaJson = (
            data.esDePago && data.usaEscalaPrecios ? escalaNormalizada : []
        ) as unknown as Prisma.InputJsonValue;

        const descuentoCantNormalizado = normalizarDescuentoCantidad(
            data.escalaDescuentoCantidad
        );
        const descuentoCantJson = (
            data.esDePago && data.usaDescuentoCantidad ? descuentoCantNormalizado : []
        ) as unknown as Prisma.InputJsonValue;

        const pathsNuevos = new Set<string>(
            data.imagenes
                .map((img) => img.path)
                .filter((p): p is string => typeof p === "string" && p.length > 0)
        );
        const pathsParaEliminar = existente.imagenes
            .map((img) => img.path)
            .filter(
                (p): p is string =>
                    typeof p === "string" && p.length > 0 && !pathsNuevos.has(p)
            );

        const actualizado = await prisma.$transaction(async (tx) => {
            await tx.premioImagen.deleteMany({ where: { premioId: id } });

            return tx.premio.update({
                where: { id },
                data: {
                    slug: slugFinal,
                    titulo: data.titulo,
                    subtitulo: data.subtitulo || null,
                    descripcion: data.descripcion || null,
                    imagenPrincipalUrl: data.imagenPrincipalUrl,
                    imagenPrincipalPath: data.imagenPrincipalPath || null,
                    animacionImagen: data.animacionImagen,
                    estado: data.estado,
                    destacado: data.destacado,
                    orden: data.orden,
                    mostrarContador: data.mostrarContador,
                    mostrarStock: data.mostrarStock,
                    fechaInicio: fechaInicioDate,
                    fechaSorteo: fechaSorteoDate,
                    fechaEntrega: fechaEntregaDate,
                    canalSorteoNombre: canalCheck.nombre,
                    canalSorteoUrl: canalCheck.url,
                    esDePago: data.esDePago,
                    precioTicket: data.esDePago ? data.precioTicket : 0,
                    permitirMultiplesTickets: data.permitirMultiplesTickets,
                    maxTicketsTotal: data.maxTicketsTotal || null,
                    maxTicketsPorPersona: data.maxTicketsPorPersona,
                    usaDescuentoCantidad: data.esDePago
                        ? data.usaDescuentoCantidad
                        : false,
                    escalaDescuentoCantidad: descuentoCantJson,
                    usaReferidos: data.usaReferidos,
                    metaReferidos: data.metaReferidos,
                    incluyePropioEnMeta: data.incluyePropioEnMeta,
                    premioAutomaticoReferido: data.usaReferidos
                        ? data.premioAutomaticoReferido || null
                        : null,
                    sorteoExtraReferidos: data.usaReferidos
                        ? data.sorteoExtraReferidos
                        : false,
                    premioSorteoReferidos:
                        data.usaReferidos && data.sorteoExtraReferidos
                            ? data.premioSorteoReferidos || null
                            : null,
                    usaEscalaPrecios: data.esDePago ? data.usaEscalaPrecios : false,
                    escalaPrecios: escalaJson,
                    precioMinimoTicket:
                        data.esDePago && data.usaEscalaPrecios
                            ? data.precioMinimoTicket
                            : 0,
                    descuentoAplicaATitular: data.descuentoAplicaATitular,
                    permiteInscripcionGrupal: data.permiteInscripcionGrupal,
                    serieTicket: serieFinal,
                    separadorTicket: data.separadorTicket,
                    longitudCorrelativo: data.longitudCorrelativo,
                    terminosEspecificos: data.terminosEspecificos || null,
                    imagenes: {
                        create: data.imagenes.map((img, idx) => ({
                            url: img.url,
                            path: img.path || null,
                            animacion: img.animacion,
                            orden: idx,
                        })),
                    },
                },
                include: {
                    imagenes: { orderBy: { orden: "asc" } },
                    _count: {
                        select: {
                            tickets: { where: { anulado: false } },
                            inscripciones: true,
                        },
                    },
                },
            });
        });

        for (const pathViejo of pathsParaEliminar) {
            await eliminarArchivoStorage(pathViejo);
        }

        revalidatePath("/");
        revalidatePath(`/premios/${existente.slug}`);
        revalidatePath(`/premios/${actualizado.slug}`);
        revalidatePath("/admin");
        revalidatePath("/admin/premios");

        return NextResponse.json({
            mensaje: "Premio actualizado correctamente.",
            premio: serializarPremioAdmin(actualizado),
        });
    } catch (error) {
        console.error("Error en PUT /api/admin/premios/[id]:", error);
        return NextResponse.json(
            { error: "Error al actualizar el premio." },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: Request,
    context: { params: { id: string } }
) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarPremios")) {
            return NextResponse.json(
                { error: "No tienes permisos para eliminar premios." },
                { status: 403 }
            );
        }

        const { id } = context.params;
        const { searchParams } = new URL(request.url);
        const forzar = searchParams.get("forzar") === "true";

        const premio = await prisma.premio.findUnique({
            where: { id },
            include: {
                imagenes: true,
                _count: {
                    select: {
                        tickets: true,
                        inscripciones: true,
                    },
                },
            },
        });

        if (!premio) {
            return NextResponse.json(
                { error: "Premio no encontrado." },
                { status: 404 }
            );
        }

        if (
            !forzar &&
            (premio._count.tickets > 0 || premio._count.inscripciones > 0)
        ) {
            return NextResponse.json(
                {
                    error: `Este premio tiene ${premio._count.inscripciones} inscripciones y ${premio._count.tickets} tickets registrados. Confirma si deseas eliminarlo junto con todo su historial.`,
                    requiereConfirmacionForzada: true,
                    ticketsCount: premio._count.tickets,
                    inscripcionesCount: premio._count.inscripciones,
                },
                { status: 409 }
            );
        }

        await prisma.premio.delete({ where: { id } });

        await eliminarArchivoStorage(premio.imagenPrincipalPath);
        for (const img of premio.imagenes) {
            await eliminarArchivoStorage(img.path);
        }

        revalidatePath("/");
        revalidatePath("/admin");
        revalidatePath("/admin/premios");

        return NextResponse.json({ mensaje: "Premio eliminado correctamente." });
    } catch (error) {
        console.error("Error en DELETE /api/admin/premios/[id]:", error);
        return NextResponse.json(
            { error: "Error al eliminar el premio." },
            { status: 500 }
        );
    }
}