import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import HojasA4Impresion from "@/components/admin/HojasA4Impresion";

export const dynamic = "force-dynamic";

export default async function ImprimirTicketsA4Page({
    searchParams,
}: {
    searchParams: {
        ids?: string;
        premioId?: string;
        impreso?: string;
        q?: string;
    };
}) {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
        redirect("/admin/login");
    }

    if (!tienePermiso(usuario, "permImprimirTickets")) {
        redirect("/admin");
    }

    const where: Prisma.TicketWhereInput = { anulado: false };

    if (searchParams.ids) {
        const listaIds = searchParams.ids
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
        if (listaIds.length > 0) {
            where.id = { in: listaIds };
        }
    } else {
        if (searchParams.premioId && searchParams.premioId !== "TODOS") {
            where.premioId = searchParams.premioId;
        }
        if (searchParams.impreso === "NO") {
            where.impreso = false;
        } else if (searchParams.impreso === "SI") {
            where.impreso = true;
        }
        const q = (searchParams.q || "").trim();
        if (q) {
            where.OR = [
                { codigo: { contains: q, mode: "insensitive" } },
                { participante: { dni: { contains: q, mode: "insensitive" } } },
                { participante: { nombres: { contains: q, mode: "insensitive" } } },
                { participante: { apellidos: { contains: q, mode: "insensitive" } } },
            ];
        }
    }

    const [ticketsDb, config] = await Promise.all([
        prisma.ticket.findMany({
            where,
            take: 640, // Hasta 40 hojas A4 por lote para mantener el navegador fluido
            orderBy: [{ premioId: "asc" }, { correlativo: "asc" }],
            include: {
                premio: {
                    select: {
                        titulo: true,
                        fechaSorteo: true,
                    },
                },
                participante: {
                    select: {
                        dni: true,
                        nombres: true,
                        apellidos: true,
                    },
                },
            },
        }),
        prisma.configuracionEmpresa.upsert({
            where: { id: 1 },
            update: {},
            create: { id: 1 },
        }),
    ]);

    const tickets = ticketsDb.map((t) => ({
        id: t.id,
        codigo: t.codigo,
        codigoBarrasValor: t.codigoBarrasValor,
        premioTitulo: t.premio.titulo,
        fechaSorteo: t.premio.fechaSorteo.toISOString(),
        participanteNombre: `${t.participante.nombres} ${t.participante.apellidos}`.trim(),
        participanteDni: t.participante.dni,
    }));

    return (
        <HojasA4Impresion
            tickets={tickets}
            empresa={{
                nombreComercial:
                    config.nombreComercial || config.razonSocial || "Sorteos",
                ruc: config.ruc,
                logoUrl: config.logoTicketUrl || config.logoPrincipalUrl || null,
                colorPrimario: config.colorPrimario,
                colorSecundario: config.colorSecundario,
            }}
        />
    );
}