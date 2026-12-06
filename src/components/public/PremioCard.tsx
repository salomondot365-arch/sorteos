"use client";

import Link from "next/link";
import {
    ArrowRight,
    Calendar,
    FileText,
    Gift,
    Sparkles,
    Ticket,
    Users,
} from "lucide-react";
import type { PremioPublicoDTO } from "@/lib/config-publica";
import AnimacionImagen from "@/components/public/AnimacionImagen";
import ContadorRegresivo from "@/components/public/ContadorRegresivo";

interface PremioCardProps {
    premio: PremioPublicoDTO;
    colorPrimario: string;
    onVerTerminos: (premio: PremioPublicoDTO) => void;
}

function formatearFecha(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(new Date(iso));
}

export default function PremioCard({
    premio,
    colorPrimario,
    onVerTerminos,
}: PremioCardProps) {
    const totalMetaVisual = premio.incluyePropioEnMeta
        ? premio.metaReferidos + 1
        : premio.metaReferidos;

    const porcentajeAvance =
        premio.maxTicketsTotal && premio.maxTicketsTotal > 0
            ? Math.min(
                100,
                Math.round((premio.ticketsEmitidos / premio.maxTicketsTotal) * 100)
            )
            : null;

    return (
        <article className="group flex flex-col overflow-hidden rounded-3xl border border-slate-800/90 bg-slate-900/60 shadow-xl transition hover:border-slate-700">
            {/* Zona visual con imagen PNG animada */}
            <div className="relative flex h-60 items-center justify-center overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900/80 to-slate-950 p-6">
                <div
                    className="pointer-events-none absolute h-40 w-40 rounded-full opacity-20 blur-2xl transition group-hover:opacity-35"
                    style={{ backgroundColor: colorPrimario }}
                />

                {/* Badges superiores */}
                <div className="absolute left-4 top-4 z-10 flex flex-wrap gap-2">
                    {premio.esDePago ? (
                        <span
                            className="rounded-full px-3 py-1 text-xs font-extrabold text-slate-950 shadow"
                            style={{ backgroundColor: colorPrimario }}
                        >
                            S/ {premio.precioTicket.toFixed(2)}
                        </span>
                    ) : (
                        <span className="rounded-full bg-emerald-400 px-3 py-1 text-xs font-extrabold text-slate-950 shadow">
                            GRATIS
                        </span>
                    )}

                    {premio.destacado && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                            <Sparkles className="h-3 w-3" />
                            Destacado
                        </span>
                    )}
                </div>

                <div className="relative z-10 h-44 w-full">
                    <AnimacionImagen
                        src={premio.imagenPrincipalUrl}
                        alt={premio.titulo}
                        animacion={premio.animacionImagen}
                        className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
                    />
                </div>
            </div>

            {/* Cuerpo de la tarjeta */}
            <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                <div className="space-y-3">
                    <div>
                        <h3 className="text-lg font-extrabold leading-snug text-white">
                            {premio.titulo}
                        </h3>
                        {premio.subtitulo && (
                            <p className="mt-1 text-xs text-slate-400">{premio.subtitulo}</p>
                        )}
                    </div>

                    {/* Info de referidos si aplica */}
                    {premio.usaReferidos && (
                        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                            <div className="flex items-center gap-2 font-bold text-emerald-300">
                                <Users className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                    Meta de referidos: {totalMetaVisual}{" "}
                                    {premio.incluyePropioEnMeta
                                        ? `(tú + ${premio.metaReferidos})`
                                        : "personas"}
                                </span>
                            </div>
                            {premio.premioAutomaticoReferido && (
                                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-emerald-100/90">
                                    <Gift className="h-3 w-3 shrink-0" />
                                    Premio directo: {premio.premioAutomaticoReferido}
                                </p>
                            )}
                        </div>
                    )}

                    {/* Contador regresivo */}
                    {premio.mostrarContador && (
                        <ContadorRegresivo
                            fechaObjetivo={premio.fechaSorteo}
                            colorPrimario={colorPrimario}
                            compacto
                        />
                    )}

                    {/* Barra de progreso de tickets si tiene stock máximo */}
                    {premio.mostrarStock &&
                        premio.maxTicketsTotal &&
                        porcentajeAvance !== null && (
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between text-[11px] text-slate-400">
                                    <span className="inline-flex items-center gap-1">
                                        <Ticket className="h-3 w-3" />
                                        Serie {premio.serieTicket}
                                    </span>
                                    <span className="font-semibold text-slate-200">
                                        {porcentajeAvance}% ocupado
                                    </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                                    <div
                                        className="h-full rounded-full transition-all"
                                        style={{
                                            width: `${porcentajeAvance}%`,
                                            backgroundColor: colorPrimario,
                                        }}
                                    />
                                </div>
                            </div>
                        )}

                    {/* Fechas */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Sorteo: {formatearFecha(premio.fechaSorteo)}
                        </span>
                        {premio.fechaEntrega && (
                            <span>Entrega: {formatearFecha(premio.fechaEntrega)}</span>
                        )}
                    </div>
                </div>

                {/* Acciones */}
                <div className="space-y-2 pt-2">
                    <Link
                        href={`/premios/${premio.slug}`}
                        style={{ backgroundColor: colorPrimario }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                    >
                        Participar ahora
                        <ArrowRight className="h-4 w-4" />
                    </Link>

                    {premio.terminosEspecificos && (
                        <button
                            type="button"
                            onClick={() => onVerTerminos(premio)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-medium text-slate-400 transition hover:text-slate-200"
                        >
                            <FileText className="h-3.5 w-3.5" />
                            Ver términos de este premio
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}