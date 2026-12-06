import Link from "next/link";
import { redirect } from "next/navigation";
import { Sparkles, Settings } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import SorteoEnVivoPanel, {
    type HistorialGanadorItem,
    type PremioSorteoOption,
} from "@/components/admin/SorteoEnVivoPanel";

export const dynamic = "force-dynamic";

export default async function AdminSorteoPage() {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
        redirect("/admin/login");
    }

    if (!tienePermiso(usuario, "permEjecutarSorteo")) {
        redirect("/admin");
    }

    const config = await prisma.configuracionEmpresa.upsert({
        where: { id: 1 },
        update: {},
        create: { id: 1 },
    });

    if (!config.moduloSorteoActivo) {
        return (
            <div className="mx-auto max-w-xl rounded-3xl border border-slate-800 bg-slate-900/60 p-10 text-center">
                <Sparkles className="mx-auto mb-3 h-10 w-10 text-slate-500" />
                <h1 className="text-xl font-bold text-white">
                    Módulo de Sorteo Desactivado
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                    Este módulo opcional está apagado en la configuración general. Puedes
                    activarlo en cualquier momento cuando necesites ejecutar un sorteo.
                </p>
                <Link
                    href="/admin/configuracion"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950"
                >
                    <Settings className="h-4 w-4" />
                    Ir a Configuración
                </Link>
            </div>
        );
    }

    const [premiosDb, ganadoresDb] = await Promise.all([
        prisma.premio.findMany({
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            include: {
                _count: {
                    select: {
                        tickets: { where: { anulado: false } },
                        progresosReferidos: { where: { metaAlcanzada: true } },
                    },
                },
            },
        }),
        prisma.ganadorSorteo.findMany({
            take: 60,
            orderBy: { createdAt: "desc" },
            include: {
                ticket: { select: { codigo: true } },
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
                sorteo: {
                    select: {
                        id: true,
                        titulo: true,
                        tipo: true,
                        fechaEjecucion: true,
                        totalParticipantes: true,
                        premio: { select: { titulo: true } },
                    },
                },
            },
        }),
    ]);

    const premios: PremioSorteoOption[] = premiosDb.map((p) => ({
        id: p.id,
        titulo: p.titulo,
        serieTicket: p.serieTicket,
        imagenPrincipalUrl: p.imagenPrincipalUrl,
        usaReferidos: p.usaReferidos,
        sorteoExtraReferidos: p.sorteoExtraReferidos,
        premioSorteoReferidos: p.premioSorteoReferidos,
        ticketsVigentes: p._count.tickets,
        referidoresElegibles: p._count.progresosReferidos,
    }));

    const historial: HistorialGanadorItem[] = ganadoresDb.map((g) => ({
        id: g.id,
        sorteoId: g.sorteo.id,
        sorteoTitulo: g.sorteo.titulo,
        tipo: g.sorteo.tipo,
        premioTitulo: g.sorteo.premio.titulo,
        puesto: g.puesto,
        descripcionPremio: g.descripcionPremio,
        entregado: g.entregado,
        ticketCodigo: g.ticket?.codigo || null,
        fechaEjecucion: g.sorteo.fechaEjecucion.toISOString(),
        totalParticipantes: g.sorteo.totalParticipantes,
        participante: g.participante,
    }));

    return (
        <SorteoEnVivoPanel
            premios={premios}
            historialInicial={historial}
            empresa={{
                nombreComercial:
                    config.nombreComercial || config.razonSocial || "Sorteos",
                logoPrincipalUrl: config.logoPrincipalUrl || null,
                colorPrimario: config.colorPrimario,
            }}
        />
    );
}