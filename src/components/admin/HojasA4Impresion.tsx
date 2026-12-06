"use client";

import { useState } from "react";
import Link from "next/link";
import { Printer, CheckCircle2, ArrowLeft, Loader2 } from "lucide-react";
import TicketA4Imprimible, {
    type EmpresaImpresionDTO,
    type TicketImpresionDTO,
} from "@/components/admin/TicketA4Imprimible";

interface HojasA4ImpresionProps {
    tickets: TicketImpresionDTO[];
    empresa: EmpresaImpresionDTO;
}

const TICKETS_POR_HOJA = 16;

function agruparEnHojas(tickets: TicketImpresionDTO[]): TicketImpresionDTO[][] {
    const hojas: TicketImpresionDTO[][] = [];
    for (let i = 0; i < tickets.length; i += TICKETS_POR_HOJA) {
        hojas.push(tickets.slice(i, i + TICKETS_POR_HOJA));
    }
    return hojas;
}

export default function HojasA4Impresion({
    tickets,
    empresa,
}: HojasA4ImpresionProps) {
    const [marcando, setMarcando] = useState(false);
    const [marcadoOk, setMarcadoOk] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const hojas = agruparEnHojas(tickets);

    const marcarTodosComoImpresos = async () => {
        if (tickets.length === 0) return;
        setMarcando(true);
        setError(null);

        try {
            const res = await fetch("/api/admin/tickets", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accion: "MARCAR_IMPRESOS",
                    ids: tickets.map((t) => t.id),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || "No se pudo marcar los tickets.");
                return;
            }
            setMarcadoOk(true);
        } catch {
            setError("Error de red al registrar la impresión.");
        } finally {
            setMarcando(false);
        }
    };

    const handleImprimir = () => {
        window.print();
    };

    return (
        <div className="min-h-screen bg-slate-900 pb-12 text-slate-100 print:bg-white print:pb-0">
            {/* Barra de control (oculta al imprimir) */}
            <div className="no-print sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur-md">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/admin/tickets"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Volver
                        </Link>
                        <div>
                            <p className="text-sm font-extrabold text-white">
                                Impresión A4 — {tickets.length} ticket(s) en {hojas.length} hoja
                                {hojas.length === 1 ? "" : "s"}
                            </p>
                            <p className="text-[11px] text-slate-400">
                                16 tickets por hoja A4 Vertical (2 columnas × 8 filas). Activa
                                &quot;Gráficos en segundo plano&quot; en tu impresora.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            disabled={marcando || marcadoOk || tickets.length === 0}
                            onClick={marcarTodosComoImpresos}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-60"
                        >
                            {marcando ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <CheckCircle2 className="h-4 w-4" />
                            )}
                            {marcadoOk
                                ? "Registrado como impreso"
                                : "Marcar lote como impreso"}
                        </button>

                        <button
                            type="button"
                            disabled={tickets.length === 0}
                            onClick={handleImprimir}
                            style={{ backgroundColor: empresa.colorPrimario }}
                            className="inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
                        >
                            <Printer className="h-4 w-4" />
                            Imprimir Hojas A4
                        </button>
                    </div>
                </div>

                {error && (
                    <p className="mx-auto mt-2 max-w-6xl text-xs text-red-400">{error}</p>
                )}
            </div>

            {/* Hojas A4 renderizadas */}
            {tickets.length === 0 ? (
                <div className="mx-auto mt-16 max-w-md rounded-3xl border border-slate-800 bg-slate-950 p-10 text-center">
                    <p className="text-base font-bold text-white">
                        No hay tickets para imprimir con este filtro
                    </p>
                    <Link
                        href="/admin/tickets"
                        className="mt-4 inline-flex rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white"
                    >
                        Volver al listado de tickets
                    </Link>
                </div>
            ) : (
                <div className="space-y-8 py-8 print:space-y-0 print:py-0">
                    {hojas.map((grupo, numHoja) => (
                        <section
                            key={`hoja-${numHoja}`}
                            className="hoja-a4 mx-auto w-[210mm] rounded-lg bg-white p-[6mm] shadow-2xl print:rounded-none"
                        >
                            <div className="no-print mb-2 flex items-center justify-between text-[11px] font-bold text-slate-500">
                                <span>
                                    Hoja A4 #{numHoja + 1} de {hojas.length}
                                </span>
                                <span>{grupo.length} / 16 tickets en esta hoja</span>
                            </div>

                            <div className="grid grid-cols-2 gap-x-[2mm] gap-y-[2mm]">
                                {grupo.map((ticket) => (
                                    <TicketA4Imprimible
                                        key={ticket.id}
                                        ticket={ticket}
                                        empresa={empresa}
                                    />
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}