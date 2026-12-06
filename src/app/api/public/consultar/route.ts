import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { limpiarDni } from "@/lib/inscripciones-service";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const dni = limpiarDni(searchParams.get("dni") || "");

        if (dni.length < 8 || dni.length > 12) {
            return NextResponse.json(
                { error: "Ingresa un DNI válido (entre 8 y 12 dígitos)." },
                { status: 400 }
            );
        }

        const participante = await prisma.participante.findUnique({
            where: { dni },
            select: {
                id: true,
                dni: true,
                nombres: true,
                apellidos: true,
                whatsapp: true,
                codigoPersonal: true,
                createdAt: true,
                tickets: {
                    where: { anulado: false },
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        codigo: true,
                        tipo: true,
                        createdAt: true,
                        premio: {
                            select: {
                                id: true,
                                slug: true,
                                titulo: true,
                                imagenPrincipalUrl: true,
                                fechaSorteo: true,
                                fechaEntrega: true,
                                estado: true,
                            },
                        },
                    },
                },
                inscripciones: {
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        cantidadTickets: true,
                        montoTotal: true,
                        metodoPagoUsado: true,
                        estado: true,
                        motivoRechazo: true,
                        codigoReferidoUsado: true,
                        createdAt: true,
                        premio: {
                            select: {
                                id: true,
                                slug: true,
                                titulo: true,
                                esDePago: true,
                            },
                        },
                        tickets: {
                            where: { anulado: false },
                            select: { id: true, codigo: true },
                        },
                    },
                },
                progresosReferidos: {
                    orderBy: { updatedAt: "desc" },
                    select: {
                        id: true,
                        cantidadReferidos: true,
                        metasCompletadas: true,
                        metaAlcanzada: true,
                        premioEntregado: true,
                        premio: {
                            select: {
                                id: true,
                                slug: true,
                                titulo: true,
                                usaReferidos: true,
                                metaReferidos: true,
                                incluyePropioEnMeta: true,
                                premioAutomaticoReferido: true,
                                sorteoExtraReferidos: true,
                                premioSorteoReferidos: true,
                                estado: true,
                            },
                        },
                    },
                },
                inscripcionesReferidas: {
                    where: { estado: "APROBADO" },
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        premioId: true,
                        createdAt: true,
                        participante: {
                            select: {
                                nombres: true,
                                apellidos: true,
                            },
                        },
                    },
                },
            },
        });

        if (!participante) {
            return NextResponse.json({
                encontrado: false,
                participante: null,
            });
        }

        // Verificar en qué premios tiene inscripción propia aprobada (para sumar +1 cuando incluyePropioEnMeta = true)
        const premiosConPropiaAprobada = new Set(
            participante.inscripciones
                .filter((i) => i.estado === "APROBADO")
                .map((i) => i.premio.id)
        );

        return NextResponse.json({
            encontrado: true,
            participante: {
                dni: participante.dni,
                nombres: participante.nombres,
                apellidos: participante.apellidos,
                codigoPersonal: participante.codigoPersonal,
                tickets: participante.tickets.map((t) => ({
                    id: t.id,
                    codigo: t.codigo,
                    tipo: t.tipo,
                    createdAt: t.createdAt.toISOString(),
                    premio: {
                        ...t.premio,
                        fechaSorteo: t.premio.fechaSorteo.toISOString(),
                        fechaEntrega: t.premio.fechaEntrega
                            ? t.premio.fechaEntrega.toISOString()
                            : null,
                    },
                })),
                inscripciones: participante.inscripciones.map((i) => ({
                    id: i.id,
                    cantidadTickets: i.cantidadTickets,
                    montoTotal: Number(i.montoTotal),
                    metodoPagoUsado: i.metodoPagoUsado,
                    estado: i.estado,
                    motivoRechazo: i.motivoRechazo,
                    codigoReferidoUsado: i.codigoReferidoUsado,
                    createdAt: i.createdAt.toISOString(),
                    premio: i.premio,
                    tickets: i.tickets,
                })),
                progresosReferidos: participante.progresosReferidos
                    .filter((pr) => pr.premio.usaReferidos)
                    .map((pr) => {
                        const tienePropiaAprobada = premiosConPropiaAprobada.has(
                            pr.premio.id
                        );
                        const referidosAprobados = participante.inscripcionesReferidas
                            .filter((ir) => ir.premioId === pr.premio.id)
                            .map((ir) => ({
                                id: ir.id,
                                nombre: `${ir.participante.nombres} ${ir.participante.apellidos}`.trim(),
                                fecha: ir.createdAt.toISOString(),
                            }));

                        return {
                            id: pr.id,
                            cantidadReferidos: pr.cantidadReferidos,
                            tienePropiaAprobada,
                            metasCompletadas: pr.metasCompletadas,
                            metaAlcanzada: pr.metaAlcanzada,
                            premioEntregado: pr.premioEntregado,
                            premio: pr.premio,
                            referidosAprobados,
                        };
                    }),
            },
        });
    } catch (error) {
        console.error("Error en GET /api/public/consultar:", error);
        return NextResponse.json(
            { error: "Ocurrió un error al consultar tus datos." },
            { status: 500 }
        );
    }
}