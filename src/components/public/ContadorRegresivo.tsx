"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface ContadorRegresivoProps {
    fechaObjetivo: string;
    colorPrimario: string;
    compacto?: boolean;
    etiqueta?: string;
}

interface TiempoRestante {
    dias: number;
    horas: number;
    minutos: number;
    segundos: number;
    finalizado: boolean;
}

function calcularRestante(fechaIso: string): TiempoRestante {
    const diferencia = new Date(fechaIso).getTime() - Date.now();

    if (diferencia <= 0) {
        return { dias: 0, horas: 0, minutos: 0, segundos: 0, finalizado: true };
    }

    const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24));
    const horas = Math.floor((diferencia / (1000 * 60 * 60)) % 24);
    const minutos = Math.floor((diferencia / (1000 * 60)) % 60);
    const segundos = Math.floor((diferencia / 1000) % 60);

    return { dias, horas, minutos, segundos, finalizado: false };
}

function dosDigitos(valor: number): string {
    return String(valor).padStart(2, "0");
}

export default function ContadorRegresivo({
    fechaObjetivo,
    colorPrimario,
    compacto = false,
    etiqueta,
}: ContadorRegresivoProps) {
    const [montado, setMontado] = useState(false);
    const [tiempo, setTiempo] = useState<TiempoRestante>({
        dias: 0,
        horas: 0,
        minutos: 0,
        segundos: 0,
        finalizado: false,
    });

    useEffect(() => {
        setMontado(true);
        setTiempo(calcularRestante(fechaObjetivo));

        const intervalo = setInterval(() => {
            setTiempo(calcularRestante(fechaObjetivo));
        }, 1000);

        return () => clearInterval(intervalo);
    }, [fechaObjetivo]);

    if (!montado) {
        return (
            <div className="h-14 animate-pulse rounded-xl bg-slate-800/60" />
        );
    }

    if (tiempo.finalizado) {
        return (
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300">
                <Clock className="h-3.5 w-3.5" />
                ¡Sorteo en curso o finalizado!
            </div>
        );
    }

    const bloques = [
        { valor: dosDigitos(tiempo.dias), texto: "Días" },
        { valor: dosDigitos(tiempo.horas), texto: "Hrs" },
        { valor: dosDigitos(tiempo.minutos), texto: "Min" },
        { valor: dosDigitos(tiempo.segundos), texto: "Seg" },
    ];

    return (
        <div className="space-y-1.5">
            {etiqueta && (
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <Clock className="h-3.5 w-3.5" style={{ color: colorPrimario }} />
                    {etiqueta}
                </p>
            )}

            <div className={`grid grid-cols-4 ${compacto ? "gap-1.5" : "gap-2.5"}`}>
                {bloques.map((b) => (
                    <div
                        key={b.texto}
                        className={`flex flex-col items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/90 ${compacto ? "px-1.5 py-2" : "px-3 py-2.5"
                            }`}
                    >
                        <span
                            className={`font-mono font-extrabold leading-none ${compacto ? "text-base" : "text-xl sm:text-2xl"
                                }`}
                            style={{ color: colorPrimario }}
                        >
                            {b.valor}
                        </span>
                        <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                            {b.texto}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}