"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, Lock, MessageCircle, ExternalLink } from "lucide-react";
import type { ConfigPublicaDTO } from "@/lib/config-publica";
import ModalTerminos from "@/components/public/ModalTerminos";

interface FooterPublicoProps {
    config: ConfigPublicaDTO;
}

export default function FooterPublico({ config }: FooterPublicoProps) {
    const [mostrarTerminos, setMostrarTerminos] = useState(false);

    const whatsappLimpio = config.whatsappNumero.replace(/\D/g, "");
    const whatsappUrl = whatsappLimpio
        ? `https://wa.me/${whatsappLimpio}`
        : null;

    return (
        <>
            <footer className="border-t border-slate-800/80 bg-slate-950/90">
                <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                    <div className="grid gap-8 md:grid-cols-3">
                        {/* Datos de empresa */}
                        <div className="space-y-2.5">
                            {config.logoPrincipalUrl ? (
                                <img
                                    src={config.logoPrincipalUrl}
                                    alt={config.nombreComercial}
                                    className="h-10 w-auto max-w-[160px] object-contain"
                                />
                            ) : (
                                <p className="text-base font-extrabold text-white">
                                    {config.nombreComercial}
                                </p>
                            )}

                            {config.razonSocial && (
                                <p className="text-xs text-slate-400">
                                    Razón Social:{" "}
                                    <span className="text-slate-200">{config.razonSocial}</span>
                                </p>
                            )}

                            {config.ruc && (
                                <p className="text-xs text-slate-400">
                                    RUC: <span className="text-slate-200">{config.ruc}</span>
                                </p>
                            )}
                        </div>

                        {/* Enlaces legales y contacto */}
                        <div className="space-y-2.5">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Información
                            </p>
                            <div className="flex flex-col items-start gap-2">
                                <button
                                    type="button"
                                    onClick={() => setMostrarTerminos(true)}
                                    className="inline-flex items-center gap-1.5 text-sm text-slate-300 transition hover:text-white"
                                >
                                    <FileText className="h-4 w-4" />
                                    Términos y condiciones generales
                                </button>

                                {whatsappUrl && (
                                    <a
                                        href={whatsappUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-sm text-emerald-400 transition hover:text-emerald-300"
                                    >
                                        <MessageCircle className="h-4 w-4" />
                                        Atención por WhatsApp
                                    </a>
                                )}
                            </div>
                        </div>

                        {/* Redes sociales y acceso admin */}
                        <div className="space-y-3">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Canales oficiales
                            </p>

                            {config.redesSociales.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {config.redesSociales.map((red) => (
                                        <a
                                            key={`${red.nombre}-${red.url}`}
                                            href={red.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
                                        >
                                            {red.nombre}
                                            <ExternalLink className="h-3 w-3" />
                                        </a>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-slate-500">
                                    Redes configurables desde el panel administrativo.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
                        <p>
                            © {new Date().getFullYear()} {config.nombreComercial}.{" "}
                            {config.textoPiePagina || "Todos los derechos reservados."}
                        </p>

                        <Link
                            href="/admin/login"
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-slate-500 transition hover:bg-slate-900 hover:text-slate-300"
                        >
                            <Lock className="h-3.5 w-3.5" />
                            Acceso administrativo
                        </Link>
                    </div>
                </div>
            </footer>

            <ModalTerminos
                abierto={mostrarTerminos}
                titulo="Términos y Condiciones Generales"
                contenido={config.terminosGenerales}
                onCerrar={() => setMostrarTerminos(false)}
            />
        </>
    );
}