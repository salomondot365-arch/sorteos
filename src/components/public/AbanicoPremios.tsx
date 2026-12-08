"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import type { TipoAnimacion } from "@prisma/client";
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    Sparkles,
    Ticket,
    Users,
    TrendingDown,
    ArrowUpRight,
    Hand,
} from "lucide-react";
import AnimacionImagen from "@/components/public/AnimacionImagen";

export interface PremioAbanicoItem {
    id: string;
    slug: string;
    titulo: string;
    subtitulo?: string | null;
    imagenPrincipalUrl: string;
    animacionImagen?: TipoAnimacion;
    esDePago: boolean;
    precioTicket: number;
    fechaSorteo: string;
    serieTicket?: string;
    destacado?: boolean;
    usaReferidos?: boolean;
    usaEscalaPrecios?: boolean;
    precioMinimoTicket?: number;
}

interface AbanicoPremiosProps {
    premios: PremioAbanicoItem[];
    colorPrimario: string;
}

function calcularTextoDiasFaltantes(
    fechaIso: string,
    ahoraMs: number | null
): { etiqueta: string; urgente: boolean } {
    if (ahoraMs === null) {
        return { etiqueta: "Sorteo activo", urgente: false };
    }

    const objetivoMs = new Date(fechaIso).getTime();
    const diffMs = objetivoMs - ahoraMs;

    if (diffMs <= 0) {
        return { etiqueta: "¡Sorteo hoy!", urgente: true };
    }

    const dias = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const horas = Math.floor((diffMs / (1000 * 60 * 60)) % 24);

    if (dias === 0) {
        return {
            etiqueta: horas <= 1 ? "¡Falta menos de 1h!" : `¡Faltan ${horas}h!`,
            urgente: true,
        };
    }

    if (dias === 1) {
        return { etiqueta: "Falta 1 día", urgente: true };
    }

    return { etiqueta: `Faltan ${dias} días`, urgente: dias <= 3 };
}

function obtenerOffsetCircular(
    indice: number,
    activo: number,
    total: number
): number {
    if (total <= 1) return 0;
    if (total === 2) {
        return indice === activo ? 0 : 1;
    }

    let diff = indice - activo;
    const mitad = Math.floor(total / 2);

    if (diff > mitad) diff -= total;
    if (diff < -mitad) diff += total;

    return diff;
}

export default function AbanicoPremios({
    premios,
    colorPrimario,
}: AbanicoPremiosProps) {
    const router = useRouter();

    const [indiceActivo, setIndiceActivo] = useState(0);
    const [cartaAbriendoId, setCartaAbriendoId] = useState<string | null>(null);
    const [ahoraMs, setAhoraMs] = useState<number | null>(null);
    const [esMovil, setEsMovil] = useState(false);

    const touchStartX = useRef<number | null>(null);
    const touchEndX = useRef<number | null>(null);

    useEffect(() => {
        setAhoraMs(Date.now());
        const intervalo = setInterval(() => setAhoraMs(Date.now()), 60000);
        return () => clearInterval(intervalo);
    }, []);

    useEffect(() => {
        const actualizarViewport = () => {
            setEsMovil(window.innerWidth < 640);
        };
        actualizarViewport();
        window.addEventListener("resize", actualizarViewport);
        return () => window.removeEventListener("resize", actualizarViewport);
    }, []);

    const total = premios.length;
    const indiceSeguro = total > 0 ? indiceActivo % total : 0;
    const premioCentral = premios[indiceSeguro] || null;

    useEffect(() => {
        if (premioCentral) {
            router.prefetch(`/premios/${premioCentral.slug}`);
        }
    }, [premioCentral, router]);

    if (total === 0 || !premioCentral) {
        return null;
    }

    const irAnterior = () => {
        if (cartaAbriendoId || total <= 1) return;
        setIndiceActivo((prev) => (prev - 1 + total) % total);
    };

    const irSiguiente = () => {
        if (cartaAbriendoId || total <= 1) return;
        setIndiceActivo((prev) => (prev + 1) % total);
    };

    const abrirPremioConAnimacion = (premio: PremioAbanicoItem) => {
        if (cartaAbriendoId) return;
        setCartaAbriendoId(premio.id);
        setTimeout(() => {
            router.push(`/premios/${premio.slug}`);
        }, 440);
    };

    const handleClickCarta = (premio: PremioAbanicoItem, idx: number) => {
        if (cartaAbriendoId) return;
        if (idx !== indiceSeguro) {
            setIndiceActivo(idx);
            return;
        }
        abrirPremioConAnimacion(premio);
    };

    const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        touchEndX.current = null;
    };

    const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
        touchEndX.current = e.touches[0]?.clientX ?? null;
    };

    const handleTouchEnd = () => {
        if (touchStartX.current === null || touchEndX.current === null) return;
        const distancia = touchStartX.current - touchEndX.current;
        if (Math.abs(distancia) > 42) {
            if (distancia > 0) {
                irSiguiente();
            } else {
                irAnterior();
            }
        }
        touchStartX.current = null;
        touchEndX.current = null;
    };

    const infoTiempoCentral = calcularTextoDiasFaltantes(
        premioCentral.fechaSorteo,
        ahoraMs
    );

    return (
        <section className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-slate-950 via-[#0b1120] to-[#090d16] pb-12 pt-8 sm:pb-14 sm:pt-10">
            {/* Halo de luz detrás del abanico */}
            <div
                className="pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-[110px] sm:h-[440px] sm:w-[440px]"
                style={{ backgroundColor: colorPrimario }}
            />

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* Encabezado compacto del abanico */}
                <div className="mb-4 flex flex-col items-center text-center sm:mb-6">
                    <span
                        className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-widest"
                        style={{
                            borderColor: `${colorPrimario}55`,
                            backgroundColor: `${colorPrimario}18`,
                            color: colorPrimario,
                        }}
                    >
                        <Sparkles className="h-3.5 w-3.5" />
                        Elige tu carta y participa al instante
                    </span>

                    <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                        <Hand className="h-3.5 w-3.5 text-slate-500" />
                        Desliza o usa las flechas para explorar • Toca la carta al frente
                        para entrar
                    </p>
                </div>

                {/* Escenario del Abanico de Cartas */}
                <div
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="relative mx-auto flex h-[395px] w-full max-w-4xl select-none items-center justify-center sm:h-[455px]"
                    style={{ perspective: "1200px" }}
                >
                    {/* Botón Izquierda */}
                    {total > 1 && (
                        <button
                            type="button"
                            onClick={irAnterior}
                            disabled={Boolean(cartaAbriendoId)}
                            aria-label="Premio anterior"
                            className="absolute left-0 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-950/90 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:border-amber-400 disabled:opacity-40 sm:left-2 sm:h-12 sm:w-12"
                        >
                            <ChevronLeft className="h-6 w-6" />
                        </button>
                    )}

                    {/* Cartas en arco */}
                    <div className="relative flex h-full w-full items-center justify-center">
                        {premios.map((premio, idx) => {
                            const offset = obtenerOffsetCircular(idx, indiceSeguro, total);
                            const absOffset = Math.abs(offset);
                            const visible = absOffset <= 2;
                            const esCentral = offset === 0;
                            const estaAbriendoEsta = cartaAbriendoId === premio.id;
                            const otraAbriendo =
                                Boolean(cartaAbriendoId) && !estaAbriendoEsta;

                            const pasoX = esMovil ? 68 : 118;
                            const xBase =
                                offset === 0
                                    ? 0
                                    : Math.sign(offset) *
                                    (absOffset === 1 ? pasoX : pasoX * 1.82);
                            const yBase =
                                absOffset === 0 ? -12 : absOffset === 1 ? 16 : 48;
                            const rotacionBase = offset * (esMovil ? 9 : 11);
                            const escalaBase =
                                absOffset === 0 ? 1 : absOffset === 1 ? 0.89 : 0.78;
                            const zIndex = estaAbriendoEsta ? 50 : 30 - absOffset * 10;

                            const infoTiempo = calcularTextoDiasFaltantes(
                                premio.fechaSorteo,
                                ahoraMs
                            );

                            const precioMostrar =
                                premio.esDePago &&
                                    premio.usaEscalaPrecios &&
                                    premio.precioMinimoTicket &&
                                    premio.precioMinimoTicket > 0 &&
                                    premio.precioMinimoTicket < premio.precioTicket
                                    ? `Desde S/ ${premio.precioMinimoTicket.toFixed(0)}`
                                    : premio.esDePago
                                        ? `S/ ${premio.precioTicket.toFixed(2)}`
                                        : "GRATIS";

                            return (
                                <motion.div
                                    key={premio.id}
                                    initial={false}
                                    animate={
                                        estaAbriendoEsta
                                            ? {
                                                x: 0,
                                                y: -28,
                                                rotate: 0,
                                                scale: esMovil ? 1.14 : 1.24,
                                                opacity: 1,
                                            }
                                            : otraAbriendo
                                                ? {
                                                    x: xBase * 1.35,
                                                    y: yBase + 30,
                                                    rotate: rotacionBase * 1.4,
                                                    scale: 0.72,
                                                    opacity: 0,
                                                }
                                                : visible
                                                    ? {
                                                        x: xBase,
                                                        y: yBase,
                                                        rotate: rotacionBase,
                                                        scale: escalaBase,
                                                        opacity:
                                                            absOffset === 0 ? 1 : absOffset === 1 ? 0.92 : 0.72,
                                                    }
                                                    : {
                                                        x: Math.sign(offset || 1) * (pasoX * 2.3),
                                                        y: 72,
                                                        rotate: Math.sign(offset || 1) * 26,
                                                        scale: 0.65,
                                                        opacity: 0,
                                                    }
                                    }
                                    whileHover={
                                        visible && !cartaAbriendoId
                                            ? {
                                                y: esCentral ? -22 : yBase - 14,
                                                scale: esCentral ? 1.04 : escalaBase + 0.04,
                                            }
                                            : undefined
                                    }
                                    transition={{
                                        type: "spring",
                                        stiffness: estaAbriendoEsta ? 240 : 280,
                                        damping: estaAbriendoEsta ? 22 : 26,
                                    }}
                                    onClick={() => visible && handleClickCarta(premio, idx)}
                                    style={{
                                        zIndex,
                                        pointerEvents: visible ? "auto" : "none",
                                        transformOrigin: "center bottom",
                                    }}
                                    className="absolute w-[238px] cursor-pointer sm:w-[272px]"
                                >
                                    <div
                                        className={`relative flex h-[345px] flex-col justify-between overflow-hidden rounded-[26px] border-2 bg-gradient-to-b from-slate-900 via-slate-950 to-[#060911] p-3.5 shadow-[0_24px_55px_rgba(0,0,0,0.75)] transition-colors sm:h-[390px] sm:p-4 ${esCentral || estaAbriendoEsta
                                                ? "ring-4 ring-amber-400/20"
                                                : "border-slate-700/80"
                                            }`}
                                        style={
                                            esCentral || estaAbriendoEsta
                                                ? { borderColor: colorPrimario }
                                                : undefined
                                        }
                                    >
                                        <div className="pointer-events-none absolute inset-2 rounded-[20px] border border-white/10" />

                                        {/* Esquina superior + días faltantes */}
                                        <div className="relative z-10 flex items-start justify-between gap-2">
                                            <div className="flex flex-col items-start">
                                                <span
                                                    className="font-mono text-xs font-black tracking-wider"
                                                    style={{ color: colorPrimario }}
                                                >
                                                    #{String(idx + 1).padStart(2, "0")}
                                                </span>
                                                {premio.serieTicket && (
                                                    <span className="font-mono text-[10px] font-semibold text-slate-400">
                                                        {premio.serieTicket}
                                                    </span>
                                                )}
                                            </div>

                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${infoTiempo.urgente
                                                        ? "border border-red-500/40 bg-red-500/20 text-red-300"
                                                        : "border border-slate-700 bg-slate-800/90 text-slate-200"
                                                    }`}
                                            >
                                                <Clock className="h-3 w-3 shrink-0" />
                                                {infoTiempo.etiqueta}
                                            </span>
                                        </div>

                                        {/* Imagen PNG del premio */}
                                        <div className="relative z-10 my-2 flex flex-1 items-center justify-center overflow-hidden px-1">
                                            <div
                                                className="pointer-events-none absolute h-32 w-32 rounded-full opacity-25 blur-2xl"
                                                style={{ backgroundColor: colorPrimario }}
                                            />
                                            <AnimacionImagen
                                                src={premio.imagenPrincipalUrl}
                                                alt={premio.titulo}
                                                animacion={
                                                    esCentral
                                                        ? premio.animacionImagen || "FLOTAR"
                                                        : "NINGUNA"
                                                }
                                                className="relative z-10 max-h-40 w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)] sm:max-h-48"
                                            />
                                        </div>

                                        {/* Datos inferiores */}
                                        <div className="relative z-10 space-y-2.5 border-t border-slate-800/90 pt-2.5 text-center">
                                            <h3 className="line-clamp-2 text-sm font-black uppercase leading-tight text-white sm:text-base">
                                                {premio.titulo}
                                            </h3>

                                            <div className="flex flex-wrap items-center justify-center gap-1.5">
                                                <span
                                                    className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black text-slate-950 shadow"
                                                    style={{
                                                        backgroundColor: premio.esDePago
                                                            ? colorPrimario
                                                            : "#34d399",
                                                    }}
                                                >
                                                    {premio.usaEscalaPrecios && premio.esDePago && (
                                                        <TrendingDown className="h-3 w-3" />
                                                    )}
                                                    {precioMostrar}
                                                </span>

                                                {premio.usaReferidos && (
                                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300">
                                                        <Users className="h-3 w-3" />
                                                        Referidos
                                                    </span>
                                                )}
                                            </div>

                                            <div
                                                className={`flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-extrabold transition ${esCentral
                                                        ? "bg-white/10 text-white"
                                                        : "text-slate-500"
                                                    }`}
                                            >
                                                <Ticket
                                                    className="h-3.5 w-3.5"
                                                    style={{
                                                        color: esCentral ? colorPrimario : undefined,
                                                    }}
                                                />
                                                <span>
                                                    {estaAbriendoEsta
                                                        ? "Abriendo premio..."
                                                        : esCentral
                                                            ? "Toca para participar"
                                                            : "Ver esta carta"}
                                                </span>
                                                {esCentral && !estaAbriendoEsta && (
                                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                                )}
                                            </div>
                                        </div>

                                        <AnimatePresence>
                                            {estaAbriendoEsta && (
                                                <motion.div
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0 }}
                                                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/35 backdrop-blur-[1px]"
                                                >
                                                    <div
                                                        className="rounded-2xl px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-950 shadow-2xl"
                                                        style={{ backgroundColor: colorPrimario }}
                                                    >
                                                        Ingresando...
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>

                    {/* Botón Derecha */}
                    {total > 1 && (
                        <button
                            type="button"
                            onClick={irSiguiente}
                            disabled={Boolean(cartaAbriendoId)}
                            aria-label="Siguiente premio"
                            className="absolute right-0 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-950/90 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:border-amber-400 disabled:opacity-40 sm:right-2 sm:h-12 sm:w-12"
                        >
                            <ChevronRight className="h-6 w-6" />
                        </button>
                    )}
                </div>

                {/* Puntos del mazo + CTA directo */}
                <div className="mt-4 flex flex-col items-center gap-3">
                    {total > 1 && (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            {premios.map((p, idx) => {
                                const activo = idx === indiceSeguro;
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => !cartaAbriendoId && setIndiceActivo(idx)}
                                        aria-label={`Ver ${p.titulo}`}
                                        style={
                                            activo ? { backgroundColor: colorPrimario } : undefined
                                        }
                                        className={`h-2.5 rounded-full transition-all ${activo
                                                ? "w-8 shadow"
                                                : "w-2.5 bg-slate-700 hover:bg-slate-500"
                                            }`}
                                    />
                                );
                            })}
                        </div>
                    )}

                    <button
                        type="button"
                        disabled={Boolean(cartaAbriendoId)}
                        onClick={() => abrirPremioConAnimacion(premioCentral)}
                        style={{ backgroundColor: colorPrimario }}
                        className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-xs font-black uppercase tracking-wider text-slate-950 shadow-xl transition hover:scale-[1.02] hover:brightness-110 disabled:opacity-60 sm:text-sm"
                    >
                        <Ticket className="h-4 w-4" />
                        Participar en {premioCentral.titulo} ({infoTiempoCentral.etiqueta})
                        <ArrowUpRight className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </section>
    );
}