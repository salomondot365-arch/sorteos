"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Sparkles,
    Search,
    Clock,
    ShieldCheck,
    Ticket,
    Gift,
} from "lucide-react";
import type {
    BannerPublicoDTO,
    ConfigPublicaDTO,
    PremioPublicoDTO,
} from "@/lib/config-publica";
import AnimacionImagen from "@/components/public/AnimacionImagen";
import ContadorRegresivo from "@/components/public/ContadorRegresivo";

interface HeroBannersProps {
    config: ConfigPublicaDTO;
    banners: BannerPublicoDTO[];
    proximoPremio: PremioPublicoDTO | null;
    premios?: PremioPublicoDTO[];
}

function obtenerEtiquetaDias(
    fechaIso: string,
    ahoraMs: number | null
): string {
    if (ahoraMs === null) return "Próximo sorteo";

    const diffMs = new Date(fechaIso).getTime() - ahoraMs;
    if (diffMs <= 0) return "¡Sorteo hoy!";

    const dias = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const horas = Math.floor((diffMs / (1000 * 60 * 60)) % 24);

    if (dias === 0) {
        return horas <= 1 ? "¡Falta menos de 1 hora!" : `¡Faltan ${horas} horas!`;
    }
    if (dias === 1) return "¡Falta solo 1 día!";
    return `Faltan ${dias} días para el sorteo`;
}

export default function HeroBanners({
    config,
    banners,
    proximoPremio,
    premios = [],
}: HeroBannersProps) {
    const [indice, setIndice] = useState(0);
    const [ahoraMs, setAhoraMs] = useState<number | null>(null);

    useEffect(() => {
        setAhoraMs(Date.now());
        const t = setInterval(() => setAhoraMs(Date.now()), 60000);
        return () => clearInterval(t);
    }, []);

    useEffect(() => {
        if (banners.length <= 1) return;
        const timer = setInterval(() => {
            setIndice((prev) => (prev + 1) % banners.length);
        }, 6500);
        return () => clearInterval(timer);
    }, [banners.length]);

    const bannerActual = banners.length > 0 ? banners[indice] : null;

    const premioVinculado =
        (bannerActual?.premioSlug
            ? premios.find((p) => p.slug === bannerActual.premioSlug)
            : null) || proximoPremio;

    const etiquetaDias = premioVinculado
        ? obtenerEtiquetaDias(premioVinculado.fechaSorteo, ahoraMs)
        : null;

    const irAnterior = () => {
        setIndice((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
    };

    const irSiguiente = () => {
        setIndice((prev) => (prev + 1) % banners.length);
    };

    return (
        <section className="relative overflow-hidden bg-gradient-to-b from-[#090d16] via-[#0e1526] to-[#090d16]">
            {/* Fusión suave superior e inferior con el fondo */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#090d16] to-transparent"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090d16] to-transparent"
            />

            {/* Iluminación ambiental combinada con el fondo */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-15 blur-[130px]"
                style={{ backgroundColor: config.colorPrimario }}
            />

            <div className="relative z-10 mx-auto max-w-7xl space-y-14 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                {/* Bloque de Banners fusionados con el fondo */}
                {bannerActual && (
                    <div className="grid items-center gap-10 lg:grid-cols-12">
                        {/* Imagen PNG limpia protagonista combinada con el fondo */}
                        <div className="relative order-1 flex items-center justify-center lg:order-2 lg:col-span-6">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute h-72 w-72 rounded-full opacity-25 blur-3xl sm:h-96 sm:w-96"
                                style={{ backgroundColor: config.colorPrimario }}
                            />

                            <div className="relative h-72 w-full max-w-lg sm:h-[400px]">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={bannerActual.id}
                                        initial={{ opacity: 0, scale: 0.94, y: 12 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.96, y: -12 }}
                                        transition={{ duration: 0.4 }}
                                        className="h-full w-full"
                                    >
                                        <AnimacionImagen
                                            src={bannerActual.imagenPngUrl}
                                            alt={bannerActual.titulo}
                                            animacion={bannerActual.animacion}
                                            className="h-full w-full object-contain drop-shadow-[0_24px_45px_rgba(0,0,0,0.85)]"
                                        />
                                    </motion.div>
                                </AnimatePresence>
                            </div>

                            {banners.length > 1 && (
                                <div className="absolute -bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={irAnterior}
                                        className="rounded-full border border-slate-700/80 bg-slate-950/85 p-2 text-slate-300 backdrop-blur transition hover:border-amber-400 hover:text-white"
                                        aria-label="Banner anterior"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </button>
                                    <div className="flex items-center gap-1.5">
                                        {banners.map((b, i) => (
                                            <button
                                                key={b.id}
                                                type="button"
                                                onClick={() => setIndice(i)}
                                                aria-label={`Ver banner ${i + 1}`}
                                                className="h-2 rounded-full transition-all"
                                                style={{
                                                    width: i === indice ? "26px" : "8px",
                                                    backgroundColor:
                                                        i === indice ? config.colorPrimario : "#334155",
                                                }}
                                            />
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={irSiguiente}
                                        className="rounded-full border border-slate-700/80 bg-slate-950/85 p-2 text-slate-300 backdrop-blur transition hover:border-amber-400 hover:text-white"
                                        aria-label="Banner siguiente"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Texto del banner, premio destacado y días faltantes */}
                        <div className="order-2 space-y-5 lg:order-1 lg:col-span-6">
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider"
                                    style={{
                                        borderColor: `${config.colorPrimario}55`,
                                        backgroundColor: `${config.colorPrimario}18`,
                                        color: config.colorPrimario,
                                    }}
                                >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    Promoción Destacada
                                </span>

                                {etiquetaDias && (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold text-emerald-300">
                                        <Clock className="h-3.5 w-3.5" />
                                        {etiquetaDias}
                                    </span>
                                )}
                            </div>

                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={bannerActual.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    transition={{ duration: 0.3 }}
                                    className="space-y-3"
                                >
                                    <h2 className="text-balance text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
                                        {bannerActual.titulo}
                                    </h2>

                                    {bannerActual.subtitulo && (
                                        <p className="max-w-xl text-base leading-relaxed text-slate-300">
                                            {bannerActual.subtitulo}
                                        </p>
                                    )}
                                </motion.div>
                            </AnimatePresence>

                            {/* Contador regresivo claro del premio */}
                            {premioVinculado && (
                                <div className="max-w-md space-y-2 pt-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-300">
                                        <Gift
                                            className="h-4 w-4 shrink-0"
                                            style={{ color: config.colorPrimario }}
                                        />
                                        <span>Premio: {premioVinculado.titulo}</span>
                                        <span className="rounded-md bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                                            {premioVinculado.esDePago
                                                ? `S/ ${premioVinculado.precioTicket.toFixed(2)}`
                                                : "GRATIS"}
                                        </span>
                                    </div>

                                    {premioVinculado.mostrarContador && (
                                        <ContadorRegresivo
                                            fechaObjetivo={premioVinculado.fechaSorteo}
                                            colorPrimario={config.colorPrimario}
                                            etiqueta="Cuenta regresiva oficial"
                                        />
                                    )}
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-3 pt-2">
                                {bannerActual.premioSlug ? (
                                    <Link
                                        href={`/premios/${bannerActual.premioSlug}`}
                                        style={{ backgroundColor: config.colorPrimario }}
                                        className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl transition hover:brightness-110"
                                    >
                                        {bannerActual.textoBoton}
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                ) : (
                                    <a
                                        href="#premios"
                                        style={{ backgroundColor: config.colorPrimario }}
                                        className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl transition hover:brightness-110"
                                    >
                                        {bannerActual.textoBoton}
                                        <ArrowRight className="h-4 w-4" />
                                    </a>
                                )}

                                <Link
                                    href="/consultar"
                                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/70 px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
                                >
                                    <Search className="h-4 w-4" />
                                    Mis tickets (DNI)
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* Bloque inferior: "Participa fácil, transparente y al instante" */}
                <div
                    className={`${bannerActual ? "border-t border-slate-800/70 pt-12" : ""
                        } mx-auto max-w-4xl space-y-6 text-center`}
                >
                    <div
                        className="mx-auto inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
                        style={{
                            borderColor: `${config.colorPrimario}45`,
                            backgroundColor: `${config.colorPrimario}14`,
                            color: config.colorPrimario,
                        }}
                    >
                        <ShieldCheck className="h-4 w-4" />
                        {config.nombreComercial}
                    </div>

                    <h2 className="text-balance text-2xl font-black tracking-tight text-white sm:text-4xl">
                        {config.slogan || "Participa fácil, transparente y al instante"}
                    </h2>

                    {!bannerActual && proximoPremio && (
                        <div className="mx-auto max-w-md space-y-3 pt-1">
                            {etiquetaDias && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold text-emerald-300">
                                    <Clock className="h-3.5 w-3.5" />
                                    {etiquetaDias}
                                </span>
                            )}
                            {proximoPremio.mostrarContador && (
                                <ContadorRegresivo
                                    fechaObjetivo={proximoPremio.fechaSorteo}
                                    colorPrimario={config.colorPrimario}
                                    etiqueta={`Próximo sorteo: ${proximoPremio.titulo}`}
                                />
                            )}
                        </div>
                    )}

                    {/* 3 pilares rápidos */}
                    <div className="grid gap-4 pt-2 text-left sm:grid-cols-3">
                        <div className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4 backdrop-blur-sm">
                            <Ticket
                                className="mb-2 h-5 w-5"
                                style={{ color: config.colorPrimario }}
                            />
                            <p className="text-sm font-extrabold text-white">
                                1. Elige tu premio
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                Selecciona tu carta arriba o desde el catálogo y registra tus
                                datos con tu DNI.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4 backdrop-blur-sm">
                            <ShieldCheck className="mb-2 h-5 w-5 text-emerald-400" />
                            <p className="text-sm font-extrabold text-white">
                                2. Validación rápida
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                Verificamos tu comprobante y emitimos tu ticket único con código
                                de barras oficial.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4 backdrop-blur-sm">
                            <Search className="mb-2 h-5 w-5 text-sky-400" />
                            <p className="text-sm font-extrabold text-white">
                                3. Consulta en segundos
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                Revisa tus tickets y tu avance de referidos en cualquier momento
                                solo con tu DNI.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <a
                            href="#premios"
                            style={{ backgroundColor: config.colorPrimario }}
                            className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-xl transition hover:brightness-110 sm:text-sm"
                        >
                            Ver todos los premios
                            <ArrowRight className="h-4 w-4" />
                        </a>

                        <Link
                            href="/consultar"
                            className="inline-flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/70 px-5 py-3 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white sm:text-sm"
                        >
                            <Search className="h-4 w-4" />
                            Consultar mis tickets (DNI)
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}