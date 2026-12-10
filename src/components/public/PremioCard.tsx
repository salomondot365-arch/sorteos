"use client";

import Link from "next/link";
import {
    ArrowRight,
    Calendar,
    Clock,
    ExternalLink,
    FileText,
    Gift,
    IdCard,
    Sparkles,
    Tag,
    Ticket,
    Tv,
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

function formatearFechaHora(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    }).format(new Date(iso));
}

function formatearSoloFecha(iso: string): string {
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
    const esProximamente = premio.estado === "PROXIMAMENTE";

    const totalMetaVisual = premio.incluyePropioEnMeta
        ? premio.metaReferidos + 1
        : premio.metaReferidos;

    const porcentajeAvance =
        !esProximamente && premio.maxTicketsTotal && premio.maxTicketsTotal > 0
            ? Math.min(
                100,
                Math.round((premio.ticketsEmitidos / premio.maxTicketsTotal) * 100)
            )
            : null;

    const tramosDescuento =
        !esProximamente && premio.esDePago && premio.usaDescuentoCantidad
            ? premio.escalaDescuentoCantidad || []
            : [];

    const hrefAccion =
        !esProximamente && !premio.esDePago
            ? `/premios/${premio.slug}?ir=dni#dni-input`
            : `/premios/${premio.slug}`;

    return (
        <article
            className={`group flex flex-col overflow-hidden rounded-3xl border bg-slate-900/60 shadow-xl transition ${esProximamente
                ? "border-purple-500/35 hover:border-purple-400/60"
                : "border-slate-800/90 hover:border-slate-700"
                }`}
        >
            {/* Zona visual con imagen PNG animada */}
            <div className="relative flex h-60 items-center justify-center overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900/80 to-slate-950 p-6">
                <div
                    className="pointer-events-none absolute h-40 w-40 rounded-full opacity-20 blur-2xl transition group-hover:opacity-35"
                    style={{
                        backgroundColor: esProximamente ? "#a855f7" : colorPrimario,
                    }}
                />

                {/* Badges superiores */}
                <div className="absolute left-4 top-4 z-10 flex flex-wrap gap-2">
                    {esProximamente ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/50 bg-purple-500/25 px-3 py-1 text-xs font-black uppercase tracking-wider text-purple-200 shadow backdrop-blur-sm">
                            <Clock className="h-3.5 w-3.5" />
                            Próximamente
                        </span>
                    ) : premio.esDePago ? (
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

                    {premio.destacado && !esProximamente && (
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

                    {esProximamente ? (
                        <div className="space-y-2 rounded-2xl border border-purple-500/30 bg-purple-500/10 p-3.5 text-xs text-purple-100">
                            <p className="flex items-center gap-1.5 font-bold text-purple-200">
                                <Sparkles className="h-3.5 w-3.5 shrink-0 text-purple-300" />
                                Nuevo sorteo en preparación
                            </p>
                            <p className="leading-relaxed text-purple-100/80">
                                Muy pronto anunciaremos la fecha oficial, precio de tickets y
                                descuentos especiales para este premio.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Descuento por cantidad de tickets (sin referidos) */}
                            {tramosDescuento.length > 0 && (
                                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                                    <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                                        <Tag className="h-3.5 w-3.5 shrink-0" />
                                        <span>Descuentos por cantidad de tickets:</span>
                                    </div>
                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                        {tramosDescuento.map((t) => (
                                            <span
                                                key={t.minTickets}
                                                className="rounded-lg border border-emerald-500/30 bg-slate-950/70 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-200"
                                            >
                                                {t.minTickets}+ tk: -S/ {t.descuentoSoles}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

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

                            {/* Fecha y hora exacta del sorteo */}
                            <div className="space-y-1.5 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-3 text-[11px] text-slate-300">
                                <div className="flex items-center gap-1.5 font-semibold text-white">
                                    <Calendar
                                        className="h-3.5 w-3.5 shrink-0"
                                        style={{ color: colorPrimario }}
                                    />
                                    <span>Sorteo: {formatearFechaHora(premio.fechaSorteo)}</span>
                                </div>

                                {premio.fechaEntrega && (
                                    <p className="text-slate-400">
                                        Entrega: {formatearSoloFecha(premio.fechaEntrega)}
                                    </p>
                                )}

                                {/* Canal de red social del sorteo en vivo en 1 clic */}
                                {(premio.canalSorteoNombre || premio.canalSorteoUrl) && (
                                    <div className="pt-1">
                                        {premio.canalSorteoUrl ? (
                                            <a
                                                href={premio.canalSorteoUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-[11px] font-bold text-sky-200 transition hover:bg-sky-500/25 hover:text-white"
                                            >
                                                <Tv className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                                                <span>
                                                    En vivo por{" "}
                                                    {premio.canalSorteoNombre || "nuestro canal"}
                                                </span>
                                                <ExternalLink className="h-3 w-3 shrink-0" />
                                            </a>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                                                <Tv className="h-3.5 w-3.5 shrink-0" />
                                                Transmisión: {premio.canalSorteoNombre}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Acciones */}
                <div className="space-y-2 pt-2">
                    {esProximamente ? (
                        <Link
                            href={hrefAccion}
                            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-purple-500/40 bg-purple-500/15 px-4 py-3 text-sm font-extrabold text-purple-200 transition hover:bg-purple-500/25"
                        >
                            <Clock className="h-4 w-4" />
                            Ver adelanto • Próximamente
                        </Link>
                    ) : !premio.esDePago ? (
                        <Link
                            href={hrefAccion}
                            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-emerald-300"
                        >
                            <IdCard className="h-4 w-4" />
                            Participar gratis con mi DNI
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    ) : (
                        <Link
                            href={hrefAccion}
                            style={{ backgroundColor: colorPrimario }}
                            className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                        >
                            Participar ahora
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    )}

                    {!esProximamente && premio.terminosEspecificos && (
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