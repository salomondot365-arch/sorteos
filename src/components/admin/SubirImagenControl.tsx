"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Upload, Trash2, Loader2, Image as ImageIcon, CheckCircle2 } from "lucide-react";
import type { CarpetaStorage } from "@/lib/supabase-storage";

interface SubirImagenControlProps {
    etiqueta: string;
    descripcion?: string;
    carpeta: CarpetaStorage;
    prefijo: string;
    url: string | null;
    path: string | null;
    onChange: (datos: { url: string | null; path: string | null }) => void;
    compacto?: boolean;
}

export default function SubirImagenControl({
    etiqueta,
    descripcion,
    carpeta,
    prefijo,
    url,
    path,
    onChange,
    compacto = false,
}: SubirImagenControlProps) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [subiendo, setSubiendo] = useState(false);
    const [pesoKb, setPesoKb] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleSeleccion = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setError(null);
        setSubiendo(true);

        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("carpeta", carpeta);
            formData.append("prefijo", prefijo);
            if (path) {
                formData.append("pathAnterior", path);
            }

            const res = await fetch("/api/admin/upload", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "No se pudo subir la imagen.");
                return;
            }

            setPesoKb(data.pesoKb ?? null);
            onChange({ url: data.url, path: data.path });
        } catch {
            setError("Error de red al subir la imagen.");
        } finally {
            setSubiendo(false);
            if (inputRef.current) {
                inputRef.current.value = "";
            }
        }
    };

    const handleQuitar = async () => {
        setError(null);
        if (path) {
            try {
                await fetch("/api/admin/upload", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ path }),
                });
            } catch {
                // Si falla la limpieza en Storage igual desvinculamos del formulario
            }
        }
        setPesoKb(null);
        onChange({ url: null, path: null });
    };

    return (
        <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
            <div className="flex items-start justify-between gap-2">
                <div>
                    <p className="text-sm font-semibold text-white">{etiqueta}</p>
                    {descripcion && (
                        <p className="text-xs text-slate-400">{descripcion}</p>
                    )}
                </div>

                {pesoKb !== null && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        {pesoKb} KB
                    </span>
                )}
            </div>

            <div
                className={`flex items-center gap-4 ${compacto ? "flex-row" : "flex-col sm:flex-row"
                    }`}
            >
                <div
                    className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950/90 p-2 ${compacto ? "h-16 w-16" : "h-24 w-32"
                        }`}
                >
                    {url ? (
                        <img
                            src={url}
                            alt={etiqueta}
                            className="h-full w-full object-contain"
                        />
                    ) : (
                        <ImageIcon className="h-7 w-7 text-slate-600" />
                    )}
                </div>

                <div className="flex flex-1 flex-wrap items-center gap-2">
                    <input
                        ref={inputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleSeleccion}
                        className="hidden"
                    />

                    <button
                        type="button"
                        disabled={subiendo}
                        onClick={() => inputRef.current?.click()}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
                    >
                        {subiendo ? (
                            <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Optimizando a KB...
                            </>
                        ) : (
                            <>
                                <Upload className="h-3.5 w-3.5" />
                                {url ? "Reemplazar imagen" : "Subir imagen"}
                            </>
                        )}
                    </button>

                    {url && (
                        <button
                            type="button"
                            disabled={subiendo}
                            onClick={handleQuitar}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            Quitar
                        </button>
                    )}
                </div>
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
    );
}