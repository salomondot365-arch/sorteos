import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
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

export async function GET() {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarPremios")) {
            return NextResponse.json(
                { error: "No tienes permisos para ver los premios." },
                { status: 403 }
            );
        }

        const premios = await prisma.premio.findMany({
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            include: {
                imagenes: {
                    orderBy: { orden: "asc" },
                },
                _count: {
                    select: {
                        tickets: { where: { anulado: false } },
                        inscripciones: true,
                    },
                },
            },
        });

        return NextResponse.json({
            premios: premios.map(serializarPremioAdmin),
        });
    } catch (error) {
        console.error("Error en GET /api/admin/premios:", error);
        return NextResponse.json(
            { error: "Error al obtener los premios." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permGestionarPremios")) {
            return NextResponse.json(
                { error: "No tienes permisos para crear premios." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validacion = premioBodySchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Revisa los datos del premio.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;
        const esProximamente = data.estado === "PROXIMAMENTE";
        const slugBase = generarSlug(data.slug || data.titulo);

        if (!slugBase) {
            return NextResponse.json(
                { error: "No se pudo generar una URL (slug) válida para el premio." },
                { status: 400 }
            );
        }

        const canalCheck = validarYNormalizarCanalSorteo(
            data.canalSorteoNombre,
            data.canalSorteoUrl
        );
        if (!canalCheck.ok) {
            return NextResponse.json({ error: canalCheck.error }, { status: 400 });
        }

        // Fechas: en PROXIMAMENTE son opcionales (se usa fecha temporal futura interna)
        const ahora = new Date();
        const fechaSorteoTemporal = new Date(
            ahora.getTime() + 180 * 24 * 60 * 60 * 1000
        );

        const fechaInicioDate = data.fechaInicio
            ? new Date(data.fechaInicio)
            : esProximamente
                ? ahora
                : new Date("invalid");

        const fechaSorteoDate = data.fechaSorteo
            ? new Date(data.fechaSorteo)
            : esProximamente
                ? fechaSorteoTemporal
                : new Date("invalid");

        const fechaEntregaDate = data.fechaEntrega
            ? new Date(data.fechaEntrega)
            : null;

        if (
            Number.isNaN(fechaInicioDate.getTime()) ||
            Number.isNaN(fechaSorteoDate.getTime())
        ) {
            return NextResponse.json(
                { error: "Las fechas de inicio y sorteo son obligatorias." },
                { status: 400 }
            );
        }

        if (fechaEntregaDate && Number.isNaN(fechaEntregaDate.getTime())) {
            return NextResponse.json(
                { error: "La fecha de entrega no es válida." },
                { status: 400 }
            );
        }

        // Serie de ticket: opcional en PROXIMAMENTE, obligatoria en otros estados
        const serieLimpia = (data.serieTicket || "").trim().toUpperCase();
        const serieFinal = serieLimpia || (esProximamente ? "PRX" : "");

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

        let slugFinal = slugBase;
        const existeSlug = await prisma.premio.findUnique({
            where: { slug: slugFinal },
            select: { id: true },
        });
        if (existeSlug) {
            slugFinal = `${slugBase}-${Date.now().toString().slice(-4)}`;
        }

        const nuevo = await prisma.premio.create({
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
                usaDescuentoCantidad: data.esDePago ? data.usaDescuentoCantidad : false,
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
                    data.esDePago && data.usaEscalaPrecios ? data.precioMinimoTicket : 0,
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

        revalidatePath("/");
        revalidatePath("/admin");
        revalidatePath("/admin/premios");

        return NextResponse.json(
            {
                mensaje: esProximamente
                    ? "Premio publicado en modo PRÓXIMAMENTE."
                    : "Premio creado correctamente.",
                premio: serializarPremioAdmin(nuevo),
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error en POST /api/admin/premios:", error);
        return NextResponse.json(
            { error: "Error al crear el premio." },
            { status: 500 }
        );
    }
}