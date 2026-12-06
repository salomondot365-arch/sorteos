"use client";

import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { toBlob, toPng } from "html-to-image";
import { Copy, Check, Download, Loader2, AlertCircle } from "lucide-react";

export interface TicketVisualDatos {
    codigo: string;
    codigoBarrasValor: string;
    premioTitulo: string;
    fechaSorteo: string;
    participanteNombre: string;
    participanteDni: string;
}

export interface EmpresaTicketDatos {
    nombreComercial: string;
    razonSocial: string;
    ruc: string;
    logoUrl: string | null;
    colorPrimario: string;
    colorSecundario: string;
}

interface TicketVisualCardProps {
    ticket: TicketVisualDatos;
    empresa: EmpresaTicketDatos;
    mostrarAcciones?: boolean;
    onImagenCopiada?: () => void;
}

function formatearFechaTicket(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    }).format(new Date(iso));
}

export default function TicketVisualCard({
    ticket,
    empresa,
    mostrarAcciones = true,
    onImagenCopiada,
}: TicketVisualCardProps) {
    const tarjetaRef = useRef<HTMLDivElement | null>(null);
    const barcodeRef = useRef<SVGSVGElement | null>(null);

    const [copiando, setCopiando] = useState(false);
    const [copiadoOk, setCopiadoOk] = useState(false);
    const [descargando, setDescargando] = useState(false);
    const [errorImagen, setErrorImagen] = useState<string | null>(null);

    useEffect(() => {
        if (!barcodeRef.current) return;
        try {
            JsBarcode(barcodeRef.current, ticket.codigoBarrasValor || ticket.codigo, {
                format: "CODE128",
                lineColor: "#0f172a",
                background: "#ffffff",
                width: 1.7,
                height: 44,
                displayValue: false,
                margin: 0,
            });
        } catch (err) {
            console.error("Error generando código de barras:", err);
        }
    }, [ticket.codigo, ticket.codigoBarrasValor]);

    const copiarImagenAlPortapapeles = async () => {
        if (!tarjetaRef.current) return;
        setErrorImagen(null);
        setCopiando(true);

        try {
            const blob = await toBlob(tarjetaRef.current, {
                cacheBust: true,
                pixelRatio: 2.5,
                backgroundColor: "#ffffff",
            });

            if (!blob) {
                throw new Error("No se pudo generar la imagen del ticket.");
            }

            if (
                typeof ClipboardItem === "undefined" ||
                !navigator.clipboard ||
                !navigator.clipboard.write
            ) {
                throw new Error(
                    "Tu navegador no permite copiar imágenes directamente. Usa el botón Descargar PNG."
                );
            }

            await navigator.clipboard.write([
                new ClipboardItem({
                    "image/png": blob,
                }),
            ]);

            setCopiadoOk(true);
            onImagenCopiada?.();
            setTimeout(() => setCopiadoOk(false), 3500);
        } catch (err) {
            const msg =
                err instanceof Error
                    ? err.message
                    : "No se pudo copiar al portapapeles. Intenta con Descargar PNG.";
            setErrorImagen(msg);
        } finally {
            setCopiando(false);
        }
    };

    const descargarImagenPng = async () => {
        if (!tarjetaRef.current) return;
        setErrorImagen(null);
        setDescargando(true);

        try {
            const dataUrl = await toPng(tarjetaRef.current, {
                cacheBust: true,
                pixelRatio: 2.5,
                backgroundColor: "#ffffff",
            });

            const enlace = document.createElement("a");
            enlace.download = `ticket-${ticket.codigo}.png`;
            enlace.href = dataUrl;
            enlace.click();
        } catch {
            setErrorImagen("No se pudo descargar la imagen del ticket.");
        } finally {
            setDescargando(false);
        }
    };

    return (
        <div className="space-y-3">
            {/* Tarjeta renderizable a PNG con fondo limpio profesional */}
            <div className="overflow-x-auto">
                <div
                    ref={tarjetaRef}
                    className="mx-auto flex w-[460px] overflow-hidden rounded-2xl border-2 border-slate-900 bg-white text-slate-900 shadow-lg"
                >
                    {/* Franja lateral izquierda con logo */}
                    <div
                        className="flex w-32 shrink-0 flex-col items-center justify-between p-3.5 text-center text-white"
                        style={{ backgroundColor: empresa.colorSecundario || "#0F172A" }}
                    >
                        <div className="flex h-20 w-full items-center justify-center rounded-xl bg-white/95 p-2">
                            {empresa.logoUrl ? (
                                <img
                                    src={empresa.logoUrl}
                                    alt={empresa.nombreComercial}
                                    crossOrigin="anonymous"
                                    className="max-h-16 w-auto max-w-full object-contain"
                                />
                            ) : (
                                <span className="text-center text-xs font-black uppercase leading-tight text-slate-900">
                                    {empresa.nombreComercial}
                                </span>
                            )}
                        </div>

                        <div className="space-y-0.5 pt-2">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-white">
                                TICKET OFICIAL
                            </p>
                            {empresa.ruc && (
                                <p className="font-mono text-[9px] text-slate-300">
                                    RUC {empresa.ruc}
                                </p>
                            )}
                        </div>

                        <div
                            className="mt-2 w-full rounded-lg px-2 py-1 text-[9px] font-extrabold uppercase text-slate-950"
                            style={{ backgroundColor: empresa.colorPrimario || "#F59E0B" }}
                        >
                            Sorteo {formatearFechaTicket(ticket.fechaSorteo)}
                        </div>
                    </div>

                    {/* Línea troquelada divisoria */}
                    <div className="w-0 border-l-2 border-dashed border-slate-300" />

                    {/* Cuerpo principal del ticket */}
                    <div className="flex flex-1 flex-col justify-between p-4">
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                {empresa.nombreComercial}
                            </p>
                            <h4 className="line-clamp-2 text-sm font-black uppercase leading-tight text-slate-950">
                                {ticket.premioTitulo}
                            </h4>
                        </div>

                        {/* Número único de ticket */}
                        <div className="my-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
                            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">
                                N° DE TICKET
                            </p>
                            <p className="font-mono text-2xl font-black tracking-wider text-slate-950">
                                {ticket.codigo}
                            </p>
                        </div>

                        {/* Código de barras real */}
                        <div className="flex flex-col items-center justify-center py-0.5">
                            <svg ref={barcodeRef} className="max-w-full" />
                        </div>

                        {/* Datos del comprador debajo */}
                        <div className="mt-2 border-t border-slate-200 pt-2 text-center">
                            <p className="truncate text-xs font-extrabold uppercase text-slate-900">
                                {ticket.participanteNombre}
                            </p>
                            <p className="font-mono text-[10px] font-semibold text-slate-600">
                                DNI: {ticket.participanteDni}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Botones de acción para WhatsApp */}
            {mostrarAcciones && (
                <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            disabled={copiando}
                            onClick={copiarImagenAlPortapapeles}
                            style={{ backgroundColor: empresa.colorPrimario }}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow transition hover:brightness-110 disabled:opacity-60"
                        >
                            {copiando ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Generando imagen...
                                </>
                            ) : copiadoOk ? (
                                <>
                                    <Check className="h-4 w-4" />
                                    ¡Imagen copiada! Pégala en WhatsApp (Ctrl+V)
                                </>
                            ) : (
                                <>
                                    <Copy className="h-4 w-4" />
                                    1. Copiar Imagen del Ticket
                                </>
                            )}
                        </button>

                        <button
                            type="button"
                            disabled={descargando}
                            onClick={descargarImagenPng}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700 disabled:opacity-60"
                            title="Descargar como PNG"
                        >
                            {descargando ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Download className="h-4 w-4" />
                            )}
                            PNG
                        </button>
                    </div>

                    {errorImagen && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <span>{errorImagen}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}