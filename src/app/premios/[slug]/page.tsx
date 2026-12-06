import Link from "next/link";
import { notFound } from "next/navigation";
import {
    ArrowLeft,
    Calendar,
    Gift,
    Sparkles,
    Ticket,
    TrendingDown,
    Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { obtenerConfigPublicaExtendida } from "@/lib/inscripciones-service";
import { normalizarEscalaPrecios } from "@/lib/precios-referidos";
import NavbarPublico from "@/components/public/NavbarPublico";
import FooterPublico from "@/components/public/FooterPublico";
import AnimacionImagen from "@/components/public/AnimacionImagen";
import ContadorRegresivo from "@/components/public/ContadorRegresivo";
import FormularioInscripcion from "@/components/public/FormularioInscripcion";

export const dynamic = "force-dynamic";

function formatearFechaLarga(fecha: Date): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(fecha);
}

export default async function DetallePremioPage({
    params,
    searchParams,
}: {
    params: { slug: string };
    searchParams: { ref?: string };
}) {
    const [
        { config, metodosPago, escaneoFintaActivo, escaneoFintaProbabilidad },
        premio,
    ] = await Promise.all([
        obtenerConfigPublicaExtendida(),
        prisma.premio.findUnique({
            where: { slug: params.slug },
            include: {
                imagenes: { orderBy: { orden: "asc" } },
                _count: {
                    select: {
                        tickets: { where: { anulado: false } },
                    },
                },
            },
        }),
    ]);

    if (!premio || premio.estado === "BORRADOR") {
        notFound();
    }

    const totalMetaVisual = premio.incluyePropioEnMeta
        ? premio.metaReferidos + 1
        : premio.metaReferidos;

    const escalaPrecios = normalizarEscalaPrecios(premio.escalaPrecios);
    const precioBaseNum = Number(premio.precioTicket);
    const precioMinimoNum = Number(premio.precioMinimoTicket);

    const codigoRefInicial =
        typeof searchParams.ref === "string" ? searchParams.ref : "";

    return (
        <div className="flex min-h-screen flex-col bg-[#090d16] text-slate-100">
            <NavbarPublico config={config} />

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                <div className="mb-6">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Volver a todos los premios
                    </Link>
                </div>

                <div className="grid gap-8 lg:grid-cols-12">
                    {/* Columna izquierda: Visual del premio, fechas, escalas y reglas */}
                    <div className="space-y-6 lg:col-span-6">
                        <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 via-slate-900/70 to-slate-950 p-8">
                            <div
                                className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl"
                                style={{ backgroundColor: config.colorPrimario }}
                            />

                            <div className="relative z-10 mb-4 flex flex-wrap gap-2">
                                {premio.esDePago ? (
                                    <span
                                        className="rounded-full px-3.5 py-1 text-xs font-extrabold text-slate-950"
                                        style={{ backgroundColor: config.colorPrimario }}
                                    >
                                        Ticket desde S/ {precioBaseNum.toFixed(2)}
                                    </span>
                                ) : (
                                    <span className="rounded-full bg-emerald-400 px-3.5 py-1 text-xs font-extrabold text-slate-950">
                                        PARTICIPACIÓN GRATUITA
                                    </span>
                                )}

                                <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 font-mono text-xs font-semibold text-slate-300">
                                    <Ticket className="h-3.5 w-3.5" />
                                    Serie {premio.serieTicket}
                                </span>

                                {premio.permiteInscripcionGrupal && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-300">
                                        <Users className="h-3.5 w-3.5" />
                                        Inscripción grupal habilitada
                                    </span>
                                )}
                            </div>

                            <div className="relative z-10 flex h-72 items-center justify-center sm:h-80">
                                <AnimacionImagen
                                    src={premio.imagenPrincipalUrl}
                                    alt={premio.titulo}
                                    animacion={premio.animacionImagen}
                                    className="h-full w-full object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.7)]"
                                />
                            </div>

                            {/* Galería secundaria */}
                            {premio.imagenes.length > 0 && (
                                <div className="relative z-10 mt-6 grid grid-cols-3 gap-3 border-t border-slate-800/80 pt-5">
                                    {premio.imagenes.map((img) => (
                                        <div
                                            key={img.id}
                                            className="flex h-24 items-center justify-center overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-2"
                                        >
                                            <AnimacionImagen
                                                src={img.url}
                                                alt={premio.titulo}
                                                animacion={img.animacion}
                                                className="h-full w-full object-contain"
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Detalles y fechas */}
                        <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/50 p-6">
                            <div>
                                <h1 className="text-2xl font-black text-white sm:text-3xl">
                                    {premio.titulo}
                                </h1>
                                {premio.subtitulo && (
                                    <p className="mt-1.5 text-sm text-slate-300">
                                        {premio.subtitulo}
                                    </p>
                                )}
                            </div>

                            {premio.mostrarContador && (
                                <ContadorRegresivo
                                    fechaObjetivo={premio.fechaSorteo.toISOString()}
                                    colorPrimario={config.colorPrimario}
                                    etiqueta="Tiempo restante para el sorteo"
                                />
                            )}

                            {premio.descripcion && (
                                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
                                    {premio.descripcion}
                                </p>
                            )}

                            <div className="grid gap-3 border-t border-slate-800 pt-4 sm:grid-cols-2">
                                <div className="flex items-start gap-2.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                                    <Calendar
                                        className="mt-0.5 h-4 w-4 shrink-0"
                                        style={{ color: config.colorPrimario }}
                                    />
                                    <div>
                                        <p className="text-[11px] uppercase tracking-wider text-slate-400">
                                            Fecha del Sorteo
                                        </p>
                                        <p className="text-xs font-bold text-white">
                                            {formatearFechaLarga(premio.fechaSorteo)}
                                        </p>
                                    </div>
                                </div>

                                {premio.fechaEntrega && (
                                    <div className="flex items-start gap-2.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                                        <Gift className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                                        <div>
                                            <p className="text-[11px] uppercase tracking-wider text-slate-400">
                                                Fecha de Entrega
                                            </p>
                                            <p className="text-xs font-bold text-white">
                                                {formatearFechaLarga(premio.fechaEntrega)}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Bloque informativo de escala de descuentos por referidos */}
                            {premio.esDePago &&
                                premio.usaEscalaPrecios &&
                                escalaPrecios.length > 0 && (
                                    <div className="space-y-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
                                        <div className="flex items-center gap-2 text-sm font-extrabold text-sky-300">
                                            <TrendingDown className="h-4 w-4 shrink-0" />
                                            <span>¡Paga menos inscribiendo a tus amigos!</span>
                                        </div>

                                        <div className="grid gap-2 sm:grid-cols-2">
                                            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs">
                                                <span className="text-slate-300">1 participante</span>
                                                <strong className="font-mono text-white">
                                                    S/ {precioBaseNum.toFixed(2)} c/u
                                                </strong>
                                            </div>

                                            {escalaPrecios.map((tramo) => {
                                                const precioEfectivo =
                                                    precioMinimoNum > 0
                                                        ? Math.max(precioMinimoNum, tramo.precio)
                                                        : tramo.precio;
                                                return (
                                                    <div
                                                        key={tramo.minPersonas}
                                                        className="flex items-center justify-between rounded-xl border border-sky-500/30 bg-slate-950/80 px-3 py-2 text-xs"
                                                    >
                                                        <span className="text-sky-200">
                                                            Desde {tramo.minPersonas} pers.
                                                        </span>
                                                        <strong className="font-mono text-emerald-300">
                                                            S/ {precioEfectivo.toFixed(2)} c/u
                                                        </strong>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <p className="text-[11px] leading-relaxed text-sky-100/80">
                                            {premio.descuentoAplicaATitular
                                                ? "El descuento aplica a todo el grupo (incluido tú) y mantienes tu tarifa reducida si compras más tickets después."
                                                : "El titular paga la tarifa regular y tus referidos obtienen el precio rebajado."}
                                            {precioMinimoNum > 0
                                                ? ` Tarifa mínima por ticket: S/ ${precioMinimoNum.toFixed(2)}.`
                                                : ""}
                                        </p>
                                    </div>
                                )}

                            {/* Bloque informativo de promoción por referidos */}
                            {premio.usaReferidos && (
                                <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                                    <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
                                        <Users className="h-4 w-4 shrink-0" />
                                        <span>Promoción Especial por Referidos</span>
                                    </div>
                                    <p className="text-xs leading-relaxed text-emerald-100">
                                        Al inscribirte recibirás tu propio código personal (ej.{" "}
                                        <strong className="font-mono">ES198</strong>). Si refieres a{" "}
                                        <strong>{premio.metaReferidos} personas</strong>{" "}
                                        {premio.incluyePropioEnMeta
                                            ? `(completando ${totalMetaVisual} contigo)`
                                            : ""}
                                        , ganas automáticamente sin sorteos:{" "}
                                        <strong className="text-white">
                                            {premio.premioAutomaticoReferido || "Premio directo"}
                                        </strong>
                                        .
                                    </p>
                                    {premio.sorteoExtraReferidos &&
                                        premio.premioSorteoReferidos && (
                                            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                                                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                                                ¡Además entras al sorteo exclusivo de:{" "}
                                                {premio.premioSorteoReferidos}!
                                            </p>
                                        )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Columna derecha: Formulario de inscripción */}
                    <div className="lg:col-span-6">
                        {premio.estado !== "ACTIVO" ? (
                            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center">
                                <h2 className="text-xl font-black text-white">
                                    Inscripciones cerradas
                                </h2>
                                <p className="mt-2 text-sm text-slate-400">
                                    Este premio se encuentra en estado{" "}
                                    <strong className="text-slate-200">{premio.estado}</strong>.
                                    Puedes consultar tus tickets ingresando tu DNI.
                                </p>
                                <Link
                                    href="/consultar"
                                    style={{ backgroundColor: config.colorPrimario }}
                                    className="mt-5 inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold text-slate-950"
                                >
                                    Consultar mis tickets
                                </Link>
                            </div>
                        ) : (
                            <FormularioInscripcion
                                premio={{
                                    id: premio.id,
                                    slug: premio.slug,
                                    titulo: premio.titulo,
                                    esDePago: premio.esDePago,
                                    precioTicket: precioBaseNum,
                                    permitirMultiplesTickets: premio.permitirMultiplesTickets,
                                    maxTicketsTotal: premio.maxTicketsTotal,
                                    maxTicketsPorPersona: premio.maxTicketsPorPersona,
                                    ticketsEmitidos: premio._count.tickets,
                                    usaReferidos: premio.usaReferidos,
                                    metaReferidos: premio.metaReferidos,
                                    incluyePropioEnMeta: premio.incluyePropioEnMeta,
                                    premioAutomaticoReferido: premio.premioAutomaticoReferido,
                                    sorteoExtraReferidos: premio.sorteoExtraReferidos,
                                    premioSorteoReferidos: premio.premioSorteoReferidos,
                                    usaEscalaPrecios: premio.usaEscalaPrecios,
                                    escalaPrecios,
                                    precioMinimoTicket: precioMinimoNum,
                                    descuentoAplicaATitular: premio.descuentoAplicaATitular,
                                    permiteInscripcionGrupal: premio.permiteInscripcionGrupal,
                                    terminosEspecificos: premio.terminosEspecificos,
                                }}
                                metodosPago={metodosPago}
                                colorPrimario={config.colorPrimario}
                                terminosGenerales={config.terminosGenerales}
                                escaneoFintaActivo={escaneoFintaActivo}
                                escaneoFintaProbabilidad={escaneoFintaProbabilidad}
                                codigoReferidoInicial={codigoRefInicial}
                            />
                        )}
                    </div>
                </div>
            </main>

            <FooterPublico config={config} />
        </div>
    );
}