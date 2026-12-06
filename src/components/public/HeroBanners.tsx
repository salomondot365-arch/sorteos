"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Sparkles,
    Search,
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
}

export default function HeroBanners({
    config,
    banners,
    proximoPremio,
}: HeroBannersProps) {
    const [indice, setIndice] = useState(0);

    useEffect(() => {
        if (banners.length <= 1) return;
        const timer = setInterval(() => {
            setIndice((prev) => (prev + 1) % banners.length);
        }, 6000);
        return () => clearInterval(timer);
    }, [banners.length]);

    const bannerActual = banners.length > 0 ? banners[indice] : null;

    const irAnterior = () => {
        setIndice((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
    };

    const irSiguiente = () => {
        setIndice((prev) => (prev + 1) % banners.length);
    };

    return (
        <section className="relative overflow-hidden border-b border-slate-800/70">
            {/* Fondo ambiental dinámico según colorPrimario */}
            <div
                className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-15 blur-3xl"
                style={{ backgroundColor: config.colorPrimario }}
            />

            <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
                {bannerActual ? (
                    <div className="grid items-center gap-10 lg:grid-cols-12">
                        {/* Texto y cuenta regresiva */}
                        <div className="space-y-6 lg:col-span-6">
                            <div
                                className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
                                style={{
                                    borderColor: `${config.colorPrimario}55`,
                                    backgroundColor: `${config.colorPrimario}18`,
                                    color: config.colorPrimario,
                                }}
                            >
                                <Sparkles className="h-3.5 w-3.5" />
                                Promoción Vigente
                            </div>

                            <h1 className="text-balance text-3xl font-black tracking-tight text-white sm:text-5xl">
                                {bannerActual.titulo}
                            </h1>

                            {bannerActual.subtitulo && (
                                <p className="max-w-xl text-base text-slate-300 sm:text-lg">
                                    {bannerActual.subtitulo}
                                </p>
                            )}

                            {proximoPremio && proximoPremio.mostrarContador && (
                                <div className="max-w-md pt-1">
                                    <ContadorRegresivo
                                        fechaObjetivo={proximoPremio.fechaSorteo}
                                        colorPrimario={config.colorPrimario}
                                        etiqueta={`Falta para el sorteo: ${proximoPremio.titulo}`}
                                    />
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
                                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/70 px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:text-white"
                                >
                                    <Search className="h-4 w-4" />
                                    Mis tickets (DNI)
                                </Link>
                            </div>
                        </div>

                        {/* Imagen PNG limpia animada */}
                        <div className="relative flex items-center justify-center lg:col-span-6">
                            <div
                                className="pointer-events-none absolute h-72 w-72 rounded-full opacity-25 blur-3xl sm:h-80 sm:w-80"
                                style={{ backgroundColor: config.colorPrimario }}
                            />
                            <div className="relative h-72 w-full max-w-lg sm:h-96">
                                <AnimacionImagen
                                    src={bannerActual.imagenPngUrl}
                                    alt={bannerActual.titulo}
                                    animacion={bannerActual.animacion}
                                    className="h-full w-full object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.65)]"
                                />
                            </div>

                            {banners.length > 1 && (
                                <div className="absolute -bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={irAnterior}
                                        className="rounded-full border border-slate-700 bg-slate-900/90 p-2 text-slate-300 transition hover:text-white"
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
                                                    width: i === indice ? "24px" : "8px",
                                                    backgroundColor:
                                                        i === indice ? config.colorPrimario : "#334155",
                                                }}
                                            />
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={irSiguiente}
                                        className="rounded-full border border-slate-700 bg-slate-900/90 p-2 text-slate-300 transition hover:text-white"
                                        aria-label="Banner siguiente"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    /* Estado inicial limpio esperando configuración de banners/premios */
                    <div className="mx-auto max-w-3xl text-center space-y-6 py-6">
                        <div
                            className="mx-auto inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
                            style={{
                                borderColor: `${config.colorPrimario}55`,
                                backgroundColor: `${config.colorPrimario}15`,
                                color: config.colorPrimario,
                            }}
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            {config.nombreComercial}
                        </div>

                        <h1 className="text-balance text-3xl font-black tracking-tight text-white sm:text-5xl">
                            {config.slogan ||
                                "Participa en nuestros sorteos y promociones oficiales"}
                        </h1>

                        {proximoPremio && proximoPremio.mostrarContador && (
                            <div className="mx-auto max-w-md pt-2">
                                <ContadorRegresivo
                                    fechaObjetivo={proximoPremio.fechaSorteo}
                                    colorPrimario={config.colorPrimario}
                                    etiqueta={`Próximo sorteo: ${proximoPremio.titulo}`}
                                />
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                            <a
                                href="#premios"
                                style={{ backgroundColor: config.colorPrimario }}
                                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl transition hover:brightness-110"
                            >
                                Ver premios disponibles
                                <ArrowRight className="h-4 w-4" />
                            </a>

                            <Link
                                href="/consultar"
                                className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/70 px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:text-white"
                            >
                                <Search className="h-4 w-4" />
                                Consultar mis tickets (DNI)
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}