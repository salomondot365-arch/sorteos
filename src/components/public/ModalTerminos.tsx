"use client";

import { useEffect } from "react";
import { X, FileText } from "lucide-react";

interface ModalTerminosProps {
    abierto: boolean;
    titulo: string;
    contenido: string;
    onCerrar: () => void;
}

export default function ModalTerminos({
    abierto,
    titulo,
    contenido,
    onCerrar,
}: ModalTerminosProps) {
    useEffect(() => {
        if (!abierto) return;

        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") onCerrar();
        };

        document.addEventListener("keydown", handleEsc);
        return () => document.removeEventListener("keydown", handleEsc);
    }, [abierto, onCerrar]);

    if (!abierto) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                onClick={onCerrar}
            />

            <div className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
                    <div className="flex items-center gap-2.5">
                        <FileText className="h-5 w-5 text-amber-400" />
                        <h3 className="text-base font-bold text-white">{titulo}</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onCerrar}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                        aria-label="Cerrar"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="overflow-y-auto px-6 py-5 text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                    {contenido ||
                        "Aún no se han registrado términos y condiciones para esta sección."}
                </div>

                <div className="flex justify-end border-t border-slate-800 px-6 py-3.5">
                    <button
                        type="button"
                        onClick={onCerrar}
                        className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
                    >
                        Entendido
                    </button>
                </div>
            </div>
        </div>
    );
}