//src/app/api/public/inscribir/route.ts
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
    emitirTicketsParaInscripcion,
    generarCodigoPersonalUnico,
    limpiarCodigoReferido,
    limpiarDni,
    limpiarWhatsapp,
    sincronizarProgresoReferido,
} from "@/lib/inscripciones-service";
import {
    calcularPrecioConReferidos,
    normalizarDescuentoCantidad,
    normalizarEscalaPrecios,
} from "@/lib/precios-referidos";

const referidoLoteSchema = z.object({
    dni: z
        .string()
        .trim()
        .min(8, "El DNI del referido debe tener al menos 8 dígitos")
        .max(12),
    nombres: z
        .string()
        .trim()
        .min(2, "Ingresa los nombres del referido")
        .max(100),
    apellidos: z
        .string()
        .trim()
        .min(2, "Ingresa los apellidos del referido")
        .max(100),
    whatsapp: z
        .string()
        .trim()
        .min(9, "Ingresa el WhatsApp del referido (mínimo 9 dígitos)")
        .max(20),
});

const inscribirSchema = z.object({
    premioId: z.string().min(1, "Premio inválido"),
    dni: z
        .string()
        .trim()
        .min(8, "El DNI debe tener al menos 8 dígitos")
        .max(12),
    nombres: z.string().trim().min(2, "Ingresa tus nombres").max(100),
    apellidos: z.string().trim().min(2, "Ingresa tus apellidos").max(100),
    whatsapp: z
        .string()
        .trim()
        .min(9, "Ingresa un número de WhatsApp válido")
        .max(20),
    cantidadTickets: z.number().int().min(1).max(100).default(1),
    codigoReferido: z.string().trim().max(20).optional().default(""),
    referidosLote: z
        .array(referidoLoteSchema)
        .max(30, "Puedes agregar máximo 30 referidos por cada pago")
        .optional()
        .default([]),
    metodoPagoUsado: z.string().trim().max(80).nullable().optional(),
    numeroOperacion: z.string().trim().max(80).nullable().optional(),
    comprobanteUrl: z.string().trim().nullable().optional(),
    comprobantePath: z.string().trim().nullable().optional(),
    comprobantePesoKb: z.number().int().positive().nullable().optional(),
    intentosSubida: z.number().int().min(1).max(10).default(1),
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const validacion = inscribirSchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Revisa los campos del formulario.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;
        const dniLimpio = limpiarDni(data.dni);
        const whatsappLimpio = limpiarWhatsapp(data.whatsapp);
        const codigoRefLimpio = limpiarCodigoReferido(data.codigoReferido || "");

        if (dniLimpio.length < 8 || dniLimpio.length > 12) {
            return NextResponse.json(
                { error: "El DNI del titular debe tener entre 8 y 12 dígitos." },
                { status: 400 }
            );
        }

        if (whatsappLimpio.length < 9) {
            return NextResponse.json(
                {
                    error:
                        "Ingresa un WhatsApp válido para el titular (mínimo 9 dígitos).",
                },
                { status: 400 }
            );
        }

        // Limpiar y validar cada referido agregado al pago grupal
        const dnisEnLote = new Set<string>([dniLimpio]);
        const referidosLimpios: {
            dni: string;
            nombres: string;
            apellidos: string;
            whatsapp: string;
        }[] = [];

        for (let i = 0; i < data.referidosLote.length; i++) {
            const ref = data.referidosLote[i];
            const dniRef = limpiarDni(ref.dni);
            const wspRef = limpiarWhatsapp(ref.whatsapp);

            if (dniRef.length < 8 || dniRef.length > 12) {
                return NextResponse.json(
                    {
                        error: `El referido #${i + 1} tiene un DNI inválido (debe tener entre 8 y 12 dígitos).`,
                    },
                    { status: 400 }
                );
            }

            if (wspRef.length < 9) {
                return NextResponse.json(
                    {
                        error: `El referido #${i + 1} (${ref.nombres}) debe tener un WhatsApp válido de al menos 9 dígitos.`,
                    },
                    { status: 400 }
                );
            }

            if (dnisEnLote.has(dniRef)) {
                return NextResponse.json(
                    {
                        error: `El DNI ${dniRef} está repetido dentro del mismo grupo. Cada participante debe tener un DNI distinto.`,
                    },
                    { status: 400 }
                );
            }

            dnisEnLote.add(dniRef);
            referidosLimpios.push({
                dni: dniRef,
                nombres: ref.nombres.trim().toUpperCase(),
                apellidos: ref.apellidos.trim().toUpperCase(),
                whatsapp: wspRef,
            });
        }

        const premio = await prisma.premio.findUnique({
            where: { id: data.premioId },
            include: {
                _count: {
                    select: {
                        tickets: { where: { anulado: false } },
                    },
                },
            },
        });

        if (!premio) {
            return NextResponse.json(
                { error: "El premio seleccionado no existe." },
                { status: 404 }
            );
        }

        if (premio.estado === "PROXIMAMENTE") {
            return NextResponse.json(
                {
                    error:
                        "Este premio está en modo PRÓXIMAMENTE y aún no abre inscripciones.",
                },
                { status: 400 }
            );
        }

        if (premio.estado !== "ACTIVO") {
            return NextResponse.json(
                { error: "Este premio ya no acepta nuevas inscripciones." },
                { status: 400 }
            );
        }

        if (referidosLimpios.length > 0 && !premio.permiteInscripcionGrupal) {
            return NextResponse.json(
                { error: "Este premio no tiene habilitada la inscripción grupal." },
                { status: 400 }
            );
        }

        const cantidadTitular = premio.permitirMultiplesTickets
            ? Math.max(1, data.cantidadTickets)
            : 1;
        const totalTicketsLote = cantidadTitular + referidosLimpios.length;

        // Validar stock total del premio para todo el grupo
        if (
            premio.maxTicketsTotal !== null &&
            premio._count.tickets + totalTicketsLote > premio.maxTicketsTotal
        ) {
            const disponibles = Math.max(
                0,
                premio.maxTicketsTotal - premio._count.tickets
            );
            return NextResponse.json(
                {
                    error:
                        disponibles > 0
                            ? `Solo quedan ${disponibles} ticket(s) disponibles y estás solicitando ${totalTicketsLote}.`
                            : "Los tickets para este premio se encuentran agotados.",
                },
                { status: 400 }
            );
        }

        // Si el premio es de pago, exigir comprobante
        if (premio.esDePago && !data.comprobanteUrl) {
            return NextResponse.json(
                { error: "Debes subir la captura de tu comprobante de pago." },
                { status: 400 }
            );
        }

        const escalaNormalizada = normalizarEscalaPrecios(premio.escalaPrecios);
        const escalaDescuentoCantidad = normalizarDescuentoCantidad(
            premio.escalaDescuentoCantidad
        );

        const resultado = await prisma.$transaction(async (tx) => {
            // 1. Buscar o crear participante titular por DNI (DNI inmutable si ya existe)
            let titular = await tx.participante.findUnique({
                where: { dni: dniLimpio },
            });

            if (titular) {
                if (titular.bloqueado) {
                    throw new Error(
                        "Tu DNI se encuentra restringido. Comunícate por WhatsApp con soporte."
                    );
                }

                titular = await tx.participante.update({
                    where: { id: titular.id },
                    data: {
                        nombres: data.nombres.trim().toUpperCase(),
                        apellidos: data.apellidos.trim().toUpperCase(),
                        whatsapp: whatsappLimpio,
                    },
                });
            } else {
                const codigoPersonal = await generarCodigoPersonalUnico(
                    tx,
                    data.nombres,
                    data.apellidos
                );

                titular = await tx.participante.create({
                    data: {
                        dni: dniLimpio,
                        nombres: data.nombres.trim().toUpperCase(),
                        apellidos: data.apellidos.trim().toUpperCase(),
                        whatsapp: whatsappLimpio,
                        codigoPersonal,
                    },
                });
            }

            // 2. Validar límite por DNI para el titular
            if (premio.maxTicketsPorPersona > 0) {
                const [ticketsActuales, pendientes] = await Promise.all([
                    tx.ticket.count({
                        where: {
                            premioId: premio.id,
                            participanteId: titular.id,
                            anulado: false,
                        },
                    }),
                    tx.inscripcion.aggregate({
                        where: {
                            premioId: premio.id,
                            participanteId: titular.id,
                            estado: "PENDIENTE",
                        },
                        _sum: { cantidadTickets: true },
                    }),
                ]);

                const totalPrevio =
                    ticketsActuales + (pendientes._sum.cantidadTickets || 0);

                if (totalPrevio + cantidadTitular > premio.maxTicketsPorPersona) {
                    throw new Error(
                        `El máximo permitido por DNI en este premio es de ${premio.maxTicketsPorPersona} ticket(s).`
                    );
                }
            }

            // 3. Consultar referidos previos aprobados del titular en este premio (para tarifa persistente)
            const referidosPreviosAprobados = await tx.inscripcion.count({
                where: {
                    premioId: premio.id,
                    referidorId: titular.id,
                    estado: "APROBADO",
                },
            });

            // 4. Calcular precios oficiales en el servidor (referidos + descuento por cantidad)
            const calculoPrecio = calcularPrecioConReferidos({
                esDePago: premio.esDePago,
                precioBase: Number(premio.precioTicket),
                usaEscalaPrecios: premio.usaEscalaPrecios,
                escalaPrecios: escalaNormalizada,
                precioMinimoTicket: Number(premio.precioMinimoTicket),
                descuentoAplicaATitular: premio.descuentoAplicaATitular,
                referidosPreviosAprobados,
                cantidadTicketsTitular: cantidadTitular,
                cantidadReferidosEnLote: referidosLimpios.length,
                usaDescuentoCantidad: premio.usaDescuentoCantidad,
                escalaDescuentoCantidad,
            });

            // 5. Validar código de referido externo usado por el titular (si ingresó uno)
            let referidorExternoId: string | null = null;
            let codigoUsadoExterno: string | null = null;

            if (premio.usaReferidos && codigoRefLimpio) {
                const referidor = await tx.participante.findUnique({
                    where: { codigoPersonal: codigoRefLimpio },
                    select: { id: true, bloqueado: true },
                });

                if (!referidor || referidor.bloqueado) {
                    throw new Error(
                        `El código de referido "${codigoRefLimpio}" no existe o no es válido.`
                    );
                }

                if (referidor.id === titular.id) {
                    throw new Error(
                        "No puedes usar tu propio código de referido con tu mismo DNI."
                    );
                }

                referidorExternoId = referidor.id;
                codigoUsadoExterno = codigoRefLimpio;
            }

            // 6. Upsert y validaciones de cada amigo agregado al pago grupal
            const participantesReferidos: {
                id: string;
                dni: string;
                nombres: string;
                apellidos: string;
                whatsapp: string;
                codigoPersonal: string;
            }[] = [];

            for (const refData of referidosLimpios) {
                let pRef = await tx.participante.findUnique({
                    where: { dni: refData.dni },
                });

                if (pRef) {
                    if (pRef.bloqueado) {
                        throw new Error(
                            `El DNI ${refData.dni} (${refData.nombres}) se encuentra restringido en el sistema.`
                        );
                    }

                    pRef = await tx.participante.update({
                        where: { id: pRef.id },
                        data: {
                            nombres: refData.nombres,
                            apellidos: refData.apellidos,
                            whatsapp: refData.whatsapp,
                        },
                    });
                } else {
                    const codigoRefPersonal = await generarCodigoPersonalUnico(
                        tx,
                        refData.nombres,
                        refData.apellidos
                    );

                    pRef = await tx.participante.create({
                        data: {
                            dni: refData.dni,
                            nombres: refData.nombres,
                            apellidos: refData.apellidos,
                            whatsapp: refData.whatsapp,
                            codigoPersonal: codigoRefPersonal,
                        },
                    });
                }

                // Verificar límite de tickets por persona para cada amigo
                if (premio.maxTicketsPorPersona > 0) {
                    const [tkActualesRef, pendRef] = await Promise.all([
                        tx.ticket.count({
                            where: {
                                premioId: premio.id,
                                participanteId: pRef.id,
                                anulado: false,
                            },
                        }),
                        tx.inscripcion.aggregate({
                            where: {
                                premioId: premio.id,
                                participanteId: pRef.id,
                                estado: "PENDIENTE",
                            },
                            _sum: { cantidadTickets: true },
                        }),
                    ]);

                    const totalPrevioRef =
                        tkActualesRef + (pendRef._sum.cantidadTickets || 0);

                    if (totalPrevioRef + 1 > premio.maxTicketsPorPersona) {
                        throw new Error(
                            `El referido ${refData.nombres} ${refData.apellidos} (DNI ${refData.dni}) ya alcanzó el máximo permitido de ${premio.maxTicketsPorPersona} ticket(s) en este premio.`
                        );
                    }
                }

                participantesReferidos.push({
                    id: pRef.id,
                    dni: pRef.dni,
                    nombres: pRef.nombres,
                    apellidos: pRef.apellidos,
                    whatsapp: pRef.whatsapp,
                    codigoPersonal: pRef.codigoPersonal,
                });
            }

            // 7. Crear inscripción cabecera (titular) y las inscripciones hijas del lote (referidos)
            const esGratis = !premio.esDePago;
            const lotePagoId =
                participantesReferidos.length > 0 ? crypto.randomUUID() : null;

            const inscripcionTitular = await tx.inscripcion.create({
                data: {
                    premioId: premio.id,
                    participanteId: titular.id,
                    referidorId: referidorExternoId,
                    codigoReferidoUsado: codigoUsadoExterno,
                    lotePagoId,
                    esCabeceraLote: true,
                    precioUnitarioAplicado: calculoPrecio.precioUnitarioTitular,
                    cantidadTickets: cantidadTitular,
                    montoTotal: calculoPrecio.subtotalTitular,
                    metodoPagoUsado: esGratis ? "GRATIS" : data.metodoPagoUsado || null,
                    numeroOperacion: esGratis ? null : data.numeroOperacion || null,
                    comprobanteUrl: esGratis ? null : data.comprobanteUrl || null,
                    comprobantePath: esGratis ? null : data.comprobantePath || null,
                    comprobantePesoKb: esGratis ? null : data.comprobantePesoKb || null,
                    intentosSubida: esGratis ? 1 : data.intentosSubida,
                    estado: esGratis ? "APROBADO" : "PENDIENTE",
                    validadoAt: esGratis ? new Date() : null,
                },
            });

            let ticketsTitular: { id: string; codigo: string }[] = [];

            if (esGratis) {
                const creados = await emitirTicketsParaInscripcion(tx, {
                    premioId: premio.id,
                    participanteId: titular.id,
                    inscripcionId: inscripcionTitular.id,
                    cantidad: cantidadTitular,
                });
                ticketsTitular = creados.map((t) => ({ id: t.id, codigo: t.codigo }));
            }

            // Crear inscripción individual para cada amigo referido dentro del mismo lote
            const referidosRegistrados: {
                dni: string;
                nombres: string;
                apellidos: string;
                whatsapp: string;
                codigoPersonal: string;
                precioAplicado: number;
                tickets: { id: string; codigo: string }[];
            }[] = [];

            for (const amigo of participantesReferidos) {
                const inscAmigo = await tx.inscripcion.create({
                    data: {
                        premioId: premio.id,
                        participanteId: amigo.id,
                        referidorId: titular.id,
                        codigoReferidoUsado: titular.codigoPersonal,
                        lotePagoId,
                        esCabeceraLote: false,
                        precioUnitarioAplicado: calculoPrecio.precioUnitarioReferido,
                        cantidadTickets: 1,
                        montoTotal: calculoPrecio.precioUnitarioReferido,
                        metodoPagoUsado: esGratis ? "GRATIS" : data.metodoPagoUsado || null,
                        numeroOperacion: esGratis ? null : data.numeroOperacion || null,
                        comprobanteUrl: null,
                        comprobantePath: null,
                        comprobantePesoKb: null,
                        intentosSubida: 1,
                        estado: esGratis ? "APROBADO" : "PENDIENTE",
                        validadoAt: esGratis ? new Date() : null,
                    },
                });

                let ticketsAmigo: { id: string; codigo: string }[] = [];
                if (esGratis) {
                    const creadosAmigo = await emitirTicketsParaInscripcion(tx, {
                        premioId: premio.id,
                        participanteId: amigo.id,
                        inscripcionId: inscAmigo.id,
                        cantidad: 1,
                    });
                    ticketsAmigo = creadosAmigo.map((t) => ({
                        id: t.id,
                        codigo: t.codigo,
                    }));
                }

                referidosRegistrados.push({
                    dni: amigo.dni,
                    nombres: amigo.nombres,
                    apellidos: amigo.apellidos,
                    whatsapp: amigo.whatsapp,
                    codigoPersonal: amigo.codigoPersonal,
                    precioAplicado: calculoPrecio.precioUnitarioReferido,
                    tickets: ticketsAmigo,
                });
            }

            // 8. Sincronizar progreso de referidos si es gratis o crear registro base
            if (premio.usaReferidos) {
                await tx.progresoReferido.upsert({
                    where: {
                        premioId_participanteId: {
                            premioId: premio.id,
                            participanteId: titular.id,
                        },
                    },
                    update: {},
                    create: {
                        premioId: premio.id,
                        participanteId: titular.id,
                        cantidadReferidos: 0,
                        metasCompletadas: 0,
                        metaAlcanzada: false,
                    },
                });

                for (const amigo of participantesReferidos) {
                    await tx.progresoReferido.upsert({
                        where: {
                            premioId_participanteId: {
                                premioId: premio.id,
                                participanteId: amigo.id,
                            },
                        },
                        update: {},
                        create: {
                            premioId: premio.id,
                            participanteId: amigo.id,
                            cantidadReferidos: 0,
                            metasCompletadas: 0,
                            metaAlcanzada: false,
                        },
                    });
                }

                if (esGratis) {
                    if (referidorExternoId) {
                        await sincronizarProgresoReferido(
                            tx,
                            premio.id,
                            referidorExternoId
                        );
                    }
                    if (participantesReferidos.length > 0) {
                        await sincronizarProgresoReferido(tx, premio.id, titular.id);
                    }
                }
            }

            return {
                esGratis,
                inscripcionId: inscripcionTitular.id,
                lotePagoId,
                estado: inscripcionTitular.estado,
                totalAPagar: calculoPrecio.totalAPagar,
                ahorroTotal: calculoPrecio.ahorroTotal,
                participante: {
                    dni: titular.dni,
                    nombres: titular.nombres,
                    apellidos: titular.apellidos,
                    whatsapp: titular.whatsapp,
                    codigoPersonal: titular.codigoPersonal,
                },
                tickets: ticketsTitular,
                referidosRegistrados,
            };
        });

        revalidatePath("/");
        revalidatePath(`/premios/${premio.slug}`);
        revalidatePath("/admin");
        revalidatePath("/admin/validaciones");

        const esGrupal = resultado.referidosRegistrados.length > 0;

        return NextResponse.json(
            {
                mensaje: resultado.esGratis
                    ? esGrupal
                        ? "¡Inscripción grupal confirmada! Ya se emitieron los tickets individuales de todos los participantes."
                        : "¡Inscripción confirmada! Ya tienes tu ticket y estás participando."
                    : esGrupal
                        ? "¡Comprobante grupal recibido! En unos momentos validaremos el pago y enviaremos el ticket individual al WhatsApp de cada participante."
                        : "¡Comprobante recibido! En unos momentos te enviaremos tu número de ticket a tu WhatsApp.",
                ...resultado,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error en POST /api/public/inscribir:", error);
        const mensaje =
            error instanceof Error
                ? error.message
                : "Ocurrió un error al registrar tu inscripción.";
        return NextResponse.json({ error: mensaje }, { status: 400 });
    }
}