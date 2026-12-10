import type { EstadoPremio, TipoAnimacion } from "@prisma/client";

export function generarSlug(texto: string): string {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 90);
}

export function formatearCodigoTicket(
    serie: string,
    separador: string,
    longitudCorrelativo: number,
    correlativo: number
): string {
    const serieLimpia = (serie || "T001").trim().toUpperCase();
    const longitud = Math.min(
        10,
        Math.max(2, Math.floor(longitudCorrelativo || 5))
    );
    const numero = String(Math.max(1, correlativo)).padStart(longitud, "0");
    return `${serieLimpia}${separador ?? "-"}${numero}`;
}

export const OPCIONES_ANIMACION: {
    valor: TipoAnimacion;
    etiqueta: string;
    descripcion: string;
}[] = [
        {
            valor: "FLOTAR",
            etiqueta: "Flotar suave",
            descripcion: "Movimiento vertical elegante ideal para PNG sin fondo",
        },
        {
            valor: "PULSO",
            etiqueta: "Pulso",
            descripcion: "Respiración sutil que llama la atención",
        },
        {
            valor: "BRILLO",
            etiqueta: "Destello / Brillo",
            descripcion: "Reflejo luminoso periódico sobre el premio",
        },
        {
            valor: "REBOTE",
            etiqueta: "Rebote",
            descripcion: "Salto dinámico estilo promoción llamativa",
        },
        {
            valor: "ZOOM",
            etiqueta: "Zoom con inclinación",
            descripcion: "Acercamiento suave con leve rotación",
        },
        {
            valor: "NINGUNA",
            etiqueta: "Sin animación",
            descripcion: "Imagen estática",
        },
    ];

export const OPCIONES_ESTADO_PREMIO: {
    valor: EstadoPremio;
    etiqueta: string;
    claseBadge: string;
}[] = [
        {
            valor: "BORRADOR",
            etiqueta: "Borrador",
            claseBadge: "bg-slate-700/60 text-slate-300 border-slate-600/50",
        },
        {
            valor: "PROXIMAMENTE",
            etiqueta: "Próximamente",
            claseBadge: "bg-purple-500/15 text-purple-300 border-purple-500/40",
        },
        {
            valor: "ACTIVO",
            etiqueta: "Activo (Público)",
            claseBadge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        },
        {
            valor: "PAUSADO",
            etiqueta: "Pausado",
            claseBadge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        },
        {
            valor: "FINALIZADO",
            etiqueta: "Finalizado",
            claseBadge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
        },
        {
            valor: "SORTEADO",
            etiqueta: "Sorteado",
            claseBadge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
        },
    ];