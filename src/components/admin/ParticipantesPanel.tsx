"use client";

import { useState } from "react";
import {
    Search,
    Users,
    Gift,
    ShieldBan,
    ShieldCheck,
    CheckCircle2,
    MessageCircle,
    RefreshCw,
    AlertCircle,
} from "lucide-react";
import {
    construirMensajeWhatsapp,
    construirUrlWhatsapp,
} from "@/lib/whatsapp-helper";

export interface ParticipanteAdminRow {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
    whatsapp: string;
    codigoPersonal: string;
    bloqueado: boolean;
    notas: string | null;
    ticketsCount: number;
    inscripcionesCount: number;
    referidosAprobadosCount: number;
    createdAt: string;
}

export interface ProgresoReferidoAdminRow {
    id: string;
    cantidadReferidos: number;
    metasCompletadas: number;
    metaAlcanzada: boolean;
    fechaMetaAlcanzada: string | null;
    premioEntregado: boolean;
    premiosEntregados: number;
    fechaPremioEntregado: string | null;
    notas: string | null;
    participante: {
        id: string;
        dni: string;
        nombres: string;
        apellidos: string;
        whatsapp: string;
        codigoPersonal: string;
    };
    premio: {
        id: string;
        titulo: string;
        metaReferidos: number;
        incluyePropioEnMeta: boolean;
        premioAutomaticoReferido: string | null;
    };
}

interface ParticipantesPanelProps {
    participantesIniciales: ParticipanteAdminRow[];
    progresosIniciales: ProgresoReferidoAdminRow[];
    colorPrimario: string;
    plantillaMsgReferidoMeta: string;
}

export default function ParticipantesPanel({
    participantesIniciales,
    progresosIniciales,
    colorPrimario,
    plantillaMsgReferidoMeta,
}: ParticipantesPanelProps) {
    const [pestana, setPestana] = useState<"PARTICIPANTES" | "REFERIDOS">(
        "PARTICIPANTES"
    );
    const [participantes, setParticipantes] = useState(participantesIniciales);
    const [progresos, setProgresos] = useState(progresosIniciales);
    const [busqueda, setBusqueda] = useState("");
    const [soloMetasCumplidas, setSoloMetasCumplidas] = useState(false);
    const [cargando, setCargando] = useState(false);
    const [mensajeOk, setMensajeOk] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const recargar = async (qOverride?: string) => {
        const q = qOverride ?? busqueda;
        setCargando(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (q.trim()) params.set("q", q.trim());
            const res = await fetch(`/api/admin/participantes?${params.toString()}`);
            const data = await res.json();
            if (res.ok) {
                setParticipantes(data.participantes);
                setProgresos(data.progresos);
            }
        } catch {
            setError("Error al actualizar la lista.");
        } finally {
            setCargando(false);
        }
    };

    const toggleBloqueo = async (p: ParticipanteAdminRow) => {
        const accionTxt = p.bloqueado ? "desbloquear" : "bloquear";
        const ok = window.confirm(
            `¿Seguro que deseas ${accionTxt} al DNI ${p.dni} (${p.nombres} ${p.apellidos})?`
        );
        if (!ok) return;

        setMensajeOk(null);
        setError(null);
        const res = await fetch("/api/admin/participantes", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                accion: "TOGGLE_BLOQUEO",
                participanteId: p.id,
                bloqueado: !p.bloqueado,
            }),
        });
        const data = await res.json();
        if (!res.ok) {
            setError(data.error || "No se pudo actualizar el estado.");
            return;
        }
        setMensajeOk(data.mensaje);
        await recargar();
    };

    const toggleEntregaReferido = async (pr: ProgresoReferidoAdminRow) => {
        setMensajeOk(null);
        setError(null);
        const res = await fetch("/api/admin/participantes", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                accion: "ENTREGAR_PREMIO_REFERIDO",
                progresoId: pr.id,
                entregado: !pr.premioEntregado,
            }),
        });
        const data = await res.json();
        if (!res.ok) {
            setError(data.error || "No se pudo actualizar la entrega.");
            return;
        }
        setMensajeOk(data.mensaje);
        await recargar();
    };

    const abrirWhatsappMeta = (pr: ProgresoReferidoAdminRow) => {
        const mensaje = construirMensajeWhatsapp(plantillaMsgReferidoMeta, {
            nombre: `${pr.participante.nombres} ${pr.participante.apellidos}`,
            premio: pr.premio.titulo,
            premioReferido:
                pr.premio.premioAutomaticoReferido || "tu premio automático",
        });
        const url = construirUrlWhatsapp(pr.participante.whatsapp, mensaje);
        if (url) {
            window.open(url, "_blank", "noopener,noreferrer");
        }
    };

    const progresosFiltrados = progresos.filter((pr) => {
        if (soloMetasCumplidas && !pr.metaAlcanzada) return false;
        const q = busqueda.trim().toLowerCase();
        if (!q) return true;
        return (
            pr.participante.dni.toLowerCase().includes(q) ||
            pr.participante.nombres.toLowerCase().includes(q) ||
            pr.participante.apellidos.toLowerCase().includes(q) ||
            pr.participante.codigoPersonal.toLowerCase().includes(q) ||
            pr.premio.titulo.toLowerCase().includes(q)
        );
    });

    const totalMetasCumplidas = progresos.filter((p) => p.metaAlcanzada).length;

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white">
                        Participantes y Control de Referidos
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Consulta el directorio registrado por DNI y haz seguimiento a las
                        metas de referidos (premios automáticos sin sorteo).
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => recargar()}
                    disabled={cargando}
                    className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                >
                    <RefreshCw className={`h-4 w-4 ${cargando ? "animate-spin" : ""}`} />
                    Actualizar
                </button>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => setPestana("PARTICIPANTES")}
                    style={
                        pestana === "PARTICIPANTES"
                            ? { backgroundColor: colorPrimario }
                            : undefined
                    }
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${pestana === "PARTICIPANTES"
                            ? "text-slate-950"
                            : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white"
                        }`}
                >
                    <Users className="h-4 w-4" />
                    Directorio por DNI ({participantes.length})
                </button>

                <button
                    type="button"
                    onClick={() => setPestana("REFERIDOS")}
                    style={
                        pestana === "REFERIDOS"
                            ? { backgroundColor: colorPrimario }
                            : undefined
                    }
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${pestana === "REFERIDOS"
                            ? "text-slate-950"
                            : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white"
                        }`}
                >
                    <Gift className="h-4 w-4" />
                    Metas de Referidos ({totalMetasCumplidas} cumplidas)
                </button>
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

            {/* Buscador */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1 max-w-lg">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") recargar();
                        }}
                        placeholder="Buscar por DNI, nombre, WhatsApp o código (ES198)..."
                        className="w-full rounded-xl border border-slate-800 bg-slate-900/70 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-amber-400"
                    />
                </div>

                <button
                    type="button"
                    onClick={() => recargar()}
                    className="rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-700"
                >
                    Buscar
                </button>

                {pestana === "REFERIDOS" && (
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs font-semibold text-slate-200">
                        <input
                            type="checkbox"
                            checked={soloMetasCumplidas}
                            onChange={(e) => setSoloMetasCumplidas(e.target.checked)}
                            className="h-4 w-4 accent-emerald-400"
                        />
                        Solo quienes alcanzaron la meta
                    </label>
                )}
            </div>

            {/* TABLA PARTICIPANTES */}
            {pestana === "PARTICIPANTES" && (
                <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/50">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                                <tr>
                                    <th className="px-4 py-3.5">Participante</th>
                                    <th className="px-4 py-3.5">DNI / WhatsApp</th>
                                    <th className="px-4 py-3.5">Código Personal</th>
                                    <th className="px-4 py-3.5">Tickets</th>
                                    <th className="px-4 py-3.5">Referidos</th>
                                    <th className="px-4 py-3.5">Estado</th>
                                    <th className="px-4 py-3.5 text-right">Control</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/70">
                                {participantes.map((p) => (
                                    <tr key={p.id} className="hover:bg-slate-900/80">
                                        <td className="px-4 py-3.5 font-bold text-white">
                                            {p.nombres} {p.apellidos}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-xs text-slate-300">
                                            <p>DNI: {p.dni}</p>
                                            <p className="text-emerald-400">{p.whatsapp}</p>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span className="rounded-lg bg-slate-950 px-2.5 py-1 font-mono text-xs font-black text-amber-300 border border-slate-800">
                                                {p.codigoPersonal}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 font-bold text-slate-200">
                                            {p.ticketsCount}
                                        </td>
                                        <td className="px-4 py-3.5 font-bold text-emerald-300">
                                            {p.referidosAprobadosCount}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            {p.bloqueado ? (
                                                <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-bold text-red-300">
                                                    Bloqueado
                                                </span>
                                            ) : (
                                                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                                                    Activo
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 text-right">
                                            <button
                                                type="button"
                                                onClick={() => toggleBloqueo(p)}
                                                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${p.bloqueado
                                                        ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                                                        : "border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                                                    }`}
                                            >
                                                {p.bloqueado ? (
                                                    <>
                                                        <ShieldCheck className="h-3.5 w-3.5" />
                                                        Desbloquear
                                                    </>
                                                ) : (
                                                    <>
                                                        <ShieldBan className="h-3.5 w-3.5" />
                                                        Bloquear
                                                    </>
                                                )}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TABLA PROGRESO DE REFERIDOS */}
            {pestana === "REFERIDOS" && (
                <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/50">
                    {progresosFiltrados.length === 0 ? (
                        <div className="p-12 text-center text-xs text-slate-400">
                            No hay registros de referidos con este filtro.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3.5">Referidor</th>
                                        <th className="px-4 py-3.5">Premio / Regla</th>
                                        <th className="px-4 py-3.5">Avance Validado</th>
                                        <th className="px-4 py-3.5">Estado Meta</th>
                                        <th className="px-4 py-3.5 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/70">
                                    {progresosFiltrados.map((pr) => (
                                        <tr key={pr.id} className="hover:bg-slate-900/80">
                                            <td className="px-4 py-3.5">
                                                <p className="font-bold text-white">
                                                    {pr.participante.nombres} {pr.participante.apellidos}
                                                </p>
                                                <p className="font-mono text-xs text-slate-400">
                                                    DNI: {pr.participante.dni} • Cód:{" "}
                                                    <strong className="text-amber-300">
                                                        {pr.participante.codigoPersonal}
                                                    </strong>
                                                </p>
                                            </td>

                                            <td className="px-4 py-3.5">
                                                <p className="font-semibold text-slate-200">
                                                    {pr.premio.titulo}
                                                </p>
                                                {pr.premio.premioAutomaticoReferido && (
                                                    <p className="text-xs text-emerald-300">
                                                        Premio: {pr.premio.premioAutomaticoReferido}
                                                    </p>
                                                )}
                                            </td>

                                            <td className="px-4 py-3.5 font-mono text-sm font-black text-white">
                                                {pr.cantidadReferidos} / {pr.premio.metaReferidos}{" "}
                                                <span className="font-sans text-[11px] font-normal text-slate-400">
                                                    referidos
                                                </span>
                                            </td>

                                            <td className="px-4 py-3.5">
                                                {pr.metaAlcanzada ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-extrabold text-emerald-300">
                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                        Meta cumplida ({pr.metasCompletadas}x)
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] text-slate-400">
                                                        En progreso
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-4 py-3.5 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {pr.metaAlcanzada && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => abrirWhatsappMeta(pr)}
                                                                className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                                                            >
                                                                <MessageCircle className="h-3.5 w-3.5" />
                                                                Avisar
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => toggleEntregaReferido(pr)}
                                                                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${pr.premioEntregado
                                                                        ? "bg-emerald-500 text-slate-950"
                                                                        : "border border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                                                                    }`}
                                                            >
                                                                {pr.premioEntregado
                                                                    ? "Entregado ✓"
                                                                    : "Marcar Entregado"}
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}