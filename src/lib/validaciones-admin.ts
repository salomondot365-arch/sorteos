import type { EstadoInscripcion, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface MiembroLoteValidacionDTO {
    inscripcionId: string;
    esTitular: boolean;
    estado: EstadoInscripcion;
    cantidadTickets: number;
    precioUnitarioAplicado: number;
    montoIndividual: number;
    whatsappEnviado: boolean;
    whatsappEnviadoAt: string | null;
    participante: {
        id: string;
        dni: string;
        nombres: string;
        apellidos: string;
        whatsapp: string;
        codigoPersonal: string;
    };
    tickets: {
        id: string;
        codigo: string;
        codigoBarrasValor: string;
        createdAt: string;
    }[];
}

export interface InscripcionValidacionDTO {
    id: string;
    lotePagoId: string | null;
    esGrupal: boolean;
    estado: EstadoInscripcion;
    cantidadTickets: number;
    totalTicketsLote: number;
    montoTotal: number;
    montoTotalLote: number;
    precioUnitarioAplicado: number;
    metodoPagoUsado: string | null;
    numeroOperacion: string | null;
    operacionDuplicada: boolean;
    comprobanteUrl: string | null;
    comprobantePesoKb: number | null;
    intentosSubida: number;
    motivoRechazo: string | null;
    observacionAdmin: string | null;
    codigoReferidoUsado: string | null;
    whatsappEnviado: boolean;
    whatsappEnviadoAt: string | null;
    whatsappEnviadosCount: number;
    totalMiembrosLote: number;
    validadoAt: string | null;
    createdAt: string;
    premio: {
        id: string;
        titulo: string;
        slug: string;
        esDePago: boolean;
        fechaSorteo: string;
        fechaEntrega: string | null;
        serieTicket: string;
        usaReferidos: boolean;
        premioAutomaticoReferido: string | null;
    };
    participante: {
        id: string;
        dni: string;
        nombres: string;
        apellidos: string;
        whatsapp: string;
        codigoPersonal: string;
    };
    referidor: {
        id: string;
        nombres: string;
        apellidos: string;
        codigoPersonal: string;
    } | null;
    validadoPor: {
        id: string;
        nombre: string;
    } | null;
    tickets: {
        id: string;
        codigo: string;
        codigoBarrasValor: string;
        createdAt: string;
    }[];
    miembrosLote: MiembroLoteValidacionDTO[];
}

export const INCLUDE_VALIDACION = {
    premio: {
        select: {
            id: true,
            titulo: true,
            slug: true,
            esDePago: true,
            fechaSorteo: true,
            fechaEntrega: true,
            serieTicket: true,
            usaReferidos: true,
            premioAutomaticoReferido: true,
        },
    },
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
    referidor: {
        select: {
            id: true,
            nombres: true,
            apellidos: true,
            codigoPersonal: true,
        },
    },
    validadoPor: {
        select: {
            id: true,
            nombre: true,
        },
    },
    tickets: {
        where: { anulado: false },
        orderBy: { correlativo: "asc" as const },
        select: {
            id: true,
            codigo: true,
            codigoBarrasValor: true,
            createdAt: true,
        },
    },
};

type InscripcionConRelaciones = Prisma.InscripcionGetPayload<{
    include: typeof INCLUDE_VALIDACION;
}>;

export function construirDtoValidacion(
    cabecera: InscripcionConRelaciones,
    hijasLote: InscripcionConRelaciones[],
    operacionDuplicada: boolean
): InscripcionValidacionDTO {
    const todosMiembrosRaw = [cabecera, ...hijasLote];

    const miembrosLote: MiembroLoteValidacionDTO[] = todosMiembrosRaw.map(
        (m, index) => ({
            inscripcionId: m.id,
            esTitular: index === 0 || m.esCabeceraLote,
            estado: m.estado,
            cantidadTickets: m.cantidadTickets,
            precioUnitarioAplicado: Number(m.precioUnitarioAplicado),
            montoIndividual: Number(m.montoTotal),
            whatsappEnviado: m.whatsappEnviado,
            whatsappEnviadoAt: m.whatsappEnviadoAt
                ? m.whatsappEnviadoAt.toISOString()
                : null,
            participante: m.participante,
            tickets: m.tickets.map((t) => ({
                id: t.id,
                codigo: t.codigo,
                codigoBarrasValor: t.codigoBarrasValor,
                createdAt: t.createdAt.toISOString(),
            })),
        })
    );

    const totalTicketsLote = miembrosLote.reduce(
        (acc, m) => acc + m.cantidadTickets,
        0
    );
    const montoTotalLote =
        Math.round(
            miembrosLote.reduce((acc, m) => acc + m.montoIndividual, 0) * 100
        ) / 100;
    const whatsappEnviadosCount = miembrosLote.filter(
        (m) => m.whatsappEnviado
    ).length;
    const todosTickets = miembrosLote.flatMap((m) => m.tickets);
    const numOp = cabecera.numeroOperacion?.trim() || null;

    return {
        id: cabecera.id,
        lotePagoId: cabecera.lotePagoId,
        esGrupal: hijasLote.length > 0,
        estado: cabecera.estado,
        cantidadTickets: cabecera.cantidadTickets,
        totalTicketsLote,
        montoTotal: Number(cabecera.montoTotal),
        montoTotalLote,
        precioUnitarioAplicado: Number(cabecera.precioUnitarioAplicado),
        metodoPagoUsado: cabecera.metodoPagoUsado,
        numeroOperacion: numOp,
        operacionDuplicada,
        comprobanteUrl: cabecera.comprobanteUrl,
        comprobantePesoKb: cabecera.comprobantePesoKb,
        intentosSubida: cabecera.intentosSubida,
        motivoRechazo: cabecera.motivoRechazo,
        observacionAdmin: cabecera.observacionAdmin,
        codigoReferidoUsado: cabecera.codigoReferidoUsado,
        whatsappEnviado:
            miembrosLote.length > 0 && whatsappEnviadosCount === miembrosLote.length,
        whatsappEnviadoAt: cabecera.whatsappEnviadoAt
            ? cabecera.whatsappEnviadoAt.toISOString()
            : null,
        whatsappEnviadosCount,
        totalMiembrosLote: miembrosLote.length,
        validadoAt: cabecera.validadoAt ? cabecera.validadoAt.toISOString() : null,
        createdAt: cabecera.createdAt.toISOString(),
        premio: {
            ...cabecera.premio,
            fechaSorteo: cabecera.premio.fechaSorteo.toISOString(),
            fechaEntrega: cabecera.premio.fechaEntrega
                ? cabecera.premio.fechaEntrega.toISOString()
                : null,
        },
        participante: cabecera.participante,
        referidor: cabecera.referidor,
        validadoPor: cabecera.validadoPor,
        tickets: todosTickets,
        miembrosLote,
    };
}

export async function serializarCabeceraValidacionPorId(
    id: string
): Promise<InscripcionValidacionDTO | null> {
    const cabecera = await prisma.inscripcion.findUnique({
        where: { id },
        include: INCLUDE_VALIDACION,
    });

    if (!cabecera) return null;

    const hijas = cabecera.lotePagoId
        ? await prisma.inscripcion.findMany({
            where: {
                lotePagoId: cabecera.lotePagoId,
                esCabeceraLote: false,
            },
            orderBy: [{ createdAt: "asc" }],
            include: INCLUDE_VALIDACION,
        })
        : [];

    let operacionDuplicada = false;
    const numOp = cabecera.numeroOperacion?.trim() || null;
    if (numOp) {
        const coincidencias = await prisma.inscripcion.count({
            where: {
                esCabeceraLote: true,
                numeroOperacion: numOp,
                estado: { in: ["PENDIENTE", "APROBADO"] },
            },
        });
        operacionDuplicada = coincidencias > 1;
    }

    return construirDtoValidacion(cabecera, hijas, operacionDuplicada);
}

export async function obtenerInscripcionesValidacion(filtros?: {
    estado?: string;
    premioId?: string;
    q?: string;
    limite?: number;
}): Promise<{
    inscripciones: InscripcionValidacionDTO[];
    conteos: {
        PENDIENTE: number;
        APROBADO: number;
        NO_VALIDO: number;
        TODOS: number;
    };
}> {
    const where: Prisma.InscripcionWhereInput = {
        esCabeceraLote: true,
    };

    if (
        filtros?.estado &&
        ["PENDIENTE", "APROBADO", "NO_VALIDO"].includes(filtros.estado)
    ) {
        where.estado = filtros.estado as EstadoInscripcion;
    }

    if (filtros?.premioId && filtros.premioId !== "TODOS") {
        where.premioId = filtros.premioId;
    }

    const q = (filtros?.q || "").trim();
    if (q) {
        const lotesCoincidentesDb = await prisma.inscripcion.findMany({
            where: {
                lotePagoId: { not: null },
                OR: [
                    { participante: { dni: { contains: q, mode: "insensitive" } } },
                    { participante: { nombres: { contains: q, mode: "insensitive" } } },
                    { participante: { apellidos: { contains: q, mode: "insensitive" } } },
                    { participante: { whatsapp: { contains: q, mode: "insensitive" } } },
                    {
                        tickets: {
                            some: { codigo: { contains: q, mode: "insensitive" } },
                        },
                    },
                ],
            },
            select: { lotePagoId: true },
            take: 100,
        });

        const loteIdsCoincidentes = Array.from(
            new Set(
                lotesCoincidentesDb
                    .map((x) => x.lotePagoId)
                    .filter((v): v is string => typeof v === "string" && v.length > 0)
            )
        );

        where.OR = [
            { numeroOperacion: { contains: q, mode: "insensitive" } },
            { codigoReferidoUsado: { contains: q, mode: "insensitive" } },
            { participante: { dni: { contains: q, mode: "insensitive" } } },
            { participante: { nombres: { contains: q, mode: "insensitive" } } },
            { participante: { apellidos: { contains: q, mode: "insensitive" } } },
            { participante: { whatsapp: { contains: q, mode: "insensitive" } } },
            {
                tickets: {
                    some: { codigo: { contains: q, mode: "insensitive" } },
                },
            },
            ...(loteIdsCoincidentes.length > 0
                ? [{ lotePagoId: { in: loteIdsCoincidentes } }]
                : []),
        ];
    }

    const [cabecerasDb, conteoPendiente, conteoAprobado, conteoNoValido] =
        await Promise.all([
            prisma.inscripcion.findMany({
                where,
                take: filtros?.limite ?? 120,
                orderBy: [{ createdAt: "desc" }],
                include: INCLUDE_VALIDACION,
            }),
            prisma.inscripcion.count({
                where: { esCabeceraLote: true, estado: "PENDIENTE" },
            }),
            prisma.inscripcion.count({
                where: { esCabeceraLote: true, estado: "APROBADO" },
            }),
            prisma.inscripcion.count({
                where: { esCabeceraLote: true, estado: "NO_VALIDO" },
            }),
        ]);

    const loteIds = Array.from(
        new Set(
            cabecerasDb
                .map((c) => c.lotePagoId)
                .filter((v): v is string => typeof v === "string" && v.length > 0)
        )
    );

    const hijasPorLote = new Map<string, InscripcionConRelaciones[]>();
    if (loteIds.length > 0) {
        const hijasDb = await prisma.inscripcion.findMany({
            where: {
                lotePagoId: { in: loteIds },
                esCabeceraLote: false,
            },
            orderBy: [{ createdAt: "asc" }],
            include: INCLUDE_VALIDACION,
        });

        for (const hija of hijasDb) {
            if (!hija.lotePagoId) continue;
            const lista = hijasPorLote.get(hija.lotePagoId) || [];
            lista.push(hija);
            hijasPorLote.set(hija.lotePagoId, lista);
        }
    }

    const numerosOp = Array.from(
        new Set(
            cabecerasDb
                .map((i) => i.numeroOperacion?.trim())
                .filter((n): n is string => typeof n === "string" && n.length > 0)
        )
    );

    const operacionesDuplicadas = new Set<string>();
    if (numerosOp.length > 0) {
        const conteoOps = await prisma.inscripcion.groupBy({
            by: ["numeroOperacion"],
            where: {
                esCabeceraLote: true,
                numeroOperacion: { in: numerosOp },
                estado: { in: ["PENDIENTE", "APROBADO"] },
            },
            _count: { id: true },
        });

        for (const fila of conteoOps) {
            if (fila.numeroOperacion && fila._count.id > 1) {
                operacionesDuplicadas.add(fila.numeroOperacion.trim());
            }
        }
    }

    const inscripciones = cabecerasDb.map((cabecera) => {
        const numOp = cabecera.numeroOperacion?.trim() || null;
        const hijas = cabecera.lotePagoId
            ? hijasPorLote.get(cabecera.lotePagoId) || []
            : [];
        return construirDtoValidacion(
            cabecera,
            hijas,
            Boolean(numOp && operacionesDuplicadas.has(numOp))
        );
    });

    return {
        inscripciones,
        conteos: {
            PENDIENTE: conteoPendiente,
            APROBADO: conteoAprobado,
            NO_VALIDO: conteoNoValido,
            TODOS: conteoPendiente + conteoAprobado + conteoNoValido,
        },
    };
}