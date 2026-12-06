import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";

const ejecutarSorteoSchema = z.object({
    premioId: z.string().min(1, "Selecciona un premio"),
    tipo: z.enum(["GENERAL", "REFERIDOS"]).default("GENERAL"),
    titulo: z.string().trim().min(2, "Ingresa un título para el sorteo").max(160),
    puesto: z.number().int().min(1).max(100).default(1),
    descripcionPremio: z.string().trim().max(200).optional().default(""),
    excluirGanadoresPrevios: z.boolean().default(true),
    marcarPremioComoSorteado: z.boolean().default(false),
});

const patchGanadorSchema = z.object({
    ganadorId: z.string().min(1),
    entregado: z.boolean(),
});

export async function GET(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permEjecutarSorteo")) {
            return NextResponse.json(
                { error: "No tienes permisos para acceder al módulo de sorteo." },
                { status: 403 }
            );
        }

        const { searchParams } = new URL(request.url);
        const premioId = searchParams.get("premioId") || "";
        const tipo = searchParams.get("tipo") === "REFERIDOS" ? "REFERIDOS" : "GENERAL";

        if (!premioId) {
            return NextResponse.json({ muestra: [], totalElegibles: 0 });
        }

        if (tipo === "GENERAL") {
            const tickets = await prisma.ticket.findMany({
                where: {
                    premioId,
                    anulado: false,
                    participante: { bloqueado: false },
                },
                select: {
                    codigo: true,
                    participante: {
                        select: { nombres: true, apellidos: true },
                    },
                },
                take: 120,
            });

            const totalElegibles = await prisma.ticket.count({
                where: {
                    premioId,
                    anulado: false,
                    participante: { bloqueado: false },
                },
            });

            return NextResponse.json({
                totalElegibles,
                muestra: tickets.map((t) => ({
                    etiqueta: t.codigo,
                    nombre: `${t.participante.nombres} ${t.participante.apellidos}`.trim(),
                })),
            });
        }

        const referidores = await prisma.progresoReferido.findMany({
            where: {
                premioId,
                metaAlcanzada: true,
                participante: { bloqueado: false },
            },
            select: {
                participante: {
                    select: {
                        codigoPersonal: true,
                        nombres: true,
                        apellidos: true,
                    },
                },
            },
        });

        return NextResponse.json({
            totalElegibles: referidores.length,
            muestra: referidores.map((r) => ({
                etiqueta: r.participante.codigoPersonal,
                nombre: `${r.participante.nombres} ${r.participante.apellidos}`.trim(),
            })),
        });
    } catch (error) {
        console.error("Error en GET /api/admin/sorteo:", error);
        return NextResponse.json(
            { error: "Error al consultar participantes elegibles." },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permEjecutarSorteo")) {
            return NextResponse.json(
                { error: "No tienes permisos para ejecutar sorteos." },
                { status: 403 }
            );
        }

        const config = await prisma.configuracionEmpresa.findUnique({
            where: { id: 1 },
            select: { moduloSorteoActivo: true },
        });

        if (config && !config.moduloSorteoActivo) {
            return NextResponse.json(
                {
                    error:
                        "El módulo de sorteo está desactivado en Configuración del Sistema.",
                },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validacion = ejecutarSorteoSchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Parámetros de sorteo inválidos.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;

        const premio = await prisma.premio.findUnique({
            where: { id: data.premioId },
            select: {
                id: true,
                slug: true,
                titulo: true,
                premioSorteoReferidos: true,
            },
        });

        if (!premio) {
            return NextResponse.json(
                { error: "Premio no encontrado." },
                { status: 404 }
            );
        }

        // Obtener ganadores previos de este premio si se pidió excluirlos
        const ganadoresPreviosIds = data.excluirGanadoresPrevios
            ? (
                await prisma.ganadorSorteo.findMany({
                    where: {
                        sorteo: {
                            premioId: premio.id,
                            tipo: data.tipo,
                        },
                    },
                    select: { participanteId: true },
                })
            ).map((g) => g.participanteId)
            : [];

        let ganadorParticipanteId = "";
        let ganadorTicketId: string | null = null;
        let totalParticipantes = 0;

        if (data.tipo === "GENERAL") {
            const ticketsElegibles = await prisma.ticket.findMany({
                where: {
                    premioId: premio.id,
                    anulado: false,
                    participante: { bloqueado: false },
                    ...(ganadoresPreviosIds.length > 0
                        ? { participanteId: { notIn: ganadoresPreviosIds } }
                        : {}),
                },
                select: {
                    id: true,
                    participanteId: true,
                },
            });

            if (ticketsElegibles.length === 0) {
                return NextResponse.json(
                    {
                        error:
                            "No existen tickets vigentes elegibles para sortear en este premio.",
                    },
                    { status: 400 }
                );
            }

            totalParticipantes = ticketsElegibles.length;
            const indiceGanador = crypto.randomInt(0, ticketsElegibles.length);
            const elegido = ticketsElegibles[indiceGanador];
            ganadorParticipanteId = elegido.participanteId;
            ganadorTicketId = elegido.id;
        } else {
            const referidoresElegibles = await prisma.progresoReferido.findMany({
                where: {
                    premioId: premio.id,
                    metaAlcanzada: true,
                    participante: { bloqueado: false },
                    ...(ganadoresPreviosIds.length > 0
                        ? { participanteId: { notIn: ganadoresPreviosIds } }
                        : {}),
                },
                select: {
                    participanteId: true,
                },
            });

            if (referidoresElegibles.length === 0) {
                return NextResponse.json(
                    {
                        error:
                            "No hay participantes elegibles con la meta de referidos cumplida en este premio.",
                    },
                    { status: 400 }
                );
            }

            totalParticipantes = referidoresElegibles.length;
            const indiceGanador = crypto.randomInt(0, referidoresElegibles.length);
            ganadorParticipanteId = referidoresElegibles[indiceGanador].participanteId;
        }

        const sorteoCreado = await prisma.$transaction(async (tx) => {
            const sorteo = await tx.sorteoRealizado.create({
                data: {
                    premioId: premio.id,
                    tipo: data.tipo,
                    titulo: data.titulo,
                    totalParticipantes,
                    ejecutadoPorId: usuario!.id,
                    ganadores: {
                        create: {
                            puesto: data.puesto,
                            ticketId: ganadorTicketId,
                            participanteId: ganadorParticipanteId,
                            descripcionPremio:
                                data.descripcionPremio ||
                                (data.tipo === "REFERIDOS"
                                    ? premio.premioSorteoReferidos || premio.titulo
                                    : premio.titulo),
                        },
                    },
                },
                include: {
                    premio: { select: { id: true, titulo: true } },
                    ejecutadoPor: { select: { nombre: true } },
                    ganadores: {
                        include: {
                            ticket: { select: { id: true, codigo: true } },
                            participante: {
                                select: {
                                    id: true,
                                    dni: true,
                                    nombres: true,
                                    apellidos: true,
                                    whatsapp: true,
                                    codigoPersonal: true,
                                },
                            },
                        },
                    },
                },
            });

            if (data.marcarPremioComoSorteado) {
                await tx.premio.update({
                    where: { id: premio.id },
                    data: { estado: "SORTEADO" },
                });
            }

            return sorteo;
        });

        revalidatePath("/");
        revalidatePath(`/premios/${premio.slug}`);
        revalidatePath("/admin/sorteo");
        revalidatePath("/admin/premios");

        const ganador = sorteoCreado.ganadores[0];

        return NextResponse.json(
            {
                mensaje: "¡Ganador seleccionado y registrado oficialmente!",
                sorteo: {
                    id: sorteoCreado.id,
                    titulo: sorteoCreado.titulo,
                    tipo: sorteoCreado.tipo,
                    totalParticipantes: sorteoCreado.totalParticipantes,
                    fechaEjecucion: sorteoCreado.fechaEjecucion.toISOString(),
                    premioTitulo: sorteoCreado.premio.titulo,
                    ejecutadoPor: sorteoCreado.ejecutadoPor?.nombre || "Sistema",
                    ganador: {
                        id: ganador.id,
                        puesto: ganador.puesto,
                        descripcionPremio: ganador.descripcionPremio,
                        entregado: ganador.entregado,
                        ticketCodigo: ganador.ticket?.codigo || null,
                        participante: ganador.participante,
                    },
                },
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error en POST /api/admin/sorteo:", error);
        return NextResponse.json(
            { error: "No se pudo ejecutar el sorteo." },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permEjecutarSorteo")) {
            return NextResponse.json(
                { error: "No tienes permisos para actualizar ganadores." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validacion = patchGanadorSchema.safeParse(body);
        if (!validacion.success) {
            return NextResponse.json(
                { error: "Datos inválidos." },
                { status: 400 }
            );
        }

        await prisma.ganadorSorteo.update({
            where: { id: validacion.data.ganadorId },
            data: {
                entregado: validacion.data.entregado,
                fechaEntrega: validacion.data.entregado ? new Date() : null,
            },
        });

        revalidatePath("/admin/sorteo");
        return NextResponse.json({
            mensaje: validacion.data.entregado
                ? "Premio marcado como entregado al ganador."
                : "Estado de entrega revertido.",
        });
    } catch (error) {
        console.error("Error en PATCH /api/admin/sorteo:", error);
        return NextResponse.json(
            { error: "Error al actualizar entrega del ganador." },
            { status: 500 }
        );
    }
}