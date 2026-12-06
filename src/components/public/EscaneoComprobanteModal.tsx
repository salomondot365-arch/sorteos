"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, ScanLine, AlertTriangle, RefreshCw } from "lucide-react";

interface EscaneoComprobanteModalProps {
    abierto: boolean;
    previewUrl: string | null;
    colorPrimario: string;
    estadoEscaneo: "ESCANEANDO" | "REINTENTO" | "OK";
    onReintentar: () => void;
}

const MENSAJES_ESCANEO = [
    "Analizando nitidez de la captura...",
    "Verificando estructura del comprobante...",
    "Comprobando legibilidad de monto y fecha...",
    "Finalizando validación de seguridad...",
];

export default function EscaneoComprobanteModal({
    abierto,
    previewUrl,
    colorPrimario,
    estadoEscaneo,
    onReintentar,
}: EscaneoComprobanteModalProps) {
    const [pasoTexto, setPasoTexto] = useState(0);

    useEffect(() => {
        if (!abierto || estadoEscaneo !== "ESCANEANDO") {
            setPasoTexto(0);
            return;
        }

        const intervalo = setInterval(() => {
            setPasoTexto((prev) => (prev + 1) % MENSAJES_ESCANEO.length);
        }, 650);

        return () => clearInterval(intervalo);
    }, [abierto, estadoEscaneo]);

    if (!abierto) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/85 backdrop-blur-md" />

            <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-6 shadow-2xl">
                {estadoEscaneo === "ESCANEANDO" && (
                    <div className="space-y-5 text-center">
                        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-300">
                            <ScanLine className="h-3.5 w-3.5 animate-pulse" />
                            Escaneo de Seguridad Activo
                        </div>

                        <div className="relative mx-auto h-64 w-52 overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-900">
                            {previewUrl && (
                                <img
                                    src={previewUrl}
                                    alt="Escaneando comprobante"
                                    className="h-full w-full object-cover opacity-80"
                                />
                            )}

                            {/* Cuadrícula de escáner */}
                            <div
                                className="pointer-events-none absolute inset-0"
                                style={{
                                    backgroundImage:
                                        "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
                                    backgroundSize: "20px 20px",
                                }}
                            />

                            {/* Línea láser animada */}
                            <motion.div
                                animate={{ top: ["4%", "92%", "4%"] }}
                                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                                style={{
                                    backgroundColor: colorPrimario,
                                    boxShadow: `0 0 18px 4px ${colorPrimario}`,
                                }}
                                className="pointer-events-none absolute left-0 right-0 h-1"
                            />
                        </div>

                        <div className="space-y-1">
                            <p className="text-sm font-bold text-white">
                                {MENSAJES_ESCANEO[pasoTexto]}
                            </p>
                            <p className="text-xs text-slate-400">
                                No cierres esta ventana mientras procesamos tu comprobante.
                            </p>
                        </div>
                    </div>
                )}

                {estadoEscaneo === "REINTENTO" && (
                    <div className="space-y-5 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                            <AlertTriangle className="h-7 w-7" />
                        </div>

                        <div className="space-y-2">
                            <h3 className="text-lg font-extrabold text-white">
                                Verificación de seguridad requerida
                            </h3>
                            <p className="text-sm leading-relaxed text-slate-300">
                                Por seguridad, nuestro sistema necesita confirmar tu captura.
                                Por favor, vuelve a seleccionar y enviar tu comprobante de pago
                                para completar el registro.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onReintentar}
                            style={{ backgroundColor: colorPrimario }}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Volver a enviar comprobante
                        </button>
                    </div>
                )}

                {estadoEscaneo === "OK" && (
                    <div className="space-y-4 py-4 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                            <ShieldCheck className="h-8 w-8" />
                        </div>
                        <h3 className="text-base font-extrabold text-white">
                            ¡Comprobante verificado! Registrando participación...
                        </h3>
                    </div>
                )}
            </div>
        </div>
    );
}