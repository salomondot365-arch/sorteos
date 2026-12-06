"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, Search, MessageCircle, Trophy } from "lucide-react";
import type { ConfigPublicaDTO } from "@/lib/config-publica";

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

    return (
        <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/85 backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
                {/* Marca */}
                <Link href="/" className="flex items-center gap-3">
                    {config.logoPrincipalUrl ? (
                        <img
                            src={config.logoPrincipalUrl}
                            alt={config.nombreComercial}
                            className="h-10 w-auto max-w-[160px] object-contain"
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
                        <span className="block text-base font-extrabold tracking-tight text-white">
                            {config.nombreComercial}
                        </span>
                        {config.slogan && (
                            <span className="hidden text-[11px] text-slate-400 sm:block">
                                {config.slogan}
                            </span>
                        )}
                    </div>
                </Link>

                {/* Navegación escritorio */}
                <nav className="hidden items-center gap-2 md:flex">
                    <a
                        href="#premios"
                        className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800/80 hover:text-white"
                    >
                        Premios
                    </a>
                    <Link
                        href="/consultar"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
                    >
                        <Search className="h-4 w-4" style={{ color: config.colorPrimario }} />
                        Consultar por DNI
                    </Link>

                    {whatsappUrl && (
                        <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
                        >
                            <MessageCircle className="h-4 w-4" />
                            WhatsApp
                        </a>
                    )}
                </nav>

                {/* Botón móvil */}
                <button
                    type="button"
                    onClick={() => setAbierto((prev) => !prev)}
                    className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-200 md:hidden"
                    aria-label="Abrir menú de navegación"
                >
                    {abierto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
            </div>

            {/* Menú desplegable móvil */}
            {abierto && (
                <div className="space-y-2 border-t border-slate-800 bg-slate-950 px-4 py-4 md:hidden">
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