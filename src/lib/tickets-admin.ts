import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface TicketAdminDTO {
    id: string;
    codigo: string;
    correlativo: number;
    tipo: string;
    codigoBarrasValor: string;
    impreso: boolean;
    vecesImpreso: number;
    impresoAt: string | null;
    anulado: boolean;
    motivoAnulacion: string | null;
    createdAt: string;
    premio: {
        id: string;
        titulo: string;
        serieTicket: string;
        fechaSorteo: string;
    };
    participante: {
        id: string;
        dni: string;
        nombres: string;
        apellidos: string;
        whatsapp: string;
    };
}

export async function obtenerTicketsAdmin(filtros?: {
    premioId?: string;
    impreso?: string;
    anulado?: string;
    q?: string;
    limite?: number;
}): Promise<{
    tickets: TicketAdminDTO[];
    resumen: {
        totalVigentes: number;
        impresos: number;
        pendientesImprimir: number;
        anulados: number;
    };
}> {
    const where: Prisma.TicketWhereInput = {};

    if (filtros?.premioId && filtros.premioId !== "TODOS") {
        where.premioId = filtros.premioId;
    }

    if (filtros?.anulado === "ANULADOS") {
        where.anulado = true;
    } else if (filtros?.anulado === "TODOS") {
        // Sin filtro de anulado
    } else {
        where.anulado = false;
    }

    if (filtros?.impreso === "SI") {
        where.impreso = true;
    } else if (filtros?.impreso === "NO") {
        where.impreso = false;
    }

    const q = (filtros?.q || "").trim();
    if (q) {
        where.OR = [
            { codigo: { contains: q, mode: "insensitive" } },
            { participante: { dni: { contains: q, mode: "insensitive" } } },
            { participante: { nombres: { contains: q, mode: "insensitive" } } },
            { participante: { apellidos: { contains: q, mode: "insensitive" } } },
            { premio: { titulo: { contains: q, mode: "insensitive" } } },
        ];
    }

    const whereBasePremio: Prisma.TicketWhereInput =
        filtros?.premioId && filtros.premioId !== "TODOS"
            ? { premioId: filtros.premioId }
            : {};

    const [ticketsDb, totalVigentes, impresos, anulados] = await Promise.all([
        prisma.ticket.findMany({
            where,
            take: filtros?.limite ?? 400,
            orderBy: [{ premioId: "asc" }, { correlativo: "desc" }],
            include: {
                premio: {
                    select: {
                        id: true,
                        titulo: true,
                        serieTicket: true,
                        fechaSorteo: true,
                    },
                },
                participante: {
                    select: {
                        id: true,
                        dni: true,
                        nombres: true,
                        apellidos: true,
                        whatsapp: true,
                    },
                },
            },
        }),
        prisma.ticket.count({ where: { ...whereBasePremio, anulado: false } }),
        prisma.ticket.count({
            where: { ...whereBasePremio, anulado: false, impreso: true },
        }),
        prisma.ticket.count({ where: { ...whereBasePremio, anulado: true } }),
    ]);

    const tickets: TicketAdminDTO[] = ticketsDb.map((t) => ({
        id: t.id,
        codigo: t.codigo,
        correlativo: t.correlativo,
        tipo: t.tipo,
        codigoBarrasValor: t.codigoBarrasValor,
        impreso: t.impreso,
        vecesImpreso: t.vecesImpreso,
        impresoAt: t.impresoAt ? t.impresoAt.toISOString() : null,
        anulado: t.anulado,
        motivoAnulacion: t.motivoAnulacion,
        createdAt: t.createdAt.toISOString(),
        premio: {
            id: t.premio.id,
            titulo: t.premio.titulo,
            serieTicket: t.premio.serieTicket,
            fechaSorteo: t.premio.fechaSorteo.toISOString(),
        },
        participante: t.participante,
    }));

    return {
        tickets,
        resumen: {
            totalVigentes,
            impresos,
            pendientesImprimir: Math.max(0, totalVigentes - impresos),
            anulados,
        },
    };
}