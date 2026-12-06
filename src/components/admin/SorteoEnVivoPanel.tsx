"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Sparkles,
    Trophy,
    Play,
    Users,
    Ticket,
    MessageCircle,
    CheckCircle2,
    AlertCircle,
    Loader2,
    Maximize2,
    Minimize2,
} from "lucide-react";
import { construirUrlWhatsapp } from "@/lib/whatsapp-helper";

export interface PremioSorteoOption {
    id: string;
    titulo: string;
    serieTicket: string;
    imagenPrincipalUrl: string;
    usaReferidos: boolean;
    sorteoExtraReferidos: boolean;
    premioSorteoReferidos: string | null;
    ticketsVigentes: number;
    referidoresElegibles: number;
}

export interface HistorialGanadorItem {
    id: string;
    sorteoId: string;
    sorteoTitulo: string;
    tipo: "GENERAL" | "REFERIDOS";
    premioTitulo: string;
    puesto: number;
    descripcionPremio: string | null;
    entregado: boolean;
    ticketCodigo: string | null;
    fechaEjecucion: string;
    totalParticipantes: number;
    participante: {
        id: string;
        dni: string;
        nombres: string;
        apellidos: string;
        whatsapp: string;
        codigoPersonal: string;
    };
}

interface SorteoEnVivoPanelProps {
    premios: PremioSorteoOption[];
    historialInicial: HistorialGanadorItem[];
    empresa: {
        nombreComercial: string;
        logoPrincipalUrl: string | null;
        colorPrimario: string;
    };
}

interface MuestraItem {
    etiqueta: string;
    nombre: string;
}

function formatearFechaHora(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(iso));
}

export default function SorteoEnVivoPanel({
    premios,
    historialInicial,
    empresa,
}: SorteoEnVivoPanelProps) {
    const [premioId, setPremioId] = useState(premios[0]?.id || "");
    const [tipo, setTipo] = useState<"GENERAL" | "REFERIDOS">("GENERAL");
    const [puesto, setPuesto] = useState(1);
    const [descripcionPremio, setDescripcionPremio] = useState("");
    const [excluirGanadoresPrevios, setExcluirGanadoresPrevios] = useState(true);
    const [marcarComoSorteado, setMarcarComoSorteado] = useState(false);

    const [muestra, setMuestra] = useState<MuestraItem[]>([]);
    const [totalElegibles, setTotalElegibles] = useState(0);
    const [cargandoMuestra, setCargandoMuestra] = useState(false);

    const [girando, setGirando] = useState(false);
    const [visorActual, setVisorActual] = useState<MuestraItem>({
        etiqueta: "0000-00000",
        nombre: "LISTO PARA INICIAR EL SORTEO",
    });
    const [ganadorRevelado, setGanadorRevelado] =
        useState<HistorialGanadorItem | null>(null);
    const [modoEscenario, setModoEscenario] = useState(false);

    const [historial, setHistorial] =
        useState<HistorialGanadorItem[]>(historialInicial);
    const [error, setError] = useState<string | null>(null);

    const premioActual = premios.find((p) => p.id === premioId) || null;

    useEffect(() => {
        if (!premioId) return;
        let cancelado = false;

        const cargarMuestra = async () => {
            setCargandoMuestra(true);
            try {
                const res = await fetch(
                    `/api/admin/sorteo?premioId=${encodeURIComponent(premioId)}&tipo=${tipo}`
                );
                const data = await res.json();
                if (!cancelado && res.ok) {
                    setMuestra(data.muestra || []);
                    setTotalElegibles(data.totalElegibles || 0);
                }
            } catch {
                // Silencioso
            } finally {
                if (!cancelado) setCargandoMuestra(false);
            }
        };

        cargarMuestra();
        return () => {
            cancelado = true;
        };
    }, [premioId, tipo]);

    const ejecutarSorteo = async () => {
        if (!premioActual) return;
        setError(null);
        setGanadorRevelado(null);
        setGirando(true);

        try {
            // 1. Llamar al servidor (aleatoriedad real con crypto.randomInt)
            const res = await fetch("/api/admin/sorteo", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    premioId: premioActual.id,
                    tipo,
                    titulo: `Sorteo ${tipo === "REFERIDOS" ? "Referidos" : "Oficial"} - ${premioActual.titulo}`,
                    puesto,
                    descripcionPremio:
                        descripcionPremio.trim() ||
                        (tipo === "REFERIDOS"
                            ? premioActual.premioSorteoReferidos || premioActual.titulo
                            : premioActual.titulo),
                    excluirGanadoresPrevios,
                    marcarPremioComoSorteado: marcarComoSorteado,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                setGirando(false);
                setError(data.error || "No se pudo realizar el sorteo.");
                return;
            }

            const poolAnimacion: MuestraItem[] =
                muestra.length > 0
                    ? muestra
                    : [
                        { etiqueta: `${premioActual.serieTicket}-00001`, nombre: "VERIFICANDO..." },
                        { etiqueta: `${premioActual.serieTicket}-00042`, nombre: "MEZCLANDO TICKETS..." },
                        { etiqueta: `${premioActual.serieTicket}-00108`, nombre: "SELECCIONANDO..." },
                    ];

            // 2. Animación dramática con desaceleración progresiva (~4.6 segundos)
            const pasosTotales = 38;
            for (let i = 0; i < pasosTotales; i++) {
                const itemAzar =
                    poolAnimacion[Math.floor(Math.random() * poolAnimacion.length)];
                setVisorActual(itemAzar);

                // Aceleración rápida al inicio y frenado suave al final
                const progreso = i / pasosTotales;
                const esperaMs = Math.round(55 + Math.pow(progreso, 2.6) * 280);
                await new Promise((resolve) => setTimeout(resolve, esperaMs));
            }

            const ganadorServer = data.sorteo.ganador;
            const nuevoHistorial: HistorialGanadorItem = {
                id: ganadorServer.id,
                sorteoId: data.sorteo.id,
                sorteoTitulo: data.sorteo.titulo,
                tipo: data.sorteo.tipo,
                premioTitulo: data.sorteo.premioTitulo,
                puesto: ganadorServer.puesto,
                descripcionPremio: ganadorServer.descripcionPremio,
                entregado: ganadorServer.entregado,
                ticketCodigo: ganadorServer.ticketCodigo,
                fechaEjecucion: data.sorteo.fechaEjecucion,
                totalParticipantes: data.sorteo.totalParticipantes,
                participante: ganadorServer.participante,
            };

            setVisorActual({
                etiqueta:
                    nuevoHistorial.ticketCodigo ||
                    nuevoHistorial.participante.codigoPersonal,
                nombre: `${nuevoHistorial.participante.nombres} ${nuevoHistorial.participante.apellidos}`,
            });

            setGanadorRevelado(nuevoHistorial);
            setHistorial((prev) => [nuevoHistorial, ...prev]);
            setPuesto((prev) => prev + 1);
        } catch {
            setError("Error de conexión al ejecutar el sorteo.");
        } finally {
            setGirando(false);
        }
    };

    const toggleEntregadoGanador = async (item: HistorialGanadorItem) => {
        const res = await fetch("/api/admin/sorteo", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ganadorId: item.id,
                entregado: !item.entregado,
            }),
        });

        if (res.ok) {
            setHistorial((prev) =>
                prev.map((g) =>
                    g.id === item.id ? { ...g, entregado: !g.entregado } : g
                )
            );
            if (ganadorRevelado?.id === item.id) {
                setGanadorRevelado({ ...ganadorRevelado, entregado: !item.entregado });
            }
        }
    };

    const contactarGanadorWhatsapp = (item: HistorialGanadorItem) => {
        const nombre = `${item.participante.nombres} ${item.participante.apellidos}`;
        const codigoTxt = item.ticketCodigo
            ? ` con el ticket ${item.ticketCodigo}`
            : ` (código ${item.participante.codigoPersonal})`;
        const mensaje = `¡FELICIDADES ${nombre}! Resultaste GANADOR del puesto #${item.puesto} en el sorteo "${item.premioTitulo}"${codigoTxt}. Comunícate con nosotros para coordinar la entrega de tu premio.`;
        const url = construirUrlWhatsapp(item.participante.whatsapp, mensaje);
        if (url) {
            window.open(url, "_blank", "noopener,noreferrer");
        }
    };

    return (
        <div
            className={
                modoEscenario
                    ? "fixed inset-0 z-50 overflow-y-auto bg-[#050811] p-4 sm:p-8"
                    : "mx-auto max-w-7xl space-y-6"
            }
        >
            {/* Cabecera */}
            <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                    {empresa.logoPrincipalUrl && (
                        <img
                            src={empresa.logoPrincipalUrl}
                            alt={empresa.nombreComercial}
                            className="h-10 w-auto object-contain"
                        />
                    )}
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-black text-white">
                            <Sparkles
                                className="h-6 w-6"
                                style={{ color: empresa.colorPrimario }}
                            />
                            Módulo de Sorteo en Vivo
                        </h1>
                        <p className="text-xs text-slate-400">
                            Selección aleatoria criptográfica sobre tickets aprobados o
                            referidores con meta cumplida.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setModoEscenario((prev) => !prev)}
                    className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                    {modoEscenario ? (
                        <>
                            <Minimize2 className="h-4 w-4" />
                            Salir de pantalla completa
                        </>
                    ) : (
                        <>
                            <Maximize2 className="h-4 w-4" />
                            Modo Escenario / Transmisión
                        </>
                    )}
                </button>
            </div>

            {error && (
                <div className="mx-auto flex max-w-7xl items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                </div>
            )}

            {/* ESCENARIO PRINCIPAL */}
            <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-12">
                {/* Panel de configuración del giro */}
                <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-4">
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-300">
                        Configurar Sorteo
                    </h2>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-400">
                            Premio a sortear
                        </label>
                        <select
                            disabled={girando}
                            value={premioId}
                            onChange={(e) => {
                                setPremioId(e.target.value);
                                setGanadorRevelado(null);
                            }}
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                        >
                            {premios.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.titulo} ({p.ticketsVigentes} tk)
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-400">
                            Bolillero / Participantes
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                disabled={girando}
                                onClick={() => setTipo("GENERAL")}
                                style={
                                    tipo === "GENERAL"
                                        ? { backgroundColor: empresa.colorPrimario }
                                        : undefined
                                }
                                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${tipo === "GENERAL"
                                        ? "text-slate-950"
                                        : "border border-slate-700 bg-slate-950 text-slate-300"
                                    }`}
                            >
                                <Ticket className="h-3.5 w-3.5" />
                                Tickets ({premioActual?.ticketsVigentes ?? 0})
                            </button>

                            <button
                                type="button"
                                disabled={girando || !premioActual?.usaReferidos}
                                onClick={() => setTipo("REFERIDOS")}
                                style={
                                    tipo === "REFERIDOS"
                                        ? { backgroundColor: empresa.colorPrimario }
                                        : undefined
                                }
                                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition disabled:opacity-40 ${tipo === "REFERIDOS"
                                        ? "text-slate-950"
                                        : "border border-slate-700 bg-slate-950 text-slate-300"
                                    }`}
                            >
                                <Users className="h-3.5 w-3.5" />
                                Referidos ({premioActual?.referidoresElegibles ?? 0})
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-400">
                                Puesto #
                            </label>
                            <input
                                type="number"
                                min={1}
                                disabled={girando}
                                value={puesto}
                                onChange={(e) => setPuesto(Math.max(1, Number(e.target.value)))}
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-white"
                            />
                        </div>

                        <div className="col-span-2 space-y-1">
                            <label className="text-xs font-semibold text-slate-400">
                                Premio de este puesto
                            </label>
                            <input
                                type="text"
                                disabled={girando}
                                value={descripcionPremio}
                                onChange={(e) => setDescripcionPremio(e.target.value)}
                                placeholder={premioActual?.titulo || "Premio principal"}
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                            />
                        </div>
                    </div>

                    <div className="space-y-2 pt-1">
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                            <input
                                type="checkbox"
                                checked={excluirGanadoresPrevios}
                                onChange={(e) => setExcluirGanadoresPrevios(e.target.checked)}
                                className="h-4 w-4 accent-amber-400"
                            />
                            No repetir ganadores anteriores de este premio
                        </label>

                        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                            <input
                                type="checkbox"
                                checked={marcarComoSorteado}
                                onChange={(e) => setMarcarComoSorteado(e.target.checked)}
                                className="h-4 w-4 accent-amber-400"
                            />
                            Cambiar estado del premio a SORTEADO al terminar
                        </label>
                    </div>

                    <button
                        type="button"
                        disabled={girando || !premioActual || totalElegibles === 0}
                        onClick={ejecutarSorteo}
                        style={{ backgroundColor: empresa.colorPrimario }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-black uppercase tracking-wide text-slate-950 shadow-xl transition hover:brightness-110 disabled:opacity-50"
                    >
                        {girando ? (
                            <>
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Sorteando...
                            </>
                        ) : (
                            <>
                                <Play className="h-5 w-5 fill-current" />
                                ¡Girar y Elegir Ganador!
                            </>
                        )}
                    </button>

                    <p className="text-center text-[11px] text-slate-400">
                        {cargandoMuestra
                            ? "Contando bolillas..."
                            : `${totalElegibles} ${tipo === "GENERAL" ? "tickets vigentes" : "referidores aptos"
                            } en el bolillero`}
                    </p>
                </div>

                {/* Tómbola / Pantalla Vistosa */}
                <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 via-slate-950 to-black p-8 text-center shadow-2xl lg:col-span-8">
                    {/* Halo de luz dinámico */}
                    <motion.div
                        animate={
                            girando
                                ? { scale: [1, 1.35, 1], opacity: [0.2, 0.45, 0.2] }
                                : ganadorRevelado
                                    ? { scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }
                                    : { opacity: 0.15 }
                        }
                        transition={{ duration: 1.4, repeat: Infinity }}
                        className="pointer-events-none absolute h-80 w-80 rounded-full blur-3xl"
                        style={{ backgroundColor: empresa.colorPrimario }}
                    />

                    {/* Premio actual */}
                    {premioActual && (
                        <div className="relative z-10 mb-6 flex flex-col items-center">
                            <img
                                src={premioActual.imagenPrincipalUrl}
                                alt={premioActual.titulo}
                                className="mb-3 h-28 w-auto object-contain drop-shadow-[0_12px_25px_rgba(0,0,0,0.8)]"
                            />
                            <span className="rounded-full border border-slate-700 bg-slate-900/90 px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-slate-200">
                                Puesto #{ganadorRevelado ? ganadorRevelado.puesto : puesto} •{" "}
                                {premioActual.titulo}
                            </span>
                        </div>
                    )}

                    {/* Visor digital de ticket / código */}
                    <div className="relative z-10 w-full max-w-2xl rounded-3xl border-2 border-slate-700/80 bg-slate-950/90 px-6 py-8 shadow-inner">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={`${visorActual.etiqueta}-${visorActual.nombre}`}
                                initial={{ opacity: 0.4, y: girando ? -14 : 8, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0.4, y: girando ? 14 : -8 }}
                                transition={{ duration: girando ? 0.05 : 0.35 }}
                                className="space-y-3"
                            >
                                <p
                                    className="font-mono text-4xl font-black tracking-widest sm:text-6xl"
                                    style={{ color: empresa.colorPrimario }}
                                >
                                    {visorActual.etiqueta}
                                </p>
                                <p className="text-lg font-extrabold uppercase tracking-wide text-white sm:text-2xl">
                                    {visorActual.nombre}
                                </p>
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Banner de celebración cuando se revela el ganador */}
                    {ganadorRevelado && !girando && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.85, y: 16 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            className="relative z-10 mt-6 w-full max-w-2xl space-y-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-5"
                        >
                            <div className="flex items-center justify-center gap-2 text-emerald-300">
                                <Trophy className="h-6 w-6" />
                                <span className="text-lg font-black uppercase tracking-wider">
                                    ¡TENEMOS GANADOR OFICIAL!
                                </span>
                            </div>

                            <p className="text-xs text-slate-200">
                                DNI:{" "}
                                <strong className="font-mono">
                                    {ganadorRevelado.participante.dni}
                                </strong>{" "}
                                • WhatsApp:{" "}
                                <strong className="font-mono text-emerald-300">
                                    {ganadorRevelado.participante.whatsapp}
                                </strong>{" "}
                                • Entre {ganadorRevelado.totalParticipantes} opciones
                            </p>

                            <div className="flex flex-wrap justify-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => contactarGanadorWhatsapp(ganadorRevelado)}
                                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                                >
                                    <MessageCircle className="h-4 w-4" />
                                    Felicitar por WhatsApp
                                </button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* HISTORIAL DE GANADORES */}
            {!modoEscenario && (
                <section className="mx-auto max-w-7xl space-y-3">
                    <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                        <Trophy
                            className="h-5 w-5"
                            style={{ color: empresa.colorPrimario }}
                        />
                        Historial Oficial de Ganadores ({historial.length})
                    </h2>

                    <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/50">
                        {historial.length === 0 ? (
                            <div className="p-10 text-center text-xs text-slate-400">
                                Todavía no se ha realizado ningún sorteo.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                                        <tr>
                                            <th className="px-4 py-3.5">Puesto / Fecha</th>
                                            <th className="px-4 py-3.5">Ganador (DNI)</th>
                                            <th className="px-4 py-3.5">Ticket / Modalidad</th>
                                            <th className="px-4 py-3.5">Premio</th>
                                            <th className="px-4 py-3.5 text-right">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/70">
                                        {historial.map((g) => (
                                            <tr key={g.id} className="hover:bg-slate-900/80">
                                                <td className="px-4 py-3.5">
                                                    <span className="rounded-lg bg-amber-500/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-300">
                                                        Puesto #{g.puesto}
                                                    </span>
                                                    <p className="mt-1 text-[11px] text-slate-400">
                                                        {formatearFechaHora(g.fechaEjecucion)}
                                                    </p>
                                                </td>

                                                <td className="px-4 py-3.5">
                                                    <p className="font-bold text-white">
                                                        {g.participante.nombres} {g.participante.apellidos}
                                                    </p>
                                                    <p className="font-mono text-xs text-slate-400">
                                                        DNI: {g.participante.dni} • {g.participante.whatsapp}
                                                    </p>
                                                </td>

                                                <td className="px-4 py-3.5">
                                                    <span className="rounded-lg bg-slate-950 px-2.5 py-1 font-mono text-xs font-black text-amber-300">
                                                        {g.ticketCodigo || g.participante.codigoPersonal}
                                                    </span>
                                                    <p className="mt-1 text-[10px] uppercase text-slate-400">
                                                        {g.tipo === "GENERAL"
                                                            ? "Sorteo General"
                                                            : "Sorteo Referidos"}
                                                    </p>
                                                </td>

                                                <td className="px-4 py-3.5 text-xs font-semibold text-slate-200">
                                                    {g.descripcionPremio || g.premioTitulo}
                                                </td>

                                                <td className="px-4 py-3.5 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => contactarGanadorWhatsapp(g)}
                                                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                                                        >
                                                            <MessageCircle className="h-3.5 w-3.5" />
                                                            WhatsApp
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => toggleEntregadoGanador(g)}
                                                            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${g.entregado
                                                                    ? "bg-emerald-500 text-slate-950"
                                                                    : "border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                                                                }`}
                                                        >
                                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                                            {g.entregado ? "Entregado" : "Pendiente"}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </section>
            )}
        </div>
    );
}