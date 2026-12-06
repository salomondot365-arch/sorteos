"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { TipoAnimacion } from "@prisma/client";
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Loader2,
    Image as ImageIcon,
    Sparkles,
    CheckCircle2,
    AlertCircle,
    Link as LinkIcon,
} from "lucide-react";
import SubirImagenControl from "@/components/admin/SubirImagenControl";
import AnimacionImagen from "@/components/public/AnimacionImagen";
import { OPCIONES_ANIMACION } from "@/lib/tickets-format";

export interface BannerAdminItem {
    id: string;
    titulo: string;
    subtitulo: string | null;
    textoBoton: string | null;
    imagenPngUrl: string;
    imagenPngPath: string | null;
    animacion: TipoAnimacion;
    orden: number;
    activo: boolean;
    premioId: string | null;
    premio: {
        id: string;
        titulo: string;
        slug: string;
        estado: string;
    } | null;
}

export interface PremioSelectorItem {
    id: string;
    titulo: string;
    slug: string;
    estado: string;
}

interface BannersCrudProps {
    bannersIniciales: BannerAdminItem[];
    premiosDisponibles: PremioSelectorItem[];
    colorPrimario: string;
}

export default function BannersCrud({
    bannersIniciales,
    premiosDisponibles,
    colorPrimario,
}: BannersCrudProps) {
    const router = useRouter();
    const [banners, setBanners] = useState<BannerAdminItem[]>(bannersIniciales);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editandoId, setEditandoId] = useState<string | null>(null);

    const [titulo, setTitulo] = useState("");
    const [subtitulo, setSubtitulo] = useState("");
    const [textoBoton, setTextoBoton] = useState("Participar ahora");
    const [imagenPngUrl, setImagenPngUrl] = useState<string | null>(null);
    const [imagenPngPath, setImagenPngPath] = useState<string | null>(null);
    const [animacion, setAnimacion] = useState<TipoAnimacion>("FLOTAR");
    const [orden, setOrden] = useState(0);
    const [activo, setActivo] = useState(true);
    const [premioId, setPremioId] = useState<string>("");

    const [guardando, setGuardando] = useState(false);
    const [eliminandoId, setEliminandoId] = useState<string | null>(null);
    const [mensajeOk, setMensajeOk] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [errorModal, setErrorModal] = useState<string | null>(null);

    const abrirNuevo = () => {
        setEditandoId(null);
        setTitulo("");
        setSubtitulo("");
        setTextoBoton("Participar ahora");
        setImagenPngUrl(null);
        setImagenPngPath(null);
        setAnimacion("FLOTAR");
        setOrden(banners.length);
        setActivo(true);
        setPremioId("");
        setErrorModal(null);
        setModalAbierto(true);
    };

    const abrirEditar = (banner: BannerAdminItem) => {
        setEditandoId(banner.id);
        setTitulo(banner.titulo);
        setSubtitulo(banner.subtitulo || "");
        setTextoBoton(banner.textoBoton || "Participar ahora");
        setImagenPngUrl(banner.imagenPngUrl);
        setImagenPngPath(banner.imagenPngPath);
        setAnimacion(banner.animacion);
        setOrden(banner.orden);
        setActivo(banner.activo);
        setPremioId(banner.premioId || "");
        setErrorModal(null);
        setModalAbierto(true);
    };

    const cerrarModal = () => {
        setModalAbierto(false);
        setEditandoId(null);
        setErrorModal(null);
    };

    const handleGuardar = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorModal(null);
        setMensajeOk(null);
        setError(null);

        if (!imagenPngUrl) {
            setErrorModal("Sube una imagen PNG limpia para el banner.");
            return;
        }

        setGuardando(true);

        try {
            const payload = {
                titulo: titulo.trim(),
                subtitulo: subtitulo.trim() || null,
                textoBoton: textoBoton.trim() || "Participar ahora",
                imagenPngUrl,
                imagenPngPath,
                animacion,
                orden: Math.max(0, Number(orden) || 0),
                activo,
                premioId: premioId || null,
            };

            const url = editandoId
                ? `/api/admin/banners/${editandoId}`
                : "/api/admin/banners";
            const method = editandoId ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (!res.ok) {
                setErrorModal(data.error || "No se pudo guardar el banner.");
                setGuardando(false);
                return;
            }

            if (editandoId) {
                setBanners((prev) =>
                    prev
                        .map((b) => (b.id === editandoId ? data.banner : b))
                        .sort((a, b) => a.orden - b.orden)
                );
                setMensajeOk("Banner actualizado correctamente.");
            } else {
                setBanners((prev) =>
                    [...prev, data.banner].sort((a, b) => a.orden - b.orden)
                );
                setMensajeOk("Banner promocional creado correctamente.");
            }

            cerrarModal();
            router.refresh();
        } catch {
            setErrorModal("Error de conexión al guardar el banner.");
        } finally {
            setGuardando(false);
        }
    };

    const handleEliminar = async (banner: BannerAdminItem) => {
        const ok = window.confirm(
            `¿Seguro que deseas eliminar el banner "${banner.titulo}"?`
        );
        if (!ok) return;

        setMensajeOk(null);
        setError(null);
        setEliminandoId(banner.id);

        try {
            const res = await fetch(`/api/admin/banners/${banner.id}`, {
                method: "DELETE",
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "No se pudo eliminar el banner.");
                return;
            }

            setBanners((prev) => prev.filter((b) => b.id !== banner.id));
            setMensajeOk("Banner eliminado correctamente.");
            router.refresh();
        } catch {
            setError("Error de conexión al eliminar el banner.");
        } finally {
            setEliminandoId(null);
        }
    };

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            {/* Cabecera */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white">
                        Banners y Promociones PNG Animadas
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Sube imágenes PNG limpias para la portada principal, elige su
                        animación y vincúlalas directamente a un premio.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={abrirNuevo}
                    style={{ backgroundColor: colorPrimario }}
                    className="inline-flex items-center gap-2 self-start rounded-2xl px-5 py-3 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                >
                    <Plus className="h-4 w-4" />
                    Nuevo Banner PNG
                </button>
            </div>

            {mensajeOk && (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{mensajeOk}</span>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                </div>
            )}

            {/* Grilla de banners */}
            {banners.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
                    <ImageIcon className="mb-3 h-10 w-10 text-slate-600" />
                    <h3 className="text-base font-bold text-white">
                        Aún no tienes banners promocionales
                    </h3>
                    <p className="mt-1 max-w-md text-xs text-slate-400">
                        Agrega tu primer banner con imagen PNG animada para destacar tus
                        promociones en la cabecera del sitio público.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2">
                    {banners.map((banner) => (
                        <div
                            key={banner.id}
                            className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/60"
                        >
                            <div className="relative flex h-52 items-center justify-center overflow-hidden bg-gradient-to-b from-slate-900 to-slate-950 p-6">
                                <div className="absolute left-4 top-4 flex items-center gap-2">
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${banner.activo
                                            ? "bg-emerald-500/20 text-emerald-300"
                                            : "bg-slate-800 text-slate-400"
                                            }`}
                                    >
                                        {banner.activo ? "Activo" : "Oculto"}
                                    </span>
                                    <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                                        Orden #{banner.orden}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                                        <Sparkles className="h-3 w-3" />
                                        {banner.animacion}
                                    </span>
                                </div>

                                <div className="h-36 w-full">
                                    <AnimacionImagen
                                        src={banner.imagenPngUrl}
                                        alt={banner.titulo}
                                        animacion={banner.animacion}
                                        className="h-full w-full object-contain"
                                    />
                                </div>
                            </div>

                            <div className="space-y-3 p-5">
                                <div>
                                    <h3 className="text-base font-extrabold text-white">
                                        {banner.titulo}
                                    </h3>
                                    {banner.subtitulo && (
                                        <p className="mt-1 text-xs text-slate-400">
                                            {banner.subtitulo}
                                        </p>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px]">
                                        <LinkIcon className="h-3 w-3 text-amber-400" />
                                        {banner.premio
                                            ? `Premio: ${banner.premio.titulo}`
                                            : "Dirige al catálogo (#premios)"}
                                    </span>
                                </div>

                                <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
                                    <button
                                        type="button"
                                        onClick={() => abrirEditar(banner)}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        Editar
                                    </button>

                                    <button
                                        type="button"
                                        disabled={eliminandoId === banner.id}
                                        onClick={() => handleEliminar(banner)}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                                    >
                                        {eliminandoId === banner.id ? (
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                            <Trash2 className="h-3.5 w-3.5" />
                                        )}
                                        Eliminar
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal Crear / Editar Banner */}
            {modalAbierto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={cerrarModal}
                    />

                    <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
                            <h2 className="text-base font-bold text-white">
                                {editandoId ? "Editar Banner PNG" : "Nuevo Banner PNG Animado"}
                            </h2>
                            <button
                                type="button"
                                onClick={cerrarModal}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleGuardar}
                            className="flex-1 space-y-5 overflow-y-auto p-6"
                        >
                            {errorModal && (
                                <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                                    <span>{errorModal}</span>
                                </div>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Título principal del banner *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={titulo}
                                        onChange={(e) => setTitulo(e.target.value)}
                                        placeholder="Ej: ¡GRAN SORTEO DE FIN DE MES!"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Subtítulo promocional
                                    </label>
                                    <input
                                        type="text"
                                        value={subtitulo}
                                        onChange={(e) => setSubtitulo(e.target.value)}
                                        placeholder="Ej: Inscríbete hoy y llévate una casaca gratis refiriendo a 9 personas"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Texto del botón
                                    </label>
                                    <input
                                        type="text"
                                        value={textoBoton}
                                        onChange={(e) => setTextoBoton(e.target.value)}
                                        placeholder="Participar ahora"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Vincular a un premio (opcional)
                                    </label>
                                    <select
                                        value={premioId}
                                        onChange={(e) => setPremioId(e.target.value)}
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    >
                                        <option value="">Ninguno (ir a la lista de premios)</option>
                                        {premiosDisponibles.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.titulo} ({p.estado})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Animación de la imagen PNG
                                    </label>
                                    <select
                                        value={animacion}
                                        onChange={(e) =>
                                            setAnimacion(e.target.value as TipoAnimacion)
                                        }
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    >
                                        {OPCIONES_ANIMACION.map((op) => (
                                            <option key={op.valor} value={op.valor}>
                                                {op.etiqueta}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-slate-300">
                                            Orden
                                        </label>
                                        <input
                                            type="number"
                                            min={0}
                                            value={orden}
                                            onChange={(e) => setOrden(Number(e.target.value))}
                                            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                        />
                                    </div>

                                    <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-xs font-semibold text-slate-200">
                                        <input
                                            type="checkbox"
                                            checked={activo}
                                            onChange={(e) => setActivo(e.target.checked)}
                                            className="h-4 w-4 accent-amber-400"
                                        />
                                        Visible
                                    </label>
                                </div>
                            </div>

                            {/* Subida + Vista previa animada */}
                            <div className="grid gap-4 sm:grid-cols-12">
                                <div className="sm:col-span-7">
                                    <SubirImagenControl
                                        etiqueta="Imagen PNG limpia *"
                                        descripcion="Se optimiza a KB manteniendo transparencia."
                                        carpeta="banners"
                                        prefijo="banner"
                                        url={imagenPngUrl}
                                        path={imagenPngPath}
                                        onChange={({ url, path }) => {
                                            setImagenPngUrl(url);
                                            setImagenPngPath(path);
                                        }}
                                    />
                                </div>

                                <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:col-span-5">
                                    <span className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                        Vista previa animada
                                    </span>
                                    <div className="flex h-32 w-full items-center justify-center overflow-hidden">
                                        {imagenPngUrl ? (
                                            <AnimacionImagen
                                                src={imagenPngUrl}
                                                alt="Vista previa banner"
                                                animacion={animacion}
                                                className="h-28 w-full object-contain"
                                            />
                                        ) : (
                                            <p className="text-center text-xs text-slate-600">
                                                Sube una imagen PNG
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
                                <button
                                    type="button"
                                    onClick={cerrarModal}
                                    className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardando}
                                    style={{ backgroundColor: colorPrimario }}
                                    className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
                                >
                                    {guardando ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Guardando...
                                        </>
                                    ) : editandoId ? (
                                        "Guardar Cambios"
                                    ) : (
                                        "Crear Banner"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}