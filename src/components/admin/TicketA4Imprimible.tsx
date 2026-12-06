"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

export interface TicketImpresionDTO {
    id: string;
    codigo: string;
    codigoBarrasValor: string;
    premioTitulo: string;
    fechaSorteo: string;
    participanteNombre: string;
    participanteDni: string;
}

export interface EmpresaImpresionDTO {
    nombreComercial: string;
    ruc: string;
    logoUrl: string | null;
    colorPrimario: string;
    colorSecundario: string;
}

interface TicketA4ImprimibleProps {
    ticket: TicketImpresionDTO;
    empresa: EmpresaImpresionDTO;
}

function formatearFechaCorta(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
    }).format(new Date(iso));
}

export default function TicketA4Imprimible({
    ticket,
    empresa,
}: TicketA4ImprimibleProps) {
    const barcodeRef = useRef<SVGSVGElement | null>(null);

    useEffect(() => {
        if (!barcodeRef.current) return;
        try {
            JsBarcode(barcodeRef.current, ticket.codigoBarrasValor || ticket.codigo, {
                format: "CODE128",
                lineColor: "#000000",
                background: "#ffffff",
                width: 1.15,
                height: 24,
                displayValue: false,
                margin: 0,
            });
        } catch (err) {
            console.error("Error código de barras A4:", err);
        }
    }, [ticket.codigo, ticket.codigoBarrasValor]);

    return (
        <div className="ticket-a4-item flex h-[33.8mm] w-full overflow-hidden rounded-[2mm] border border-slate-900 bg-white text-slate-950">
            {/* Talón izquierdo con logo */}
            <div
                className="flex w-[24mm] shrink-0 flex-col items-center justify-between px-[1.5mm] py-[1.8mm] text-center text-white"
                style={{ backgroundColor: empresa.colorSecundario || "#0F172A" }}
            >
                <div className="flex h-[15mm] w-full items-center justify-center rounded-[1.2mm] bg-white p-[1mm]">
                    {empresa.logoUrl ? (
                        <img
                            src={empresa.logoUrl}
                            alt={empresa.nombreComercial}
                            className="max-h-[13mm] max-w-full object-contain"
                        />
                    ) : (
                        <span className="text-[7px] font-black uppercase leading-tight text-slate-950">
                            {empresa.nombreComercial}
                        </span>
                    )}
                </div>

                <div className="leading-none">
                    <p className="text-[6.5px] font-extrabold uppercase tracking-wider">
                        OFICIAL
                    </p>
                    {empresa.ruc && (
                        <p className="mt-[0.5mm] font-mono text-[6px] opacity-85">
                            RUC {empresa.ruc}
                        </p>
                    )}
                </div>

                <div
                    className="w-full rounded-[0.8mm] px-[1mm] py-[0.5mm] text-[6.5px] font-black uppercase text-slate-950"
                    style={{ backgroundColor: empresa.colorPrimario || "#F59E0B" }}
                >
                    {formatearFechaCorta(ticket.fechaSorteo)}
                </div>
            </div>

            {/* Línea punteada de corte/talón */}
            <div className="w-0 border-l border-dashed border-slate-400" />

            {/* Cuerpo derecho: premio + número único + código de barras + nombre debajo */}
            <div className="flex min-w-0 flex-1 flex-col justify-between px-[2.2mm] py-[1.5mm]">
                <div className="flex items-baseline justify-between gap-1 border-b border-slate-200 pb-[0.8mm]">
                    <p className="truncate text-[7.5px] font-extrabold uppercase text-slate-700">
                        {ticket.premioTitulo}
                    </p>
                    <span className="shrink-0 font-mono text-[11px] font-black tracking-tight text-slate-950">
                        {ticket.codigo}
                    </span>
                </div>

                <div className="flex flex-1 items-center justify-center overflow-hidden py-[0.5mm]">
                    <svg ref={barcodeRef} className="max-h-[8mm] max-w-full" />
                </div>

                <div className="border-t border-slate-200 pt-[0.8mm] text-center leading-tight">
                    <p className="truncate text-[8.5px] font-black uppercase text-slate-950">
                        {ticket.participanteNombre}
                    </p>
                    <p className="font-mono text-[7px] font-bold text-slate-600">
                        DNI: {ticket.participanteDni}
                    </p>
                </div>
            </div>
        </div>
    );
}