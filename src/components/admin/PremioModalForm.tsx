"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { EstadoPremio, TipoAnimacion } from "@prisma/client";
import {
    X,
    Loader2,
    AlertCircle,
    Gift,
    Calendar,
    Ticket,
    Users,
    FileText,
    Image as ImageIcon,
    Plus,
    Trash2,
    Sparkles,
    TrendingDown,
} from "lucide-react";
import SubirImagenControl from "@/components/admin/SubirImagenControl";
import AnimacionImagen from "@/components/public/AnimacionImagen";
import {
    formatearCodigoTicket,
    generarSlug,
    OPCIONES_ANIMACION,
    OPCIONES_ESTADO_PREMIO,
} from "@/lib/tickets-format";
import {
    calcularPrecioConReferidos,
    type TramoPrecioReferido,
} from "@/lib/precios-referidos";

export interface PremioImagenItem {
    id?: string;
    url: string;
    path: string | null;
    animacion: TipoAnimacion;
    orden: number;
}

export interface PremioAdminItem {
    id: string;
    slug: string;
    titulo: string;
    subtitulo: string;
    descripcion: string;
    imagenPrincipalUrl: string;
    imagenPrincipalPath: string | null;
    animacionImagen: TipoAnimacion;
    estado: EstadoPremio;
    destacado: boolean;
    orden: number;
    mostrarContador: boolean;
    mostrarStock: boolean;
    fechaInicio: string;
    fechaSorteo: string;
    fechaEntrega: string | null;
    esDePago: boolean;
    precioTicket: number;
    permitirMultiplesTickets: boolean;
    maxTicketsTotal: number | null;
    maxTicketsPorPersona: number;
    usaReferidos: boolean;
    metaReferidos: number;
    incluyePropioEnMeta: boolean;
    premioAutomaticoReferido: string;
    sorteoExtraReferidos: boolean;
    premioSorteoReferidos: string;
    usaEscalaPrecios: boolean;
    escalaPrecios: TramoPrecioReferido[];
    precioMinimoTicket: number;
    descuentoAplicaATitular: boolean;
    permiteInscripcionGrupal: boolean;
    serieTicket: string;
    separadorTicket: string;
    longitudCorrelativo: number;
    ultimoCorrelativo: number;
    terminosEspecificos: string;
    imagenes: PremioImagenItem[];
    ticketsCount: number;
    inscripcionesCount: number;
    createdAt: string;
    updatedAt: string;
}

interface PremioModalFormProps {
    premioEditar: PremioAdminItem | null;
    colorPrimario: string;
    onCerrar: () => void;
    onGuardado: (premio: PremioAdminItem, esEdicion: boolean) => void;
}

function isoADateTimeLocal(iso: string | null | undefined): string {
    if (!iso) return "";
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) return "";
    const offset = fecha.getTimezoneOffset();
    const local = new Date(fecha.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
}

function dateTimeLocalAIso(valor: string): string | null {
    if (!valor) return null;
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return null;
    return fecha.toISOString();
}

export default function PremioModalForm({
    premioEditar,
    colorPrimario,
    onCerrar,
    onGuardado,
}: PremioModalFormProps) {
    const esEdicion = Boolean(premioEditar);
    const inputGaleriaRef = useRef<HTMLInputElement | null>(null);

    const ahoraLocal = isoADateTimeLocal(new Date().toISOString());
    const enQuinceDiasLocal = isoADateTimeLocal(
        new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString()
    );

    const [titulo, setTitulo] = useState(premioEditar?.titulo || "");
    const [slug, setSlug] = useState(premioEditar?.slug || "");
    const [slugManual, setSlugManual] = useState(esEdicion);
    const [subtitulo, setSubtitulo] = useState(premioEditar?.subtitulo || "");
    const [descripcion, setDescripcion] = useState(premioEditar?.descripcion || "");
    const [imagenPrincipalUrl, setImagenPrincipalUrl] = useState<string | null>(
        premioEditar?.imagenPrincipalUrl || null
    );
    const [imagenPrincipalPath, setImagenPrincipalPath] = useState<string | null>(
        premioEditar?.imagenPrincipalPath || null
    );
    const [animacionImagen, setAnimacionImagen] = useState<TipoAnimacion>(
        premioEditar?.animacionImagen || "FLOTAR"
    );
    const [estado, setEstado] = useState<EstadoPremio>(
        premioEditar?.estado || "ACTIVO"
    );
    const [destacado, setDestacado] = useState(premioEditar?.destacado ?? false);
    const [orden, setOrden] = useState(premioEditar?.orden ?? 0);

    const [mostrarContador, setMostrarContador] = useState(
        premioEditar?.mostrarContador ?? true
    );
    const [mostrarStock, setMostrarStock] = useState(
        premioEditar?.mostrarStock ?? true
    );
    const [fechaInicio, setFechaInicio] = useState(
        premioEditar ? isoADateTimeLocal(premioEditar.fechaInicio) : ahoraLocal
    );
    const [fechaSorteo, setFechaSorteo] = useState(
        premioEditar
            ? isoADateTimeLocal(premioEditar.fechaSorteo)
            : enQuinceDiasLocal
    );
    const [fechaEntrega, setFechaEntrega] = useState(
        premioEditar ? isoADateTimeLocal(premioEditar.fechaEntrega) : ""
    );

    const [esDePago, setEsDePago] = useState(premioEditar?.esDePago ?? true);
    const [precioTicket, setPrecioTicket] = useState(
        premioEditar ? String(premioEditar.precioTicket) : "20"
    );
    const [permitirMultiplesTickets, setPermitirMultiplesTickets] = useState(
        premioEditar?.permitirMultiplesTickets ?? true
    );
    const [maxTicketsTotal, setMaxTicketsTotal] = useState(
        premioEditar?.maxTicketsTotal ? String(premioEditar.maxTicketsTotal) : ""
    );
    const [maxTicketsPorPersona, setMaxTicketsPorPersona] = useState(
        String(premioEditar?.maxTicketsPorPersona ?? 0)
    );

    const [usaReferidos, setUsaReferidos] = useState(
        premioEditar?.usaReferidos ?? false
    );
    const [metaReferidos, setMetaReferidos] = useState(
        String(premioEditar?.metaReferidos ?? 9)
    );
    const [incluyePropioEnMeta, setIncluyePropioEnMeta] = useState(
        premioEditar?.incluyePropioEnMeta ?? true
    );
    const [premioAutomaticoReferido, setPremioAutomaticoReferido] = useState(
        premioEditar?.premioAutomaticoReferido || ""
    );
    const [sorteoExtraReferidos, setSorteoExtraReferidos] = useState(
        premioEditar?.sorteoExtraReferidos ?? false
    );
    const [premioSorteoReferidos, setPremioSorteoReferidos] = useState(
        premioEditar?.premioSorteoReferidos || ""
    );

    // Escala dinámica de precios por referidos y pago grupal
    const [permiteInscripcionGrupal, setPermiteInscripcionGrupal] = useState(
        premioEditar?.permiteInscripcionGrupal ?? false
    );
    const [usaEscalaPrecios, setUsaEscalaPrecios] = useState(
        premioEditar?.usaEscalaPrecios ?? false
    );
    const [precioMinimoTicket, setPrecioMinimoTicket] = useState(
        premioEditar ? String(premioEditar.precioMinimoTicket) : "10"
    );
    const [descuentoAplicaATitular, setDescuentoAplicaATitular] = useState(
        premioEditar?.descuentoAplicaATitular ?? true
    );
    const [escalaPrecios, setEscalaPrecios] = useState<TramoPrecioReferido[]>(
        premioEditar?.escalaPrecios && premioEditar.escalaPrecios.length > 0
            ? premioEditar.escalaPrecios
            : [
                { minPersonas: 5, precio: 10 },
                { minPersonas: 10, precio: 5 },
            ]
    );

    const [serieTicket, setSerieTicket] = useState(
        premioEditar?.serieTicket || "E001"
    );
    const [separadorTicket, setSeparadorTicket] = useState(
        premioEditar?.separadorTicket ?? "-"
    );
    const [longitudCorrelativo, setLongitudCorrelativo] = useState(
        String(premioEditar?.longitudCorrelativo ?? 5)
    );

    const [terminosEspecificos, setTerminosEspecificos] = useState(
        premioEditar?.terminosEspecificos || ""
    );
    const [imagenes, setImagenes] = useState<PremioImagenItem[]>(
        premioEditar?.imagenes || []
    );

    const [subiendoGaleria, setSubiendoGaleria] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleTituloChange = (valor: string) => {
        setTitulo(valor);
        if (!slugManual) {
            setSlug(generarSlug(valor));
        }
    };

    const agregarTramoEscala = () => {
        const ultimo = escalaPrecios[escalaPrecios.length - 1];
        const nuevoMin = ultimo ? ultimo.minPersonas + 5 : 5;
        const nuevoPrecio = ultimo
            ? Math.max(1, ultimo.precio - 2)
            : Math.max(1, Number(precioTicket) / 2 || 10);
        setEscalaPrecios((prev) => [
            ...prev,
            { minPersonas: nuevoMin, precio: nuevoPrecio },
        ]);
    };

    const actualizarTramoEscala = (
        idx: number,
        campo: keyof TramoPrecioReferido,
        valor: number
    ) => {
        setEscalaPrecios((prev) =>
            prev.map((tramo, i) =>
                i === idx ? { ...tramo, [campo]: valor } : tramo
            )
        );
    };

    const eliminarTramoEscala = (idx: number) => {
        setEscalaPrecios((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleSubirImagenGaleria = async (e: ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setError(null);
        setSubiendoGaleria(true);

        try {
            const nuevas: PremioImagenItem[] = [];
            for (let i = 0; i < files.length; i++) {
                const formData = new FormData();
                formData.append("file", files[i]);
                formData.append("carpeta", "premios");
                formData.append("prefijo", "galeria");

                const res = await fetch("/api/admin/upload", {
                    method: "POST",
                    body: formData,
                });
                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || "No se pudo subir una imagen.");
                }

                nuevas.push({
                    url: data.url,
                    path: data.path,
                    animacion: "NINGUNA",
                    orden: imagenes.length + i,
                });
            }

            setImagenes((prev) => [...prev, ...nuevas]);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Error al subir imágenes de galería."
            );
        } finally {
            setSubiendoGaleria(false);
            if (inputGaleriaRef.current) {
                inputGaleriaRef.current.value = "";
            }
        }
    };

    const eliminarImagenGaleria = (indice: number) => {
        setImagenes((prev) =>
            prev
                .filter((_, idx) => idx !== indice)
                .map((item, idx) => ({ ...item, orden: idx }))
        );
    };

    const actualizarAnimacionGaleria = (
        indice: number,
        animacion: TipoAnimacion
    ) => {
        setImagenes((prev) =>
            prev.map((item, idx) =>
                idx === indice ? { ...item, animacion } : item
            )
        );
    };

    const vistaPreviaTicket = formatearCodigoTicket(
        serieTicket,
        separadorTicket,
        Number(longitudCorrelativo) || 5,
        (premioEditar?.ultimoCorrelativo ?? 0) + 1
    );

    const metaNum = Math.max(1, Number(metaReferidos) || 1);
    const totalParticipantesMeta = incluyePropioEnMeta ? metaNum + 1 : metaNum;

    // Simulación rápida de ejemplo para mostrarle al admin cómo cobrará el sistema
    const simulacionCinco = calcularPrecioConReferidos({
        esDePago,
        precioBase: Number(precioTicket) || 0,
        usaEscalaPrecios,
        escalaPrecios,
        precioMinimoTicket: Number(precioMinimoTicket) || 0,
        descuentoAplicaATitular,
        referidosPreviosAprobados: 0,
        cantidadTicketsTitular: 1,
        cantidadReferidosEnLote: 4,
    });

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        if (!imagenPrincipalUrl) {
            setError("Sube primero la imagen principal del premio (PNG recomendado).");
            return;
        }

        const inicioIso = dateTimeLocalAIso(fechaInicio);
        const sorteoIso = dateTimeLocalAIso(fechaSorteo);
        const entregaIso = fechaEntrega ? dateTimeLocalAIso(fechaEntrega) : null;

        if (!inicioIso || !sorteoIso) {
            setError("Ingresa fechas válidas de inicio y sorteo.");
            return;
        }

        setGuardando(true);

        try {
            const payload = {
                titulo: titulo.trim(),
                slug: slug.trim() || generarSlug(titulo),
                subtitulo: subtitulo.trim() || null,
                descripcion: descripcion.trim() || null,
                imagenPrincipalUrl,
                imagenPrincipalPath,
                animacionImagen,
                estado,
                destacado,
                orden: Math.max(0, Number(orden) || 0),
                mostrarContador,
                mostrarStock,
                fechaInicio: inicioIso,
                fechaSorteo: sorteoIso,
                fechaEntrega: entregaIso,
                esDePago,
                precioTicket: esDePago ? Number(precioTicket) || 0 : 0,
                permitirMultiplesTickets,
                maxTicketsTotal:
                    maxTicketsTotal.trim() !== "" && Number(maxTicketsTotal) > 0
                        ? Math.floor(Number(maxTicketsTotal))
                        : null,
                maxTicketsPorPersona: Math.max(
                    0,
                    Math.floor(Number(maxTicketsPorPersona) || 0)
                ),
                usaReferidos,
                metaReferidos: metaNum,
                incluyePropioEnMeta,
                premioAutomaticoReferido: premioAutomaticoReferido.trim() || null,
                sorteoExtraReferidos,
                premioSorteoReferidos: premioSorteoReferidos.trim() || null,
                usaEscalaPrecios: esDePago ? usaEscalaPrecios : false,
                escalaPrecios:
                    esDePago && usaEscalaPrecios
                        ? escalaPrecios.map((t) => ({
                            minPersonas: Math.max(1, Math.floor(Number(t.minPersonas) || 1)),
                            precio: Math.max(0, Number(t.precio) || 0),
                        }))
                        : [],
                precioMinimoTicket:
                    esDePago && usaEscalaPrecios
                        ? Math.max(0, Number(precioMinimoTicket) || 0)
                        : 0,
                descuentoAplicaATitular,
                permiteInscripcionGrupal,
                serieTicket: serieTicket.trim().toUpperCase(),
                separadorTicket,
                longitudCorrelativo: Math.min(
                    10,
                    Math.max(2, Math.floor(Number(longitudCorrelativo) || 5))
                ),
                terminosEspecificos: terminosEspecificos.trim() || null,
                imagenes: imagenes.map((img, idx) => ({
                    url: img.url,
                    path: img.path,
                    animacion: img.animacion,
                    orden: idx,
                })),
            };

            const url = esEdicion
                ? `/api/admin/premios/${premioEditar!.id}`
                : "/api/admin/premios";
            const method = esEdicion ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "No se pudo guardar el premio.");
                setGuardando(false);
                return;
            }

            onGuardado(data.premio as PremioAdminItem, esEdicion);
        } catch {
            setError("Error de conexión al guardar el premio.");
            setGuardando(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
            <div
                className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                onClick={onCerrar}
            />

            <div className="relative z-10 flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-2xl">
                {/* Cabecera modal */}
                <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
                    <div className="flex items-center gap-2.5">
                        <Gift className="h-5 w-5" style={{ color: colorPrimario }} />
                        <h2 className="text-base font-bold text-white">
                            {esEdicion
                                ? `Editar Premio: ${premioEditar?.titulo}`
                                : "Crear Nuevo Premio / Promoción"}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onCerrar}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                        aria-label="Cerrar modal"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Cuerpo scrollable */}
                <form
                    onSubmit={handleSubmit}
                    className="flex-1 space-y-6 overflow-y-auto p-6"
                >
                    {error && (
                        <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* SECCIÓN 1: DATOS PRINCIPALES */}
                    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                            <Gift className="h-4 w-4 text-amber-400" />
                            1. Información General
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Título del Premio *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={titulo}
                                    onChange={(e) => handleTituloChange(e.target.value)}
                                    placeholder="Ej: Moto Lineal 0 KM + Casaca Exclusiva"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    URL amigable (slug)
                                </label>
                                <input
                                    type="text"
                                    value={slug}
                                    onChange={(e) => {
                                        setSlugManual(true);
                                        setSlug(generarSlug(e.target.value));
                                    }}
                                    placeholder="moto-lineal-0km"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-slate-200 outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <label className="text-xs font-semibold text-slate-300">
                                    Subtítulo corto (gancho comercial)
                                </label>
                                <input
                                    type="text"
                                    value={subtitulo}
                                    onChange={(e) => setSubtitulo(e.target.value)}
                                    placeholder="Ej: Participa desde S/ 20 o suma 4 amigos y paga solo S/ 10 cada uno"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5 sm:col-span-2">
                                <label className="text-xs font-semibold text-slate-300">
                                    Descripción detallada
                                </label>
                                <textarea
                                    rows={3}
                                    value={descripcion}
                                    onChange={(e) => setDescripcion(e.target.value)}
                                    placeholder="Describe características del premio, cómo funciona la entrega, etc."
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Estado de publicación
                                </label>
                                <select
                                    value={estado}
                                    onChange={(e) => setEstado(e.target.value as EstadoPremio)}
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                >
                                    {OPCIONES_ESTADO_PREMIO.map((op) => (
                                        <option key={op.valor} value={op.valor}>
                                            {op.etiqueta}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Orden visual
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={orden}
                                        onChange={(e) => setOrden(Number(e.target.value))}
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-slate-200">
                                    <input
                                        type="checkbox"
                                        checked={destacado}
                                        onChange={(e) => setDestacado(e.target.checked)}
                                        className="h-4 w-4 accent-amber-400"
                                    />
                                    Destacado
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* SECCIÓN 2: IMAGEN PNG ANIMADA Y GALERÍA */}
                    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                            <ImageIcon className="h-4 w-4 text-amber-400" />
                            2. Imagen Principal PNG, Animación y Galería
                        </h3>

                        <div className="grid gap-4 lg:grid-cols-12">
                            <div className="space-y-3 lg:col-span-7">
                                <SubirImagenControl
                                    etiqueta="Imagen Principal del Premio *"
                                    descripcion="PNG limpio sin fondo recomendado. Se optimiza automáticamente a KB."
                                    carpeta="premios"
                                    prefijo="premio-main"
                                    url={imagenPrincipalUrl}
                                    path={imagenPrincipalPath}
                                    onChange={({ url, path }) => {
                                        setImagenPrincipalUrl(url);
                                        setImagenPrincipalPath(path);
                                    }}
                                />

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Efecto de animación en portada y tarjetas
                                    </label>
                                    <select
                                        value={animacionImagen}
                                        onChange={(e) =>
                                            setAnimacionImagen(e.target.value as TipoAnimacion)
                                        }
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    >
                                        {OPCIONES_ANIMACION.map((op) => (
                                            <option key={op.valor} value={op.valor}>
                                                {op.etiqueta} — {op.descripcion}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-950 p-4 lg:col-span-5">
                                <span className="mb-2 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                    <Sparkles className="h-3 w-3 text-amber-400" />
                                    Vista previa en vivo
                                </span>
                                <div className="flex h-40 w-full items-center justify-center overflow-hidden">
                                    {imagenPrincipalUrl ? (
                                        <AnimacionImagen
                                            src={imagenPrincipalUrl}
                                            alt="Vista previa"
                                            animacion={animacionImagen}
                                            className="h-36 w-full object-contain"
                                        />
                                    ) : (
                                        <p className="text-xs text-slate-600">
                                            Sube una imagen para previsualizar la animación
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Galería adicional */}
                        <div className="space-y-3 border-t border-slate-800 pt-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold text-slate-200">
                                        Galería adicional de imágenes (opcional)
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                        Fotos extra del premio para mostrar dentro de su página de
                                        detalle.
                                    </p>
                                </div>
                                <div>
                                    <input
                                        ref={inputGaleriaRef}
                                        type="file"
                                        multiple
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={handleSubirImagenGaleria}
                                        className="hidden"
                                    />
                                    <button
                                        type="button"
                                        disabled={subiendoGaleria}
                                        onClick={() => inputGaleriaRef.current?.click()}
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
                                    >
                                        {subiendoGaleria ? (
                                            <>
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                Subiendo...
                                            </>
                                        ) : (
                                            <>
                                                <Plus className="h-3.5 w-3.5" />
                                                Agregar fotos
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {imagenes.length > 0 && (
                                <div className="grid gap-3 sm:grid-cols-3">
                                    {imagenes.map((img, idx) => (
                                        <div
                                            key={`${img.url}-${idx}`}
                                            className="space-y-2 rounded-xl border border-slate-800 bg-slate-950 p-2.5"
                                        >
                                            <div className="flex h-24 items-center justify-center overflow-hidden rounded-lg bg-slate-900 p-1">
                                                <img
                                                    src={img.url}
                                                    alt={`Galería ${idx + 1}`}
                                                    className="h-full w-full object-contain"
                                                />
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <select
                                                    value={img.animacion}
                                                    onChange={(e) =>
                                                        actualizarAnimacionGaleria(
                                                            idx,
                                                            e.target.value as TipoAnimacion
                                                        )
                                                    }
                                                    className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200"
                                                >
                                                    {OPCIONES_ANIMACION.map((op) => (
                                                        <option key={op.valor} value={op.valor}>
                                                            {op.etiqueta}
                                                        </option>
                                                    ))}
                                                </select>
                                                <button
                                                    type="button"
                                                    onClick={() => eliminarImagenGaleria(idx)}
                                                    className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                                                    aria-label="Eliminar imagen de galería"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* SECCIÓN 3: FECHAS Y CONTADOR */}
                    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                            <Calendar className="h-4 w-4 text-amber-400" />
                            3. Fechas del Sorteo y Entrega
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Fecha de inicio *
                                </label>
                                <input
                                    type="datetime-local"
                                    required
                                    value={fechaInicio}
                                    onChange={(e) => setFechaInicio(e.target.value)}
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Fecha y hora del sorteo *
                                </label>
                                <input
                                    type="datetime-local"
                                    required
                                    value={fechaSorteo}
                                    onChange={(e) => setFechaSorteo(e.target.value)}
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Fecha de entrega (opcional)
                                </label>
                                <input
                                    type="datetime-local"
                                    value={fechaEntrega}
                                    onChange={(e) => setFechaEntrega(e.target.value)}
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-amber-400"
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-5 pt-1">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-200">
                                <input
                                    type="checkbox"
                                    checked={mostrarContador}
                                    onChange={(e) => setMostrarContador(e.target.checked)}
                                    className="h-4 w-4 accent-amber-400"
                                />
                                Mostrar cuenta regresiva en el inicio
                            </label>

                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-200">
                                <input
                                    type="checkbox"
                                    checked={mostrarStock}
                                    onChange={(e) => setMostrarStock(e.target.checked)}
                                    className="h-4 w-4 accent-amber-400"
                                />
                                Mostrar barra de avance de tickets
                            </label>
                        </div>
                    </div>

                    {/* SECCIÓN 4: COSTO Y NOMENCLATURA DE TICKETS */}
                    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                            <Ticket className="h-4 w-4 text-amber-400" />
                            4. Modalidad de Pago y Nomenclatura de Tickets Únicos
                        </h3>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                                <div>
                                    <p className="text-xs font-bold text-white">
                                        ¿Este premio tiene costo por ticket?
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                        Si lo desactivas, será GRATIS y entregará ticket automático
                                        sin pedir comprobante de pago.
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={esDePago}
                                    onChange={(e) => setEsDePago(e.target.checked)}
                                    className="mt-1 h-5 w-5 accent-amber-400"
                                />
                            </label>

                            {esDePago ? (
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Precio base por ticket (S/) *
                                    </label>
                                    <input
                                        type="number"
                                        step="0.50"
                                        min="0.50"
                                        required
                                        value={precioTicket}
                                        onChange={(e) => setPrecioTicket(e.target.value)}
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>
                            ) : (
                                <div className="flex items-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
                                    Modalidad GRATUITA: el participante ingresa sus datos y
                                    recibe su ticket al instante.
                                </div>
                            )}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Stock máximo de tickets (vacío = ilimitado)
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    value={maxTicketsTotal}
                                    onChange={(e) => setMaxTicketsTotal(e.target.value)}
                                    placeholder="Ej: 1000"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Máximo por DNI (0 = sin límite)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={maxTicketsPorPersona}
                                    onChange={(e) => setMaxTicketsPorPersona(e.target.value)}
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-slate-200">
                                <input
                                    type="checkbox"
                                    checked={permitirMultiplesTickets}
                                    onChange={(e) =>
                                        setPermitirMultiplesTickets(e.target.checked)
                                    }
                                    className="h-4 w-4 accent-amber-400"
                                />
                                Permitir comprar varios tickets
                            </label>
                        </div>

                        {/* Nomenclatura personalizada */}
                        <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-bold text-amber-300">
                                    Nomenclatura de Tickets de este Premio
                                </p>
                                <span className="rounded-lg border border-amber-500/30 bg-slate-950 px-3 py-1 font-mono text-sm font-extrabold text-amber-400">
                                    Siguiente: {vistaPreviaTicket}
                                </span>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                                <div className="space-y-1">
                                    <label className="text-[11px] font-semibold text-slate-300">
                                        Serie (Ej: E001, B001, C125) *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        maxLength={20}
                                        value={serieTicket}
                                        onChange={(e) =>
                                            setSerieTicket(
                                                e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                                            )
                                        }
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[11px] font-semibold text-slate-300">
                                        Separador
                                    </label>
                                    <input
                                        type="text"
                                        maxLength={3}
                                        value={separadorTicket}
                                        onChange={(e) => setSeparadorTicket(e.target.value)}
                                        placeholder="-"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[11px] font-semibold text-slate-300">
                                        Dígitos correlativo (Ej: 5 = 00001)
                                    </label>
                                    <input
                                        type="number"
                                        min={2}
                                        max={10}
                                        value={longitudCorrelativo}
                                        onChange={(e) => setLongitudCorrelativo(e.target.value)}
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>
                            </div>

                            {esEdicion && (premioEditar?.ultimoCorrelativo ?? 0) > 0 && (
                                <p className="text-[11px] text-amber-200/80">
                                    Ya existen {premioEditar?.ultimoCorrelativo} tickets
                                    correlativos emitidos en este premio. Cualquier ajuste
                                    aplicará a partir del siguiente ticket.
                                </p>
                            )}
                        </div>
                    </div>

                    {/* SECCIÓN 5: SISTEMA DE REFERIDOS Y PRECIOS ESCALONADOS */}
                    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                                <Users className="h-4 w-4 text-emerald-400" />
                                5. Referidos, Pago Grupal y Precios Escalonados
                            </h3>
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-emerald-300">
                                <input
                                    type="checkbox"
                                    checked={usaReferidos}
                                    onChange={(e) => setUsaReferidos(e.target.checked)}
                                    className="h-4 w-4 accent-emerald-400"
                                />
                                Activar sistema de referidos
                            </label>
                        </div>

                        {usaReferidos && (
                            <div className="space-y-4 border-t border-slate-800 pt-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-slate-300">
                                            Cantidad de referidos para meta automática
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={500}
                                            value={metaReferidos}
                                            onChange={(e) => setMetaReferidos(e.target.value)}
                                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                                        />
                                    </div>

                                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3">
                                        <input
                                            type="checkbox"
                                            checked={incluyePropioEnMeta}
                                            onChange={(e) => setIncluyePropioEnMeta(e.target.checked)}
                                            className="mt-0.5 h-4 w-4 accent-emerald-400"
                                        />
                                        <span className="text-xs text-slate-300">
                                            <strong className="block text-white">
                                                Incluye la propia inscripción en la meta
                                            </strong>
                                            Resumen visual: Tú + {metaNum} referidos ={" "}
                                            <strong>{totalParticipantesMeta} en total</strong>.
                                        </span>
                                    </label>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Premio automático al completar la meta (sin sorteos)
                                    </label>
                                    <input
                                        type="text"
                                        value={premioAutomaticoReferido}
                                        onChange={(e) =>
                                            setPremioAutomaticoReferido(e.target.value)
                                        }
                                        placeholder="Ej: 1 Casaca exclusiva gratis sin sorteos"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                                    />
                                </div>

                                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-white">
                                        <input
                                            type="checkbox"
                                            checked={sorteoExtraReferidos}
                                            onChange={(e) =>
                                                setSorteoExtraReferidos(e.target.checked)
                                            }
                                            className="h-4 w-4 accent-emerald-400"
                                        />
                                        Habilitar sorteo extra exclusivo entre quienes alcancen la
                                        meta
                                    </label>

                                    {sorteoExtraReferidos && (
                                        <input
                                            type="text"
                                            value={premioSorteoReferidos}
                                            onChange={(e) =>
                                                setPremioSorteoReferidos(e.target.value)
                                            }
                                            placeholder="Ej: Sorteo extra de una casa / TV / bono entre los que cumplan los 10"
                                            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
                                        />
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Pago grupal y precios dinámicos por cantidad de referidos */}
                        <div className="space-y-4 border-t border-slate-800 pt-4">
                            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                                <div>
                                    <p className="text-xs font-bold text-white">
                                        Permitir inscripción grupal (sumar amigos en el mismo pago)
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                        El titular registra a sus amigos (DNI, nombres, apellidos y
                                        WhatsApp de cada uno) y paga el total en un solo Yape/Plin.
                                        Cada uno recibe su ticket propio.
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={permiteInscripcionGrupal}
                                    onChange={(e) =>
                                        setPermiteInscripcionGrupal(e.target.checked)
                                    }
                                    className="mt-1 h-5 w-5 accent-amber-400"
                                />
                            </label>

                            {esDePago && (
                                <div className="space-y-4 rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <TrendingDown className="h-4 w-4 text-sky-400" />
                                            <p className="text-xs font-extrabold text-sky-300">
                                                Descuento Escalonado por Referidos y Tope Mínimo
                                            </p>
                                        </div>
                                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-sky-200">
                                            <input
                                                type="checkbox"
                                                checked={usaEscalaPrecios}
                                                onChange={(e) => setUsaEscalaPrecios(e.target.checked)}
                                                className="h-4 w-4 accent-sky-400"
                                            />
                                            Activar precios dinámicos
                                        </label>
                                    </div>

                                    {usaEscalaPrecios && (
                                        <div className="space-y-4 border-t border-sky-500/20 pt-4">
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-semibold text-slate-200">
                                                        Tope / Precio mínimo por ticket (S/)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step="0.50"
                                                        min="0"
                                                        value={precioMinimoTicket}
                                                        onChange={(e) =>
                                                            setPrecioMinimoTicket(e.target.value)
                                                        }
                                                        placeholder="Ej: 10 (0 = sin tope)"
                                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                                                    />
                                                    <p className="text-[11px] text-slate-400">
                                                        Ningún ticket bajará de este monto aunque el
                                                        participante siga sumando referidos o vuelva a
                                                        comprar.
                                                    </p>
                                                </div>

                                                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                                                    <input
                                                        type="checkbox"
                                                        checked={descuentoAplicaATitular}
                                                        onChange={(e) =>
                                                            setDescuentoAplicaATitular(e.target.checked)
                                                        }
                                                        className="mt-0.5 h-4 w-4 accent-sky-400"
                                                    />
                                                    <span className="text-xs text-slate-300">
                                                        <strong className="block text-white">
                                                            Aplicar descuento a todo el grupo (incluido
                                                            titular)
                                                        </strong>
                                                        Activado: si inscribes 4 amigos (5 total), todos
                                                        pagan tarifa reducida y cuando vuelvas a comprar
                                                        conservas tu tarifa desbloqueada. Desactivado: el
                                                        titular paga precio base y solo los referidos pagan
                                                        descuento.
                                                    </span>
                                                </label>
                                            </div>

                                            {/* Tramos editables */}
                                            <div className="space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <p className="text-xs font-bold text-white">
                                                        Tramos de precio (según total: titular + referidos
                                                        acumulados)
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={agregarTramoEscala}
                                                        className="inline-flex items-center gap-1 rounded-lg bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/30"
                                                    >
                                                        <Plus className="h-3.5 w-3.5" />
                                                        Agregar tramo
                                                    </button>
                                                </div>

                                                {escalaPrecios.length === 0 ? (
                                                    <p className="text-xs text-slate-400">
                                                        Agrega al menos un tramo (ej: desde 5 personas → S/
                                                        10).
                                                    </p>
                                                ) : (
                                                    <div className="space-y-2">
                                                        {escalaPrecios.map((tramo, idx) => (
                                                            <div
                                                                key={`tramo-${idx}`}
                                                                className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 p-2.5"
                                                            >
                                                                <div className="col-span-5 flex items-center gap-2">
                                                                    <span className="text-[11px] text-slate-400">
                                                                        Desde
                                                                    </span>
                                                                    <input
                                                                        type="number"
                                                                        min={1}
                                                                        value={tramo.minPersonas}
                                                                        onChange={(e) =>
                                                                            actualizarTramoEscala(
                                                                                idx,
                                                                                "minPersonas",
                                                                                Math.max(1, Number(e.target.value))
                                                                            )
                                                                        }
                                                                        className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white"
                                                                    />
                                                                    <span className="text-[11px] text-slate-400">
                                                                        pers.
                                                                    </span>
                                                                </div>

                                                                <div className="col-span-5 flex items-center gap-2">
                                                                    <span className="text-[11px] text-slate-400">
                                                                        Precio S/
                                                                    </span>
                                                                    <input
                                                                        type="number"
                                                                        step="0.50"
                                                                        min={0}
                                                                        value={tramo.precio}
                                                                        onChange={(e) =>
                                                                            actualizarTramoEscala(
                                                                                idx,
                                                                                "precio",
                                                                                Math.max(0, Number(e.target.value))
                                                                            )
                                                                        }
                                                                        className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white"
                                                                    />
                                                                </div>

                                                                <div className="col-span-2 flex justify-end">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => eliminarTramoEscala(idx)}
                                                                        className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                                                                        aria-label="Eliminar tramo"
                                                                    >
                                                                        <Trash2 className="h-3.5 w-3.5" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Vista previa de cálculo */}
                                            <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-xs text-slate-300">
                                                <p className="font-bold text-sky-300">
                                                    Ejemplo en vivo (Titular + 4 amigos = 5 personas):
                                                </p>
                                                <p className="mt-1">
                                                    Titular:{" "}
                                                    <strong className="text-white">
                                                        S/ {simulacionCinco.precioUnitarioTitular.toFixed(2)}
                                                    </strong>{" "}
                                                    • Cada referido:{" "}
                                                    <strong className="text-white">
                                                        S/{" "}
                                                        {simulacionCinco.precioUnitarioReferido.toFixed(2)}
                                                    </strong>{" "}
                                                    • Total del pago grupal:{" "}
                                                    <strong className="text-emerald-300">
                                                        S/ {simulacionCinco.totalAPagar.toFixed(2)}
                                                    </strong>{" "}
                                                    (antes S/{" "}
                                                    {simulacionCinco.totalSinDescuento.toFixed(2)})
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* SECCIÓN 6: TÉRMINOS ESPECÍFICOS */}
                    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                            <FileText className="h-4 w-4 text-amber-400" />
                            6. Términos y Condiciones Específicos de este Premio
                        </h3>
                        <textarea
                            rows={5}
                            value={terminosEspecificos}
                            onChange={(e) => setTerminosEspecificos(e.target.value)}
                            placeholder="Bases particulares, lugar de entrega, requisitos del ganador, vigencia..."
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3.5 text-sm text-white outline-none focus:border-amber-400"
                        />
                    </div>

                    {/* Botones de acción */}
                    <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
                        <button
                            type="button"
                            onClick={onCerrar}
                            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={guardando}
                            style={{ backgroundColor: colorPrimario }}
                            className="inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-60"
                        >
                            {guardando ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Guardando premio...
                                </>
                            ) : esEdicion ? (
                                "Guardar Cambios"
                            ) : (
                                "Crear Premio"
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}