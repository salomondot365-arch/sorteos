"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
    Search,
    Loader2,
    Ticket,
    Users,
    Clock,
    CheckCircle2,
    XCircle,
    Copy,
    Check,
    Gift,
    AlertCircle,
    ExternalLink,
} from "lucide-react";

interface ConsultaResultado {
    dni: string;
    nombres: string;
    apellidos: string;
    codigoPersonal: string;
    tickets: {
        id: string;
        codigo: string;
        tipo: string;
        createdAt: string;
        premio: {
            id: string;
            slug: string;
            titulo: string;
            imagenPrincipalUrl: string;
            fechaSorteo: string;
            fechaEntrega: string | null;
            estado: string;
        };
    }[];
    inscripciones: {
        id: string;
        cantidadTickets: number;
        montoTotal: number;
        metodoPagoUsado: string | null;
        estado: "PENDIENTE" | "APROBADO" | "NO_VALIDO";
        motivoRechazo: string | null;
        codigoReferidoUsado: string | null;
        createdAt: string;
        premio: {
            id: string;
            slug: string;
            titulo: string;
            esDePago: boolean;
        };
        tickets: { id: string; codigo: string }[];
    }[];
    progresosReferidos: {
        id: string;
        cantidadReferidos: number;
        tienePropiaAprobada: boolean;
        metasCompletadas: number;
        metaAlcanzada: boolean;
        premioEntregado: boolean;
        premio: {
            id: string;
            slug: string;
            titulo: string;
            metaReferidos: number;
            incluyePropioEnMeta: boolean;
            premioAutomaticoReferido: string | null;
            sorteoExtraReferidos: boolean;
            premioSorteoReferidos: string | null;
            estado: string;
        };
        referidosAprobados: {
            id: string;
            nombre: string;
            fecha: string;
        }[];
    }[];
}

interface ConsultaDniPanelProps {
    colorPrimario: string;
    dniInicial?: string;
}

function formatearFecha(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(new Date(iso));
}

export default function ConsultaDniPanel({
    colorPrimario,
    dniInicial = "",
}: ConsultaDniPanelProps) {
    const [dni, setDni] = useState(dniInicial.replace(/\D/g, ""));
    const [buscando, setBuscando] = useState(false);
    const [busquedaRealizada, setBusquedaRealizada] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [datos, setDatos] = useState<ConsultaResultado | null>(null);
    const [copiado, setCopiado] = useState<string | null>(null);

    const ejecutarConsulta = async (dniObjetivo: string) => {
        const limpio = dniObjetivo.replace(/\D/g, "");
        setError(null);

        if (limpio.length < 8) {
            setError("Ingresa un número de DNI válido (mínimo 8 dígitos).");
            return;
        }

        setBuscando(true);
        try {
            const res = await fetch(
                `/api/public/consultar?dni=${encodeURIComponent(limpio)}`
            );
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "No se pudo realizar la consulta.");
                setDatos(null);
                return;
            }

            setBusquedaRealizada(true);
            setDatos(data.encontrado ? data.participante : null);
        } catch {
            setError("Error de conexión al consultar.");
        } finally {
            setBuscando(false);
        }
    };

    useEffect(() => {
        if (dniInicial.replace(/\D/g, "").length >= 8) {
            ejecutarConsulta(dniInicial);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        ejecutarConsulta(dni);
    };

    const copiarTexto = async (texto: string, id: string) => {
        try {
            await navigator.clipboard.writeText(texto);
            setCopiado(id);
            setTimeout(() => setCopiado(null), 2000);
        } catch {
            // Silencioso
        }
    };

    return (
        <div className="mx-auto max-w-4xl space-y-8">
            {/* Buscador */}
            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
                <div className="text-center">
                    <h1 className="text-2xl font-black text-white sm:text-3xl">
                        Consulta tus Tickets y Referidos
                    </h1>
                    <p className="mt-2 text-sm text-slate-400">
                        Ingresa tu DNI para verificar tus números de ticket, estado de
                        validación y avance en promociones por referidos.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="mx-auto mt-6 flex max-w-lg flex-col gap-3 sm:flex-row"
                >
                    <input
                        type="text"
                        inputMode="numeric"
                        maxLength={12}
                        value={dni}
                        onChange={(e) => setDni(e.target.value.replace(/\D/g, ""))}
                        placeholder="Ingresa tu número de DNI"
                        className="flex-1 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-center font-mono text-base font-bold text-white outline-none focus:border-amber-400 sm:text-left"
                    />
                    <button
                        type="submit"
                        disabled={buscando}
                        style={{ backgroundColor: colorPrimario }}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-60"
                    >
                        {buscando ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Buscando...
                            </>
                        ) : (
                            <>
                                <Search className="h-4 w-4" />
                                Consultar
                            </>
                        )}
                    </button>
                </form>

                {error && (
                    <div className="mx-auto mt-4 flex max-w-lg items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                        <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                        <span>{error}</span>
                    </div>
                )}
            </div>

            {/* Sin resultados */}
            {busquedaRealizada && !datos && !buscando && (
                <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center">
                    <p className="text-base font-bold text-white">
                        No encontramos registros con el DNI {dni}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400">
                        Aún no te has inscrito en ningún premio o sorteo vigente.
                    </p>
                    <Link
                        href="/"
                        style={{ backgroundColor: colorPrimario }}
                        className="mt-5 inline-flex rounded-xl px-5 py-2.5 text-xs font-extrabold text-slate-950"
                    >
                        Ver premios disponibles
                    </Link>
                </div>
            )}

            {/* Resultados encontrados */}
            {datos && (
                <div className="space-y-6">
                    {/* Tarjeta de perfil y código personal */}
                    <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:flex-row sm:items-center">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Participante Registrado
                            </p>
                            <h2 className="mt-1 text-xl font-black text-white">
                                {datos.nombres} {datos.apellidos}
                            </h2>
                            <p className="mt-0.5 font-mono text-xs text-slate-400">
                                DNI: {datos.dni}
                            </p>
                        </div>

                        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Tu Código de Referido
                                </p>
                                <p
                                    className="font-mono text-xl font-black"
                                    style={{ color: colorPrimario }}
                                >
                                    {datos.codigoPersonal}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => copiarTexto(datos.codigoPersonal, "codigo")}
                                className="rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-white hover:bg-slate-700"
                                title="Copiar código personal"
                            >
                                {copiado === "codigo" ? (
                                    <Check className="h-4 w-4 text-emerald-400" />
                                ) : (
                                    <Copy className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Progreso de referidos */}
                    {datos.progresosReferidos.length > 0 && (
                        <section className="space-y-3">
                            <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                                <Users className="h-5 w-5 text-emerald-400" />
                                Tu Avance por Referidos
                            </h3>

                            <div className="grid gap-4">
                                {datos.progresosReferidos.map((pr) => {
                                    const propioSuma =
                                        pr.premio.incluyePropioEnMeta && pr.tienePropiaAprobada
                                            ? 1
                                            : 0;
                                    const totalActual = pr.cantidadReferidos + propioSuma;
                                    const metaTotal = pr.premio.incluyePropioEnMeta
                                        ? pr.premio.metaReferidos + 1
                                        : pr.premio.metaReferidos;
                                    const porcentaje = Math.min(
                                        100,
                                        Math.round((totalActual / Math.max(1, metaTotal)) * 100)
                                    );

                                    return (
                                        <div
                                            key={pr.id}
                                            className="space-y-4 rounded-3xl border border-emerald-500/30 bg-slate-900/70 p-5"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div>
                                                    <Link
                                                        href={`/premios/${pr.premio.slug}`}
                                                        className="inline-flex items-center gap-1.5 text-base font-extrabold text-white hover:underline"
                                                    >
                                                        {pr.premio.titulo}
                                                        <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                                                    </Link>
                                                    {pr.premio.premioAutomaticoReferido && (
                                                        <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-300">
                                                            <Gift className="h-3.5 w-3.5 shrink-0" />
                                                            Premio directo:{" "}
                                                            {pr.premio.premioAutomaticoReferido}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="text-right">
                                                    <span className="font-mono text-2xl font-black text-emerald-400">
                                                        {totalActual} / {metaTotal}
                                                    </span>
                                                    <p className="text-[11px] text-slate-400">
                                                        {pr.metaAlcanzada
                                                            ? "¡META ALCANZADA!"
                                                            : "Referidos validados"}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                                                <div
                                                    className="h-full rounded-full bg-emerald-400 transition-all"
                                                    style={{ width: `${porcentaje}%` }}
                                                />
                                            </div>

                                            {pr.metaAlcanzada && (
                                                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200">
                                                    {pr.premioEntregado
                                                        ? "¡Premio por referidos ya entregado!"
                                                        : "¡Felicidades! Completaste la meta y te corresponde tu premio automático."}
                                                </div>
                                            )}

                                            {pr.referidosAprobados.length > 0 && (
                                                <div className="space-y-1.5 border-t border-slate-800 pt-3">
                                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                                        Personas referidas aprobadas (
                                                        {pr.referidosAprobados.length})
                                                    </p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {pr.referidosAprobados.map((ref) => (
                                                            <span
                                                                key={ref.id}
                                                                className="rounded-lg bg-slate-950 px-2.5 py-1 text-xs text-slate-300"
                                                            >
                                                                {ref.nombre}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* Tickets vigentes */}
                    <section className="space-y-3">
                        <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                            <Ticket className="h-5 w-5" style={{ color: colorPrimario }} />
                            Mis Tickets Activos ({datos.tickets.length})
                        </h3>

                        {datos.tickets.length === 0 ? (
                            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
                                Aún no tienes tickets aprobados. Si ya enviaste tu comprobante,
                                aparecerá aquí apenas sea validado.
                            </div>
                        ) : (
                            <div className="grid gap-4 sm:grid-cols-2">
                                {datos.tickets.map((t) => (
                                    <div
                                        key={t.id}
                                        className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                                    >
                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-950 p-1.5">
                                            <img
                                                src={t.premio.imagenPrincipalUrl}
                                                alt={t.premio.titulo}
                                                className="h-full w-full object-contain"
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <span
                                                className="inline-block rounded-lg px-2.5 py-0.5 font-mono text-sm font-black text-slate-950"
                                                style={{ backgroundColor: colorPrimario }}
                                            >
                                                {t.codigo}
                                            </span>
                                            <p className="mt-1 truncate text-sm font-bold text-white">
                                                {t.premio.titulo}
                                            </p>
                                            <p className="text-[11px] text-slate-400">
                                                Sorteo: {formatearFecha(t.premio.fechaSorteo)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Historial de inscripciones y estados de pago */}
                    <section className="space-y-3">
                        <h3 className="text-base font-extrabold text-white">
                            Estado de tus Inscripciones ({datos.inscripciones.length})
                        </h3>

                        <div className="space-y-3">
                            {datos.inscripciones.map((ins) => (
                                <div
                                    key={ins.id}
                                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 sm:flex-row sm:items-center"
                                >
                                    <div className="space-y-1">
                                        <p className="text-sm font-bold text-white">
                                            {ins.premio.titulo}
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            {ins.cantidadTickets} ticket(s) •{" "}
                                            {ins.premio.esDePago
                                                ? `S/ ${ins.montoTotal.toFixed(2)}`
                                                : "Gratis"}{" "}
                                            • {formatearFecha(ins.createdAt)}
                                        </p>
                                        {ins.estado === "NO_VALIDO" && ins.motivoRechazo && (
                                            <p className="text-xs text-red-300">
                                                Motivo: {ins.motivoRechazo}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {ins.estado === "APROBADO" && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Aprobado
                                            </span>
                                        )}
                                        {ins.estado === "PENDIENTE" && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
                                                <Clock className="h-3.5 w-3.5" />
                                                Validando pago
                                            </span>
                                        )}
                                        {ins.estado === "NO_VALIDO" && (
                                            <Link
                                                href={`/premios/${ins.premio.slug}`}
                                                className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-300 hover:bg-red-500/25"
                                            >
                                                <XCircle className="h-3.5 w-3.5" />
                                                No válido (reintentar)
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}