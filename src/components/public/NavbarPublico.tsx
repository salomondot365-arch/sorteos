"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, Search, MessageCircle, Trophy } from "lucide-react";
import type { ConfigPublicaDTO } from "@/lib/config-publica";

// =========================================================================
// CONTROLES VISUALES DEL HEADER (public/header-bg.png)
// Sube estos números cuando quieras agregar desenfoque o capa oscura:
// =========================================================================
const HEADER_BLUR_PX = 0; // 0 = PNG 100% nítido | Ej: 2 (suave), 4 (medio), 8 (fuerte)
const HEADER_CAPA_OSCURA = 0; // 0 = sin capa oscura | De 0 a 100 (Ej: 35, 50, 70)

interface NavbarPublicoProps {
    config: ConfigPublicaDTO;
}

export default function NavbarPublico({ config }: NavbarPublicoProps) {
    const [abierto, setAbierto] = useState(false);

    const whatsappLimpio = config.whatsappNumero.replace(/\D/g, "");
    const whatsappUrl = whatsappLimpio
        ? `https://wa.me/${whatsappLimpio}?text=${encodeURIComponent(
            `Hola, deseo información sobre los sorteos de ${config.nombreComercial}.`
        )}`
        : null;

    const opacidadCapa = Math.min(100, Math.max(0, HEADER_CAPA_OSCURA)) / 100;
    const blurCss = HEADER_BLUR_PX > 0 ? `blur(${HEADER_BLUR_PX}px)` : "none";

    return (
        <header className="sticky top-0 z-10 overflow-hidden bg-[#090d16]">
            {/* Imagen PNG rectangular desde public/header-bg.png */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: "url('/header-bg.png')" }}
            />

            {/* Capa regulable de desenfoque y oscuridad (inicia en 0 para ver el PNG tal cual) */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-all"
                style={{
                    backgroundColor: `rgba(9, 13, 22, ${opacidadCapa})`,
                    backdropFilter: blurCss,
                    WebkitBackdropFilter: blurCss,
                }}
            />

            <div className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 lg:px-8">
                {/* Marca */}
                <Link href="/" className="flex items-center gap-3">
                    {config.logoPrincipalUrl ? (
                        <img
                            src={config.logoPrincipalUrl}
                            alt={config.nombreComercial}
                            className="h-10 w-auto max-w-[160px] object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] sm:h-11"
                        />
                    ) : (
                        <div
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-950 shadow-md"
                            style={{ backgroundColor: config.colorPrimario }}
                        >
                            <Trophy className="h-5 w-5" />
                        </div>
                    )}
                    <div className="leading-tight">
                        <span className="block text-base font-extrabold tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                            {config.nombreComercial}
                        </span>
                        {config.slogan && (
                            <span className="hidden text-[11px] text-slate-100/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] sm:block">
                                {config.slogan}
                            </span>
                        )}
                    </div>
                </Link>

                {/* Navegación escritorio encima del PNG */}
                <nav className="hidden items-center gap-2 md:flex">
                    <a
                        href="#premios"
                        className="rounded-xl bg-slate-950/55 px-3.5 py-2 text-sm font-semibold text-white shadow-md backdrop-blur-md transition hover:bg-slate-900/85"
                    >
                        Premios
                    </a>
                    <Link
                        href="/consultar"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/75 px-3.5 py-2 text-sm font-semibold text-white shadow-md backdrop-blur-md transition hover:border-slate-500 hover:bg-slate-900"
                    >
                        <Search className="h-4 w-4" style={{ color: config.colorPrimario }} />
                        Consultar por DNI
                    </Link>

                    {whatsappUrl && (
                        <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-emerald-400"
                        >
                            <MessageCircle className="h-4 w-4" />
                            WhatsApp
                        </a>
                    )}
                </nav>

                {/* Botón móvil encima del PNG */}
                <button
                    type="button"
                    onClick={() => setAbierto((prev) => !prev)}
                    className="rounded-xl border border-slate-700/80 bg-slate-950/75 p-2 text-white shadow-md backdrop-blur-md md:hidden"
                    aria-label="Abrir menú de navegación"
                >
                    {abierto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
            </div>

            {/* Menú desplegable móvil */}
            {abierto && (
                <div className="relative z-10 space-y-2 border-t border-slate-800/80 bg-slate-950/95 px-4 py-4 backdrop-blur-xl md:hidden">
                    <a
                        href="#premios"
                        onClick={() => setAbierto(false)}
                        className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-900"
                    >
                        Ver Premios
                    </a>
                    <Link
                        href="/consultar"
                        onClick={() => setAbierto(false)}
                        className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-100"
                    >
                        <Search className="h-4 w-4" style={{ color: config.colorPrimario }} />
                        Consultar tickets por DNI
                    </Link>
                    {whatsappUrl && (
                        <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950"
                        >
                            <MessageCircle className="h-4 w-4" />
                            Escribir por WhatsApp
                        </a>
                    )}
                </div>
            )}
        </header>
    );
}