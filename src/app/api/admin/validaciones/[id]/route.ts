import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import {
    emitirTicketsParaInscripcion,
    sincronizarProgresoReferido,
} from "@/lib/inscripciones-service";
import { serializarCabeceraValidacionPorId } from "@/lib/validaciones-admin";

const accionValidacionSchema = z.discriminatedUnion("accion", [
    z.object({
        accion: z.literal("APROBAR"),
        numeroOperacion: z.string().trim().max(80).nullable().optional(),
        observacionAdmin: z.string().trim().max(400).nullable().optional(),
    }),
    z.object({
        accion: z.literal("NO_VALIDO"),
        motivoRechazo: z
            .string()
            .trim()
            .max(300)
            .optional()
            .default("Comprobante no válido o ilegible"),
        observacionAdmin: z.string().trim().max(400).nullable().optional(),
    }),
    z.object({
        accion: z.literal("MARCAR_WHATSAPP"),
        enviado: z.boolean().default(true),
        miembroInscripcionId: z.string().min(1).optional(),
    }),
    z.object({
        accion: z.literal("ACTUALIZAR_NOTA"),
        numeroOperacion: z.string().trim().max(80).nullable().optional(),
        observacionAdmin: z.string().trim().max(400).nullable().optional(),
    }),
]);

export async function PATCH(
    request: Request,
    context: { params: { id: string } }
) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permValidarPagos")) {
            return NextResponse.json(
                { error: "No tienes permisos para validar operaciones." },
                { status: 403 }
            );
        }

        const { id } = context.params;
        const body = await request.json();
        const validacion = accionValidacionSchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Solicitud de validación inválida.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;
        const cabecera = await prisma.inscripcion.findUnique({
            where: { id },
            include: {
                premio: {
                    select: {
                        id: true,
                        slug: true,
                        maxTicketsTotal: true,
                        usaReferidos: true,
                    },
                },
            },
        });

        if (!cabecera) {
            return NextResponse.json(
                { error: "Inscripción no encontrada." },
                { status: 404 }
            );
        }

        const miembrosLoteDb = cabecera.lotePagoId
            ? await prisma.inscripcion.findMany({
                where: { lotePagoId: cabecera.lotePagoId },
                orderBy: [{ esCabeceraLote: "desc" }, { createdAt: "asc" }],
            })
            : [cabecera];

        if (data.accion === "APROBAR") {
            if (cabecera.estado === "APROBADO") {
                return NextResponse.json(
                    { error: "Esta operación ya fue aprobada anteriormente." },
                    { status: 400 }
                );
            }

            if (cabecera.estado === "NO_VALIDO") {
                return NextResponse.json(
                    {
                        error:
                            "Esta operación ya fue marcada como NO VÁLIDA. El cliente debe registrar un nuevo envío.",
                    },
                    { status: 400 }
                );
            }

            const pendientesLote = miembrosLoteDb.filter(
                (m) => m.estado === "PENDIENTE"
            );

            const totalTicketsPorEmitir = pendientesLote.reduce(
                (acc, m) => acc + m.cantidadTickets,
                0
            );

            const resultadoAprobacion = await prisma.$transaction(async (tx) => {
                if (cabecera.premio.maxTicketsTotal !== null) {
                    const emitidosActuales = await tx.ticket.count({
                        where: {
                            premioId: cabecera.premioId,
                            anulado: false,
                        },
                    });

                    if (
                        emitidosActuales + totalTicketsPorEmitir >
                        cabecera.premio.maxTicketsTotal
                    ) {
                        throw new Error(
                            `No hay stock suficiente para emitir los ${totalTicketsPorEmitir} tickets de este pago.`
                        );
                    }
                }

                const ahora = new Date();
                const numOpFinal =
                    data.numeroOperacion !== undefined
                        ? data.numeroOperacion || null
                        : cabecera.numeroOperacion;
                const obsFinal =
                    data.observacionAdmin !== undefined
                        ? data.observacionAdmin || null
                        : cabecera.observacionAdmin;

                const referidoresASincronizar = new Set<string>();

                for (const miembro of pendientesLote) {
                    await tx.inscripcion.update({
                        where: { id: miembro.id },
                        data: {
                            estado: "APROBADO",
                            validadoPorId: usuario!.id,
                            validadoAt: ahora,
                            numeroOperacion: numOpFinal,
                            observacionAdmin: obsFinal,
                        },
                    });

                    await emitirTicketsParaInscripcion(tx, {
                        premioId: cabecera.premioId,
                        participanteId: miembro.participanteId,
                        inscripcionId: miembro.id,
                        cantidad: miembro.cantidadTickets,
                    });

                    if (miembro.referidorId) {
                        referidoresASincronizar.add(miembro.referidorId);
                    }
                }

                let referidorAlcanzoMeta = false;
                if (cabecera.premio.usaReferidos) {
                    for (const refId of Array.from(referidoresASincronizar)) {
                        const progreso = await sincronizarProgresoReferido(
                            tx,
                            cabecera.premioId,
                            refId
                        );
                        if (progreso?.metaAlcanzada) {
                            referidorAlcanzoMeta = true;
                        }
                    }
                }

                return { referidorAlcanzoMeta };
            });

            revalidatePath("/");
            revalidatePath(`/premios/${cabecera.premio.slug}`);
            revalidatePath("/admin");
            revalidatePath("/admin/validaciones");
            revalidatePath("/admin/tickets");
            revalidatePath("/admin/participantes");

            const actualizada = await serializarCabeceraValidacionPorId(id);

            return NextResponse.json({
                mensaje:
                    pendientesLote.length > 1
                        ? `¡Pago grupal validado! Se emitieron ${totalTicketsPorEmitir} tickets para ${pendientesLote.length} participantes. Ya puedes copiar y enviar por WhatsApp a cada uno.`
                        : "Operación validada y ticket(s) generados. Ahora puedes copiar la imagen y enviarla por WhatsApp.",
                referidorAlcanzoMeta: resultadoAprobacion.referidorAlcanzoMeta,
                inscripcion: actualizada,
            });
        }

        if (data.accion === "NO_VALIDO") {
            if (cabecera.estado !== "PENDIENTE") {
                return NextResponse.json(
                    { error: "Solo se pueden rechazar operaciones en estado PENDIENTE." },
                    { status: 400 }
                );
            }

            const idsLote = miembrosLoteDb.map((m) => m.id);
            const motivo =
                data.motivoRechazo?.trim() || "Comprobante no válido o ilegible";

            await prisma.inscripcion.updateMany({
                where: { id: { in: idsLote } },
                data: {
                    estado: "NO_VALIDO",
                    motivoRechazo: motivo,
                    observacionAdmin:
                        data.observacionAdmin !== undefined
                            ? data.observacionAdmin || null
                            : cabecera.observacionAdmin,
                    validadoPorId: usuario!.id,
                    validadoAt: new Date(),
                },
            });

            revalidatePath("/admin");
            revalidatePath("/admin/validaciones");

            const actualizada = await serializarCabeceraValidacionPorId(id);

            return NextResponse.json({
                mensaje:
                    idsLote.length > 1
                        ? "Pago grupal registrado como NO VÁLIDO para todos sus integrantes. Puedes enviar el aviso opcional al titular."
                        : "Operación registrada como NO VÁLIDA. Puedes enviar el aviso por WhatsApp si lo deseas.",
                inscripcion: actualizada,
            });
        }

        if (data.accion === "MARCAR_WHATSAPP") {
            const targetId = data.miembroInscripcionId || id;
            const perteneceAlLote = miembrosLoteDb.some((m) => m.id === targetId);

            if (!perteneceAlLote) {
                return NextResponse.json(
                    { error: "El participante indicado no pertenece a este pago." },
                    { status: 400 }
                );
            }

            await prisma.inscripcion.update({
                where: { id: targetId },
                data: {
                    whatsappEnviado: data.enviado,
                    whatsappEnviadoAt: data.enviado ? new Date() : null,
                },
            });

            revalidatePath("/admin/validaciones");
            const actualizada = await serializarCabeceraValidacionPorId(id);

            return NextResponse.json({
                mensaje: data.enviado
                    ? "Envío de WhatsApp registrado."
                    : "Marca de envío de WhatsApp removida.",
                inscripcion: actualizada,
            });
        }

        const idsLote = miembrosLoteDb.map((m) => m.id);
        await prisma.inscripcion.updateMany({
            where: { id: { in: idsLote } },
            data: {
                numeroOperacion:
                    data.numeroOperacion !== undefined
                        ? data.numeroOperacion || null
                        : cabecera.numeroOperacion,
                observacionAdmin:
                    data.observacionAdmin !== undefined
                        ? data.observacionAdmin || null
                        : cabecera.observacionAdmin,
            },
        });

        revalidatePath("/admin/validaciones");
        const actualizada = await serializarCabeceraValidacionPorId(id);

        return NextResponse.json({
            mensaje: "Datos de operación actualizados.",
            inscripcion: actualizada,
        });
    } catch (error) {
        console.error("Error en PATCH /api/admin/validaciones/[id]:", error);
        const mensaje =
            error instanceof Error
                ? error.message
                : "Error al procesar la validación.";
        return NextResponse.json({ error: mensaje }, { status: 400 });
    }
}