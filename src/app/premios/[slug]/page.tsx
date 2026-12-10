import Link from "next/link";
import { notFound } from "next/navigation";
import {
    ArrowLeft,
    Calendar,
    Clock,
    ExternalLink,
    Gift,
    Sparkles,
    Tag,
    Ticket,
    TrendingDown,
    Tv,
    Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { obtenerConfigPublicaExtendida } from "@/lib/inscripciones-service";
import {
    normalizarDescuentoCantidad,
    normalizarEscalaPrecios,
} from "@/lib/precios-referidos";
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
        hour12: true,
    }).format(fecha);
}

function formatearFechaCompacta(fecha: Date): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    }).format(fecha);
}

export default async function DetallePremioPage({
    params,
    searchParams,
}: {
    params: { slug: string };
    searchParams: { ref?: string; ir?: string };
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

    const esProximamente = premio.estado === "PROXIMAMENTE";

    const totalMetaVisual = premio.incluyePropioEnMeta
        ? premio.metaReferidos + 1
        : premio.metaReferidos;

    const escalaPrecios = normalizarEscalaPrecios(premio.escalaPrecios);
    const escalaDescuentoCantidad = normalizarDescuentoCantidad(
        premio.escalaDescuentoCantidad
    );
    const precioBaseNum = Number(premio.precioTicket);
    const precioMinimoNum = Number(premio.precioMinimoTicket);

    const codigoRefInicial =
        typeof searchParams.ref === "string" ? searchParams.ref : "";
    const enfocarDniInicial = searchParams.ir === "dni" || !premio.esDePago;

    return (
        <div className="flex min-h-screen flex-col bg-[#090d16] text-slate-100">
            <NavbarPublico config={config} />

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                <div className="mb-4 sm:mb-6">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Volver a todos los premios
                    </Link>
                </div>

                {/* Resumen compacto con miniatura al costado (visible en celular antes del formulario) */}
                <div className="mb-5 flex items-center gap-3.5 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900/80 to-slate-950 p-3 shadow-lg lg:hidden">
                    <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-1.5">
                        <div
                            className="pointer-events-none absolute h-14 w-14 rounded-full opacity-25 blur-xl"
                            style={{
                                backgroundColor: esProximamente
                                    ? "#a855f7"
                                    : config.colorPrimario,
                            }}
                        />
                        <AnimacionImagen
                            src={premio.imagenPrincipalUrl}
                            alt={premio.titulo}
                            animacion="NINGUNA"
                            className="relative z-10 h-full w-full object-contain"
                        />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {esProximamente ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-purple-400/50 bg-purple-500/20 px-2.5 py-0.5 text-[10px] font-black uppercase text-purple-200">
                                    <Clock className="h-3 w-3" />
                                    Próximamente
                                </span>
                            ) : premio.esDePago ? (
                                <span
                                    className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950"
                                    style={{ backgroundColor: config.colorPrimario }}
                                >
                                    S/ {precioBaseNum.toFixed(2)}
                                </span>
                            ) : (
                                <span className="rounded-full bg-emerald-400 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                                    GRATIS
                                </span>
                            )}

                            {!esProximamente && (
                                <span className="font-mono text-[10px] font-semibold text-slate-400">
                                    {premio.serieTicket}
                                </span>
                            )}
                        </div>

                        <h1 className="line-clamp-2 text-sm font-black leading-tight text-white">
                            {premio.titulo}
                        </h1>

                        {!esProximamente && (
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-300">
                                <span className="inline-flex items-center gap-1">
                                    <Calendar
                                        className="h-3 w-3 shrink-0"
                                        style={{ color: config.colorPrimario }}
                                    />
                                    {formatearFechaCompacta(premio.fechaSorteo)}
                                </span>

                                {premio.canalSorteoUrl ? (
                                    <a
                                        href={premio.canalSorteoUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-bold text-sky-300 underline decoration-sky-400/50"
                                    >
                                        <Tv className="h-3 w-3 shrink-0" />
                                        {premio.canalSorteoNombre || "En vivo"}
                                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                    </a>
                                ) : premio.canalSorteoNombre ? (
                                    <span className="inline-flex items-center gap-1 font-semibold text-sky-300">
                                        <Tv className="h-3 w-3 shrink-0" />
                                        {premio.canalSorteoNombre}
                                    </span>
                                ) : null}
                            </div>
                        )}

                        <a
                            href="#detalles-premio"
                            className="inline-block text-[11px] font-semibold text-slate-400 underline hover:text-white"
                        >
                            Ver fotos y detalles abajo ↓
                        </a>
                    </div>
                </div>

                <div className="grid gap-8 lg:grid-cols-12">
                    {/* Columna 1 (primero en celular y a la izquierda en PC): Formulario / Estado */}
                    <div className="lg:col-span-6">
                        {esProximamente ? (
                            <div className="space-y-5 rounded-3xl border border-purple-500/35 bg-gradient-to-b from-purple-950/30 via-slate-900/80 to-slate-950 p-8 text-center shadow-2xl">
                                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-purple-400/40 bg-purple-500/15 text-purple-300">
                                    <Clock className="h-8 w-8" />
                                </div>

                                <div className="space-y-2">
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/15 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-purple-200">
                                        <Sparkles className="h-3.5 w-3.5" />
                                        Próximo Lanzamiento
                                    </span>
                                    <h2 className="text-2xl font-black text-white">
                                        ¡Este premio llega muy pronto!
                                    </h2>
                                    <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-300">
                                        Estamos afinando la fecha oficial del sorteo, el precio de
                                        los tickets y las promociones especiales. Mantente atento a
                                        nuestros canales oficiales para ser de los primeros en
                                        participar.
                                    </p>
                                </div>

                                {premio.canalSorteoUrl && (
                                    <a
                                        href={premio.canalSorteoUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 rounded-2xl border border-sky-500/40 bg-sky-500/15 px-5 py-3 text-xs font-extrabold text-sky-200 transition hover:bg-sky-500/25"
                                    >
                                        <Tv className="h-4 w-4 text-sky-400" />
                                        Seguir {premio.canalSorteoNombre || "nuestro canal"}
                                        <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                )}

                                <div className="pt-2">
                                    <Link
                                        href="/#premios"
                                        style={{ backgroundColor: config.colorPrimario }}
                                        className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg transition hover:brightness-110"
                                    >
                                        Ver sorteos activos hoy
                                    </Link>
                                </div>
                            </div>
                        ) : premio.estado !== "ACTIVO" ? (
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
                                    usaDescuentoCantidad: premio.usaDescuentoCantidad,
                                    escalaDescuentoCantidad,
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
                                enfocarDniInicial={enfocarDniInicial}
                            />
                        )}
                    </div>

                    {/* Columna 2 (debajo en celular y a la derecha en PC): Visual grande y detalles */}
                    <div id="detalles-premio" className="space-y-6 lg:col-span-6">
                        <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 via-slate-900/70 to-slate-950 p-6 sm:p-8">
                            <div
                                className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl"
                                style={{
                                    backgroundColor: esProximamente
                                        ? "#a855f7"
                                        : config.colorPrimario,
                                }}
                            />

                            <div className="relative z-10 mb-4 flex flex-wrap gap-2">
                                {esProximamente ? (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/50 bg-purple-500/20 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-purple-200">
                                        <Clock className="h-3.5 w-3.5" />
                                        PRÓXIMAMENTE
                                    </span>
                                ) : (
                                    <>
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
                                    </>
                                )}
                            </div>

                            <div className="relative z-10 flex h-64 items-center justify-center sm:h-80">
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

                        {/* Detalles, fecha/hora, canal en vivo y promociones */}
                        <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/50 p-6">
                            <div>
                                <h2 className="text-2xl font-black text-white sm:text-3xl">
                                    {premio.titulo}
                                </h2>
                                {premio.subtitulo && (
                                    <p className="mt-1.5 text-sm text-slate-300">
                                        {premio.subtitulo}
                                    </p>
                                )}
                            </div>

                            {!esProximamente && premio.mostrarContador && (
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

                            {/* Fechas + Canal en 1 clic */}
                            {!esProximamente && (
                                <div className="grid gap-3 border-t border-slate-800 pt-4 sm:grid-cols-2">
                                    <div className="flex items-start gap-2.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                                        <Calendar
                                            className="mt-0.5 h-4 w-4 shrink-0"
                                            style={{ color: config.colorPrimario }}
                                        />
                                        <div>
                                            <p className="text-[11px] uppercase tracking-wider text-slate-400">
                                                Fecha y Hora del Sorteo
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

                                    {(premio.canalSorteoNombre || premio.canalSorteoUrl) && (
                                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 sm:col-span-2">
                                            <div className="flex items-center gap-2.5">
                                                <Tv className="h-5 w-5 shrink-0 text-sky-400" />
                                                <div>
                                                    <p className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                                                        Transmisión del Sorteo en Vivo
                                                    </p>
                                                    <p className="text-xs font-extrabold text-white">
                                                        {premio.canalSorteoNombre || "Canal oficial"}
                                                    </p>
                                                </div>
                                            </div>

                                            {premio.canalSorteoUrl && (
                                                <a
                                                    href={premio.canalSorteoUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-sky-400"
                                                >
                                                    Ir al canal
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                </a>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Bloque informativo: Descuento por cantidad de tickets (sin referidos) */}
                            {!esProximamente &&
                                premio.esDePago &&
                                premio.usaDescuentoCantidad &&
                                escalaDescuentoCantidad.length > 0 && (
                                    <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                                        <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
                                            <Tag className="h-4 w-4 shrink-0" />
                                            <span>
                                                ¡Descuentos automáticos por cantidad de tickets!
                                            </span>
                                        </div>

                                        <div className="grid gap-2 sm:grid-cols-2">
                                            {escalaDescuentoCantidad.map((tramo) => (
                                                <div
                                                    key={tramo.minTickets}
                                                    className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-slate-950/80 px-3 py-2 text-xs"
                                                >
                                                    <span className="text-emerald-100">
                                                        Desde {tramo.minTickets} tickets
                                                    </span>
                                                    <strong className="font-mono text-emerald-300">
                                                        -S/ {tramo.descuentoSoles.toFixed(2)}
                                                    </strong>
                                                </div>
                                            ))}
                                        </div>

                                        <p className="text-[11px] leading-relaxed text-emerald-100/80">
                                            Sin necesidad de referidos: solo elige tu cantidad de
                                            tickets en el formulario y el descuento se aplica al
                                            instante sobre tu total.
                                        </p>
                                    </div>
                                )}

                            {/* Bloque informativo de escala de descuentos por referidos */}
                            {!esProximamente &&
                                premio.esDePago &&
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
                            {!esProximamente && premio.usaReferidos && (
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
                </div>
            </main>

            <FooterPublico config={config} />
        </div>
    );
}