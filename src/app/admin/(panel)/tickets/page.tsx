import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import { obtenerTicketsAdmin } from "@/lib/tickets-admin";
import TicketsPanel from "@/components/admin/TicketPanel";

export const dynamic = "force-dynamic";

export default async function AdminTicketsPage() {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
        redirect("/admin/login");
    }

    if (!tienePermiso(usuario, "permImprimirTickets")) {
        redirect("/admin");
    }

    const [{ tickets, resumen }, premios, config] = await Promise.all([
        obtenerTicketsAdmin(),
        prisma.premio.findMany({
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            select: { id: true, titulo: true, serieTicket: true },
        }),
        prisma.configuracionEmpresa.upsert({
            where: { id: 1 },
            update: {},
            create: { id: 1 },
        }),
    ]);

    return (
        <TicketsPanel
            ticketsIniciales={tickets}
            resumenInicial={resumen}
            premios={premios}
            empresa={{
                nombreComercial:
                    config.nombreComercial || config.razonSocial || "Sorteos",
                razonSocial: config.razonSocial,
                ruc: config.ruc,
                logoUrl: config.logoTicketUrl || config.logoPrincipalUrl || null,
                colorPrimario: config.colorPrimario,
                colorSecundario: config.colorSecundario,
            }}
        />
    );
}