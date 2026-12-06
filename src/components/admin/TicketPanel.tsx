"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    Search,
    Printer,
    RefreshCw,
    CheckCircle2,
    Clock,
    Ban,
    RotateCcw,
    Eye,
    X,
    Ticket,
    CheckSquare,
    Square,
    AlertCircle,
} from "lucide-react";
import type { TicketAdminDTO } from "@/lib/tickets-admin";
import TicketVisualCard, {
    type EmpresaTicketDatos,
} from "@/components/admin/TicketVisualCard";

interface PremioFiltro {
    id: string;
    titulo: string;
    serieTicket: string;
}

interface TicketsPanelProps {
    ticketsIniciales: TicketAdminDTO[];
    resumenInicial: {
        totalVigentes: number;
        impresos: number;
        pendientesImprimir: number;
        anulados: number;
    };
    premios: PremioFiltro[];
    empresa: EmpresaTicketDatos;
}

function formatearFecha(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(iso));
}

export default function TicketsPanel({
    ticketsIniciales,
    resumenInicial,
    premios,
    empresa,
}: TicketsPanelProps) {
    const router = useRouter();

    const [tickets, setTickets] = useState<TicketAdminDTO[]>(ticketsIniciales);
    const [resumen, setResumen] = useState(resumenInicial);

    const [filtroPremioId, setFiltroPremioId] = useState("TODOS");
    const [filtroImpreso, setFiltroImpreso] = useState<"TODOS" | "NO" | "SI">(
        "TODOS"
    );
    const [filtroAnulado, setFiltroAnulado] = useState<
        "VIGENTES" | "ANULADOS" | "TODOS"
    >("VIGENTES");
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(false);

    const [seleccionados, setSeleccionados] = useState<string[]>([]);
    const [ticketModal, setTicketModal] = useState<TicketAdminDTO | null>(null);
    const [mensajeOk, setMensajeOk] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const recargar = async (opts?: {
        premioId?: string;
        impreso?: "TODOS" | "NO" | "SI";
        anulado?: "VIGENTES" | "ANULADOS" | "TODOS";
        q?: string;
    }) => {
        const pId = opts?.premioId ?? filtroPremioId;
        const imp = opts?.impreso ?? filtroImpreso;
        const anu = opts?.anulado ?? filtroAnulado;
        const q = opts?.q ?? busqueda;

        setCargando(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            params.set("premioId", pId);
            params.set("impreso", imp);
            params.set("anulado", anu);
            if (q.trim()) params.set("q", q.trim());

            const res = await fetch(`/api/admin/tickets?${params.toString()}`);
            const data = await res.json();
            if (res.ok) {
                setTickets(data.tickets);
                setResumen(data.resumen);
                setSeleccionados([]);
            }
        } catch {
            setError("Error de conexión al cargar los tickets.");
        } finally {
            setCargando(false);
        }
    };

    const ticketsVigentesVisibles = tickets.filter((t) => !t.anulado);

    const alternarSeleccion = (id: string) => {
        setSeleccionados((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const seleccionarTodosVisibles = () => {
        const ids = ticketsVigentesVisibles.map((t) => t.id);
        if (seleccionados.length === ids.length && ids.length > 0) {
            setSeleccionados([]);
        } else {
            setSeleccionados(ids);
        }
    };

    const seleccionarSoloNoImpresos = () => {
        const ids = ticketsVigentesVisibles
            .filter((t) => !t.impreso)
            .map((t) => t.id);
        setSeleccionados(ids);
    };

    const abrirImpresionA4 = (modo: "SELECCION" | "FILTRO_ACTUAL") => {
        const params = new URLSearchParams();

        if (modo === "SELECCION") {
            if (seleccionados.length === 0) {
                setError("Selecciona al menos un ticket para imprimir en A4.");
                return;
            }
            params.set("ids", seleccionados.join(","));
        } else {
            if (filtroPremioId !== "TODOS") params.set("premioId", filtroPremioId);
            if (filtroImpreso !== "TODOS") params.set("impreso", filtroImpreso);
            if (busqueda.trim()) params.set("q", busqueda.trim());
        }

        window.open(
            `/admin/imprimir-tickets?${params.toString()}`,
            "_blank",
            "noopener,noreferrer"
        );
    };

    const handleAnularOReactivar = async (ticket: TicketAdminDTO) => {
        setMensajeOk(null);
        setError(null);

        if (!ticket.anulado) {
            const motivo = window.prompt(
                `¿Por qué deseas anular el ticket ${ticket.codigo}?`,
                "Error de emisión"
            );
            if (motivo === null) return;

            const res = await fetch("/api/admin/tickets", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accion: "ANULAR",
                    id: ticket.id,
                    motivoAnulacion: motivo,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || "No se pudo anular el ticket.");
                return;
            }
            setMensajeOk(data.mensaje);
            await recargar();
            router.refresh();
        } else {
            const confirmar = window.confirm(
                `¿Reactivar el ticket ${ticket.codigo} para que vuelva a participar?`
            );
            if (!confirmar) return;

            const res = await fetch("/api/admin/tickets", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accion: "REACTIVAR",
                    id: ticket.id,
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || "No se pudo reactivar el ticket.");
                return;
            }
            setMensajeOk(data.mensaje);
            await recargar();
            router.refresh();
        }
    };

    const hojasEstimadas =
        seleccionados.length > 0
            ? Math.ceil(seleccionados.length / 16)
            : Math.ceil(ticketsVigentesVisibles.length / 16);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            {/* Cabecera */}
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white">
                        Tickets Únicos e Impresión en Hojas A4
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Administra todos los tickets emitidos con código de barras e imprime
                        hojas A4 exactas con <strong>16 tickets por hoja</strong> listos
                        para cortar.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => abrirImpresionA4("FILTRO_ACTUAL")}
                        disabled={ticketsVigentesVisibles.length === 0}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
                    >
                        <Printer className="h-4 w-4" />
                        Imprimir filtro ({ticketsVigentesVisibles.length} tk •{" "}
                        {Math.max(1, Math.ceil(ticketsVigentesVisibles.length / 16))} hoja
                        {Math.ceil(ticketsVigentesVisibles.length / 16) === 1 ? "" : "s"})
                    </button>

                    <button
                        type="button"
                        onClick={() => abrirImpresionA4("SELECCION")}
                        disabled={seleccionados.length === 0}
                        style={{ backgroundColor: empresa.colorPrimario }}
                        className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-40"
                    >
                        <Printer className="h-4 w-4" />
                        Imprimir seleccionados ({seleccionados.length} tk •{" "}
                        {Math.max(1, hojasEstimadas)} A4)
                    </button>
                </div>
            </div>

            {/* Tarjetas de resumen */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                    <p className="text-xs text-slate-400">Tickets vigentes</p>
                    <p className="mt-1 text-2xl font-black text-white">
                        {resumen.totalVigentes}
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                    <p className="text-xs text-slate-400">Pendientes de imprimir</p>
                    <p className="mt-1 text-2xl font-black text-amber-400">
                        {resumen.pendientesImprimir}
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                    <p className="text-xs text-slate-400">Ya impresos en A4</p>
                    <p className="mt-1 text-2xl font-black text-emerald-400">
                        {resumen.impresos}
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                    <p className="text-xs text-slate-400">Anulados</p>
                    <p className="mt-1 text-2xl font-black text-red-400">
                        {resumen.anulados}
                    </p>
                </div>
            </div>

            {mensajeOk && (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{mensajeOk}</span>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                </div>
            )}

            {/* Filtros y selección rápida */}
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="grid gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-4">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") recargar();
                            }}
                            placeholder="Código ticket, DNI o nombre..."
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-xs text-white outline-none focus:border-amber-400"
                        />
                    </div>

                    <select
                        value={filtroPremioId}
                        onChange={(e) => {
                            setFiltroPremioId(e.target.value);
                            recargar({ premioId: e.target.value });
                        }}
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400 md:col-span-3"
                    >
                        <option value="TODOS">Todos los premios</option>
                        {premios.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.titulo} ({p.serieTicket})
                            </option>
                        ))}
                    </select>

                    <select
                        value={filtroImpreso}
                        onChange={(e) => {
                            const val = e.target.value as "TODOS" | "NO" | "SI";
                            setFiltroImpreso(val);
                            recargar({ impreso: val });
                        }}
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400 md:col-span-2"
                    >
                        <option value="TODOS">Impresión: Todos</option>
                        <option value="NO">Solo NO impresos</option>
                        <option value="SI">Solo impresos</option>
                    </select>

                    <select
                        value={filtroAnulado}
                        onChange={(e) => {
                            const val = e.target.value as "VIGENTES" | "ANULADOS" | "TODOS";
                            setFiltroAnulado(val);
                            recargar({ anulado: val });
                        }}
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400 md:col-span-2"
                    >
                        <option value="VIGENTES">Solo vigentes</option>
                        <option value="ANULADOS">Solo anulados</option>
                        <option value="TODOS">Todos</option>
                    </select>

                    <button
                        type="button"
                        onClick={() => recargar()}
                        disabled={cargando}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-700 md:col-span-1"
                    >
                        <RefreshCw
                            className={`h-4 w-4 ${cargando ? "animate-spin" : ""}`}
                        />
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                    <button
                        type="button"
                        onClick={seleccionarTodosVisibles}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
                    >
                        {seleccionados.length === ticketsVigentesVisibles.length &&
                            ticketsVigentesVisibles.length > 0 ? (
                            <CheckSquare className="h-3.5 w-3.5 text-amber-400" />
                        ) : (
                            <Square className="h-3.5 w-3.5 text-slate-400" />
                        )}
                        Seleccionar todos ({ticketsVigentesVisibles.length})
                    </button>

                    <button
                        type="button"
                        onClick={seleccionarSoloNoImpresos}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/20"
                    >
                        <Clock className="h-3.5 w-3.5" />
                        Seleccionar solo pendientes de imprimir
                    </button>

                    {seleccionados.length > 0 && (
                        <button
                            type="button"
                            onClick={() => setSeleccionados([])}
                            className="text-[11px] font-semibold text-slate-400 hover:text-white"
                        >
                            Limpiar selección
                        </button>
                    )}
                </div>
            </div>

            {/* Tabla de tickets */}
            <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/50">
                {tickets.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                        <Ticket className="mb-3 h-10 w-10 text-slate-600" />
                        <h3 className="text-base font-bold text-white">
                            No se encontraron tickets
                        </h3>
                        <p className="mt-1 text-xs text-slate-400">
                            Los tickets aparecen aquí cuando se aprueban pagos o se registran
                            inscripciones gratuitas.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                                <tr>
                                    <th className="w-10 px-4 py-3.5" />
                                    <th className="px-4 py-3.5">Código Ticket</th>
                                    <th className="px-4 py-3.5">Comprador / DNI</th>
                                    <th className="px-4 py-3.5">Premio</th>
                                    <th className="px-4 py-3.5">Impresión A4</th>
                                    <th className="px-4 py-3.5">Emitido</th>
                                    <th className="px-4 py-3.5 text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                                {tickets.map((t) => {
                                    const marcado = seleccionados.includes(t.id);
                                    return (
                                        <tr
                                            key={t.id}
                                            className={`transition hover:bg-slate-900/80 ${t.anulado ? "opacity-55" : ""
                                                }`}
                                        >
                                            <td className="px-4 py-3.5">
                                                {!t.anulado && (
                                                    <input
                                                        type="checkbox"
                                                        checked={marcado}
                                                        onChange={() => alternarSeleccion(t.id)}
                                                        className="h-4 w-4 cursor-pointer accent-amber-400"
                                                    />
                                                )}
                                            </td>

                                            <td className="px-4 py-3.5">
                                                <span className="rounded-lg border border-amber-500/30 bg-slate-950 px-2.5 py-1 font-mono text-sm font-black text-amber-300">
                                                    {t.codigo}
                                                </span>
                                                {t.anulado && (
                                                    <span className="ml-2 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-red-300">
                                                        ANULADO
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-4 py-3.5">
                                                <p className="font-bold text-white">
                                                    {t.participante.nombres} {t.participante.apellidos}
                                                </p>
                                                <p className="font-mono text-xs text-slate-400">
                                                    DNI: {t.participante.dni}
                                                </p>
                                            </td>

                                            <td className="px-4 py-3.5">
                                                <p className="max-w-[220px] truncate text-xs font-semibold text-slate-200">
                                                    {t.premio.titulo}
                                                </p>
                                            </td>

                                            <td className="px-4 py-3.5">
                                                {t.impreso ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                        Impreso ({t.vecesImpreso}x)
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-400">
                                                        <Clock className="h-3.5 w-3.5" />
                                                        Pendiente
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-4 py-3.5 text-xs text-slate-400">
                                                {formatearFecha(t.createdAt)}
                                            </td>

                                            <td className="px-4 py-3.5 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setTicketModal(t)}
                                                        className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                                                        title="Ver imagen y copiar"
                                                    >
                                                        <Eye className="h-3.5 w-3.5" />
                                                        Ver
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleAnularOReactivar(t)}
                                                        className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold ${t.anulado
                                                                ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                                                                : "border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                                                            }`}
                                                    >
                                                        {t.anulado ? (
                                                            <>
                                                                <RotateCcw className="h-3.5 w-3.5" />
                                                                Reactivar
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Ban className="h-3.5 w-3.5" />
                                                                Anular
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal vista previa individual con botón Copiar Imagen */}
            {ticketModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={() => setTicketModal(null)}
                    />
                    <div className="relative z-10 w-full max-w-xl space-y-4 rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-2xl">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-extrabold text-white">
                                Ticket {ticketModal.codigo}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setTicketModal(null)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <TicketVisualCard
                            ticket={{
                                codigo: ticketModal.codigo,
                                codigoBarrasValor: ticketModal.codigoBarrasValor,
                                premioTitulo: ticketModal.premio.titulo,
                                fechaSorteo: ticketModal.premio.fechaSorteo,
                                participanteNombre: `${ticketModal.participante.nombres} ${ticketModal.participante.apellidos}`,
                                participanteDni: ticketModal.participante.dni,
                            }}
                            empresa={empresa}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}