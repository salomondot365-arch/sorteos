import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";

const accionParticipanteSchema = z.discriminatedUnion("accion", [
    z.object({
        accion: z.literal("TOGGLE_BLOQUEO"),
        participanteId: z.string().min(1),
        bloqueado: z.boolean(),
        notas: z.string().trim().max(300).nullable().optional(),
    }),
    z.object({
        accion: z.literal("ENTREGAR_PREMIO_REFERIDO"),
        progresoId: z.string().min(1),
        entregado: z.boolean(),
        notas: z.string().trim().max(300).nullable().optional(),
    }),
]);

export async function GET(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permVerReportes")) {
            return NextResponse.json(
                { error: "No tienes permisos para consultar participantes." },
                { status: 403 }
            );
        }

        const { searchParams } = new URL(request.url);
        const q = (searchParams.get("q") || "").trim();

        const [participantes, progresos] = await Promise.all([
            prisma.participante.findMany({
                where: q
                    ? {
                        OR: [
                            { dni: { contains: q, mode: "insensitive" } },
                            { nombres: { contains: q, mode: "insensitive" } },
                            { apellidos: { contains: q, mode: "insensitive" } },
                            { whatsapp: { contains: q, mode: "insensitive" } },
                            { codigoPersonal: { contains: q, mode: "insensitive" } },
                        ],
                    }
                    : undefined,
                take: 250,
                orderBy: { createdAt: "desc" },
                include: {
                    _count: {
                        select: {
                            tickets: { where: { anulado: false } },
                            inscripciones: true,
                            inscripcionesReferidas: { where: { estado: "APROBADO" } },
                        },
                    },
                },
            }),
            prisma.progresoReferido.findMany({
                where: {
                    premio: { usaReferidos: true },
                },
                orderBy: [
                    { metaAlcanzada: "desc" },
                    { cantidadReferidos: "desc" },
                    { updatedAt: "desc" },
                ],
                take: 250,
                include: {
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
                    premio: {
                        select: {
                            id: true,
                            titulo: true,
                            metaReferidos: true,
                            incluyePropioEnMeta: true,
                            premioAutomaticoReferido: true,
                        },
                    },
                },
            }),
        ]);

        return NextResponse.json({
            participantes: participantes.map((p) => ({
                id: p.id,
                dni: p.dni,
                nombres: p.nombres,
                apellidos: p.apellidos,
                whatsapp: p.whatsapp,
                codigoPersonal: p.codigoPersonal,
                bloqueado: p.bloqueado,
                notas: p.notas,
                ticketsCount: p._count.tickets,
                inscripcionesCount: p._count.inscripciones,
                referidosAprobadosCount: p._count.inscripcionesReferidas,
                createdAt: p.createdAt.toISOString(),
            })),
            progresos: progresos.map((pr) => ({
                id: pr.id,
                cantidadReferidos: pr.cantidadReferidos,
                metasCompletadas: pr.metasCompletadas,
                metaAlcanzada: pr.metaAlcanzada,
                fechaMetaAlcanzada: pr.fechaMetaAlcanzada
                    ? pr.fechaMetaAlcanzada.toISOString()
                    : null,
                premioEntregado: pr.premioEntregado,
                premiosEntregados: pr.premiosEntregados,
                fechaPremioEntregado: pr.fechaPremioEntregado
                    ? pr.fechaPremioEntregado.toISOString()
                    : null,
                notas: pr.notas,
                participante: pr.participante,
                premio: pr.premio,
            })),
        });
    } catch (error) {
        console.error("Error en GET /api/admin/participantes:", error);
        return NextResponse.json(
            { error: "Error al cargar participantes." },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permVerReportes")) {
            return NextResponse.json(
                { error: "No tienes permisos para actualizar participantes." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validacion = accionParticipanteSchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Solicitud inválida.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;

        if (data.accion === "TOGGLE_BLOQUEO") {
            await prisma.participante.update({
                where: { id: data.participanteId },
                data: {
                    bloqueado: data.bloqueado,
                    ...(data.notas !== undefined ? { notas: data.notas || null } : {}),
                },
            });

            revalidatePath("/admin/participantes");
            return NextResponse.json({
                mensaje: data.bloqueado
                    ? "Participante bloqueado correctamente."
                    : "Participante desbloqueado correctamente.",
            });
        }

        const progreso = await prisma.progresoReferido.findUnique({
            where: { id: data.progresoId },
        });

        if (!progreso) {
            return NextResponse.json(
                { error: "Registro de referido no encontrado." },
                { status: 404 }
            );
        }

        await prisma.progresoReferido.update({
            where: { id: data.progresoId },
            data: {
                premioEntregado: data.entregado,
                premiosEntregados: data.entregado
                    ? Math.max(progreso.metasCompletadas, 1)
                    : 0,
                fechaPremioEntregado: data.entregado ? new Date() : null,
                ...(data.notas !== undefined ? { notas: data.notas || null } : {}),
            },
        });

        revalidatePath("/admin/participantes");
        return NextResponse.json({
            mensaje: data.entregado
                ? "Premio por referidos marcado como ENTREGADO."
                : "Entrega revertida a pendiente.",
        });
    } catch (error) {
        console.error("Error en PATCH /api/admin/participantes:", error);
        return NextResponse.json(
            { error: "No se pudo completar la operación." },
            { status: 500 }
        );
    }
}