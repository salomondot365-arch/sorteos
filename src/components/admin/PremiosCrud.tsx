"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EstadoPremio } from "@prisma/client";
import {
    Plus,
    Pencil,
    Trash2,
    Search,
    Gift,
    Calendar,
    Ticket,
    Users,
    Loader2,
    CheckCircle2,
    AlertCircle,
    ExternalLink,
    Sparkles,
    Tv,
    Tag,
    Clock,
} from "lucide-react";
import PremioModalForm, {
    type PremioAdminItem,
} from "@/components/admin/PremioModalForm";
import AnimacionImagen from "@/components/public/AnimacionImagen";
import {
    formatearCodigoTicket,
    OPCIONES_ESTADO_PREMIO,
} from "@/lib/tickets-format";

interface PremiosCrudProps {
    premiosIniciales: PremioAdminItem[];
    colorPrimario: string;
}

function formatearFechaCorta(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(iso));
}

export default function PremiosCrud({
    premiosIniciales,
    colorPrimario,
}: PremiosCrudProps) {
    const router = useRouter();
    const [premios, setPremios] = useState<PremioAdminItem[]>(premiosIniciales);
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState<"TODOS" | EstadoPremio>(
        "TODOS"
    );
    const [modalAbierto, setModalAbierto] = useState(false);
    const [premioEditar, setPremioEditar] = useState<PremioAdminItem | null>(
        null
    );
    const [eliminandoId, setEliminandoId] = useState<string | null>(null);
    const [mensajeOk, setMensajeOk] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const opcionesEstado = OPCIONES_ESTADO_PREMIO.some(
        (op) => op.valor === "PROXIMAMENTE"
    )
        ? OPCIONES_ESTADO_PREMIO
        : [
            OPCIONES_ESTADO_PREMIO[0],
            {
                valor: "PROXIMAMENTE" as EstadoPremio,
                etiqueta: "Próximamente",
                claseBadge:
                    "border-purple-500/40 bg-purple-500/15 text-purple-300",
            },
            ...OPCIONES_ESTADO_PREMIO.slice(1),
        ];

    const abrirNuevo = () => {
        setPremioEditar(null);
        setModalAbierto(true);
    };

    const abrirEditar = (premio: PremioAdminItem) => {
        setPremioEditar(premio);
        setModalAbierto(true);
    };

    const handleGuardado = (premio: PremioAdminItem, esEdicion: boolean) => {
        if (esEdicion) {
            setPremios((prev) =>
                prev.map((item) => (item.id === premio.id ? premio : item))
            );
            setMensajeOk(`Premio "${premio.titulo}" actualizado correctamente.`);
        } else {
            setPremios((prev) => [premio, ...prev]);
            setMensajeOk(`Premio "${premio.titulo}" creado correctamente.`);
        }
        setModalAbierto(false);
        setPremioEditar(null);
        router.refresh();
    };

    const handleEliminar = async (premio: PremioAdminItem) => {
        const confirmar = window.confirm(
            `¿Deseas eliminar el premio "${premio.titulo}"?`
        );
        if (!confirmar) return;

        setMensajeOk(null);
        setError(null);
        setEliminandoId(premio.id);

        try {
            const res = await fetch(`/api/admin/premios/${premio.id}`, {
                method: "DELETE",
            });
            const data = await res.json();

            if (res.status === 409 && data.requiereConfirmacionForzada) {
                const confirmarForzado = window.confirm(
                    `${data.error}\n\nPresiona Aceptar SOLO si deseas borrar definitivamente el premio junto con sus inscripciones y tickets.`
                );
                if (!confirmarForzado) {
                    setEliminandoId(null);
                    return;
                }

                const resForzado = await fetch(
                    `/api/admin/premios/${premio.id}?forzar=true`,
                    { method: "DELETE" }
                );
                const dataForzado = await resForzado.json();
                if (!resForzado.ok) {
                    setError(dataForzado.error || "No se pudo eliminar el premio.");
                    setEliminandoId(null);
                    return;
                }
            } else if (!res.ok) {
                setError(data.error || "No se pudo eliminar el premio.");
                setEliminandoId(null);
                return;
            }

            setPremios((prev) => prev.filter((item) => item.id !== premio.id));
            setMensajeOk(`Premio "${premio.titulo}" eliminado.`);
            router.refresh();
        } catch {
            setError("Error de conexión al eliminar el premio.");
        } finally {
            setEliminandoId(null);
        }
    };

    const premiosFiltrados = premios.filter((p) => {
        const coincideEstado =
            filtroEstado === "TODOS" ? true : p.estado === filtroEstado;
        const q = busqueda.trim().toLowerCase();
        const coincideTexto =
            !q ||
            p.titulo.toLowerCase().includes(q) ||
            p.serieTicket.toLowerCase().includes(q) ||
            p.slug.toLowerCase().includes(q);
        return coincideEstado && coincideTexto;
    });

    const obtenerBadgeEstado = (estado: EstadoPremio) => {
        return (
            opcionesEstado.find((e) => e.valor === estado) || opcionesEstado[0]
        );
    };

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            {/* Cabecera */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white">
                        Premios, Series de Tickets y Descuentos
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Crea premios activos o en modo <strong>Próximamente</strong>, con
                        canal de transmisión, descuento por volumen, referidos y
                        nomenclatura propia.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={abrirNuevo}
                    style={{ backgroundColor: colorPrimario }}
                    className="inline-flex items-center gap-2 self-start rounded-2xl px-5 py-3 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                >
                    <Plus className="h-4 w-4" />
                    Nuevo Premio
                </button>
            </div>

            {mensajeOk && (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{mensajeOk}</span>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                </div>
            )}

            {/* Filtros */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative max-w-md flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar por título, serie (E001) o slug..."
                        className="w-full rounded-xl border border-slate-800 bg-slate-900/70 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />
                </div>

                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => setFiltroEstado("TODOS")}
                        className={`rounded-xl px-3 py-2 text-xs font-bold transition ${filtroEstado === "TODOS"
                                ? "bg-slate-200 text-slate-950"
                                : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white"
                            }`}
                    >
                        Todos ({premios.length})
                    </button>
                    {opcionesEstado.map((op) => (
                        <button
                            key={op.valor}
                            type="button"
                            onClick={() => setFiltroEstado(op.valor)}
                            className={`rounded-xl px-3 py-2 text-xs font-bold transition ${filtroEstado === op.valor
                                    ? "bg-amber-400 text-slate-950"
                                    : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white"
                                }`}
                        >
                            {op.etiqueta}
                        </button>
                    ))}
                </div>
            </div>

            {/* Listado */}
            {premiosFiltrados.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
                    <Gift className="mb-3 h-10 w-10 text-slate-600" />
                    <h3 className="text-base font-bold text-white">
                        No hay premios registrados con este filtro
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                        Crea tu primer premio para que aparezca automáticamente en la página
                        de inicio.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2">
                    {premiosFiltrados.map((premio) => {
                        const badgeEstado = obtenerBadgeEstado(premio.estado);
                        const esProx = premio.estado === "PROXIMAMENTE";
                        const ejemploTicket = formatearCodigoTicket(
                            premio.serieTicket,
                            premio.separadorTicket,
                            premio.longitudCorrelativo,
                            Math.max(1, premio.ultimoCorrelativo + 1)
                        );
                        const maxDescCantidad =
                            premio.usaDescuentoCantidad &&
                                premio.escalaDescuentoCantidad.length > 0
                                ? Math.max(
                                    ...premio.escalaDescuentoCantidad.map(
                                        (t) => t.descuentoSoles
                                    )
                                )
                                : 0;

                        return (
                            <div
                                key={premio.id}
                                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/60"
                            >
                                <div className="flex flex-col gap-4 p-5 sm:flex-row">
                                    {/* Miniatura animada */}
                                    <div className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-3 sm:w-32">
                                        <AnimacionImagen
                                            src={premio.imagenPrincipalUrl}
                                            alt={premio.titulo}
                                            animacion={premio.animacionImagen}
                                            className="h-24 w-full object-contain"
                                        />
                                    </div>

                                    {/* Información */}
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeEstado.claseBadge}`}
                                            >
                                                {badgeEstado.etiqueta}
                                            </span>

                                            {!esProx &&
                                                (premio.esDePago ? (
                                                    <span
                                                        className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950"
                                                        style={{ backgroundColor: colorPrimario }}
                                                    >
                                                        S/ {premio.precioTicket.toFixed(2)}
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-emerald-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950">
                                                        GRATIS
                                                    </span>
                                                ))}

                                            {premio.destacado && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                                    <Sparkles className="h-3 w-3" />
                                                    Destacado
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="truncate text-base font-extrabold text-white">
                                            {premio.titulo}
                                        </h3>

                                        {esProx ? (
                                            <p className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-[11px] font-semibold text-purple-200">
                                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                                Anunciado en portada • Fecha y precio pendientes de
                                                activar
                                            </p>
                                        ) : (
                                            <>
                                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                                                    <span className="inline-flex items-center gap-1 font-mono text-amber-300">
                                                        <Ticket className="h-3.5 w-3.5" />
                                                        {ejemploTicket}
                                                    </span>
                                                    <span>
                                                        Emitidos:{" "}
                                                        <strong className="text-slate-200">
                                                            {premio.ticketsCount}
                                                        </strong>
                                                        {premio.maxTicketsTotal
                                                            ? ` / ${premio.maxTicketsTotal}`
                                                            : ""}
                                                    </span>
                                                </div>

                                                <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                                                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                                                    Sorteo: {formatearFechaCorta(premio.fechaSorteo)}
                                                </p>
                                            </>
                                        )}

                                        {/* Etiquetas de canal, descuento por cantidad y referidos */}
                                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                                            {(premio.canalSorteoNombre || premio.canalSorteoUrl) && (
                                                <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                                                    <Tv className="h-3 w-3 shrink-0" />
                                                    {premio.canalSorteoNombre || "En vivo"}
                                                </span>
                                            )}

                                            {maxDescCantidad > 0 && (
                                                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                                    <Tag className="h-3 w-3 shrink-0" />
                                                    Desc. cantidad (hasta -S/ {maxDescCantidad})
                                                </span>
                                            )}

                                            {premio.usaReferidos && (
                                                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                                    <Users className="h-3 w-3 shrink-0" />
                                                    Referidos (meta:{" "}
                                                    {premio.incluyePropioEnMeta
                                                        ? `${premio.metaReferidos + 1} total`
                                                        : premio.metaReferidos}
                                                    )
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Pie de acciones */}
                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/60 px-5 py-3">
                                    <Link
                                        href={`/premios/${premio.slug}`}
                                        target="_blank"
                                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white"
                                    >
                                        /premios/{premio.slug}
                                        <ExternalLink className="h-3 w-3" />
                                    </Link>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => abrirEditar(premio)}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            {esProx ? "Configurar y activar" : "Editar"}
                                        </button>

                                        <button
                                            type="button"
                                            disabled={eliminandoId === premio.id}
                                            onClick={() => handleEliminar(premio)}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                                        >
                                            {eliminandoId === premio.id ? (
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            ) : (
                                                <Trash2 className="h-3.5 w-3.5" />
                                            )}
                                            Eliminar
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {modalAbierto && (
                <PremioModalForm
                    premioEditar={premioEditar}
                    colorPrimario={colorPrimario}
                    onCerrar={() => {
                        setModalAbierto(false);
                        setPremioEditar(null);
                    }}
                    onGuardado={handleGuardado}
                />
            )}
        </div>
    );
}