import { z } from "zod";
import { normalizarEscalaPrecios } from "@/lib/precios-referidos";

const imagenGaleriaSchema = z.object({
    url: z.string().trim().min(1, "URL de imagen inválida"),
    path: z.string().trim().nullable().optional(),
    animacion: z
        .enum(["NINGUNA", "FLOTAR", "PULSO", "BRILLO", "REBOTE", "ZOOM"])
        .default("NINGUNA"),
    orden: z.number().int().min(0).default(0),
});

const tramoPrecioSchema = z.object({
    minPersonas: z.number().int().min(1, "La cantidad mínima debe ser al menos 1"),
    precio: z.number().min(0, "El precio del tramo no puede ser negativo"),
});

export const premioBodySchema = z.object({
    titulo: z.string().trim().min(2, "El título del premio es obligatorio").max(160),
    slug: z.string().trim().max(100).optional(),
    subtitulo: z.string().trim().max(220).nullable().optional(),
    descripcion: z.string().trim().nullable().optional(),
    imagenPrincipalUrl: z
        .string()
        .trim()
        .min(1, "Debes subir la imagen principal del premio"),
    imagenPrincipalPath: z.string().trim().nullable().optional(),
    animacionImagen: z
        .enum(["NINGUNA", "FLOTAR", "PULSO", "BRILLO", "REBOTE", "ZOOM"])
        .default("FLOTAR"),
    estado: z
        .enum(["BORRADOR", "ACTIVO", "PAUSADO", "FINALIZADO", "SORTEADO"])
        .default("BORRADOR"),
    destacado: z.boolean().default(false),
    orden: z.number().int().min(0).default(0),

    mostrarContador: z.boolean().default(true),
    mostrarStock: z.boolean().default(true),
    fechaInicio: z.string().min(1, "Fecha de inicio requerida"),
    fechaSorteo: z.string().min(1, "Fecha de sorteo requerida"),
    fechaEntrega: z.string().nullable().optional(),

    esDePago: z.boolean().default(true),
    precioTicket: z.number().min(0, "El precio no puede ser negativo").default(0),
    permitirMultiplesTickets: z.boolean().default(true),
    maxTicketsTotal: z.number().int().positive().nullable().optional(),
    maxTicketsPorPersona: z.number().int().min(0).default(0),

    usaReferidos: z.boolean().default(false),
    metaReferidos: z.number().int().min(1).max(500).default(9),
    incluyePropioEnMeta: z.boolean().default(true),
    premioAutomaticoReferido: z.string().trim().max(180).nullable().optional(),
    sorteoExtraReferidos: z.boolean().default(false),
    premioSorteoReferidos: z.string().trim().max(180).nullable().optional(),

    usaEscalaPrecios: z.boolean().default(false),
    escalaPrecios: z.array(tramoPrecioSchema).default([]),
    precioMinimoTicket: z.number().min(0).default(0),
    descuentoAplicaATitular: z.boolean().default(true),
    permiteInscripcionGrupal: z.boolean().default(false),

    serieTicket: z
        .string()
        .trim()
        .min(1, "La serie del ticket es obligatoria (ej: E001)")
        .max(20, "La serie no puede exceder 20 caracteres")
        .regex(
            /^[A-Za-z0-9]+$/,
            "La serie solo puede contener letras y números sin espacios"
        ),
    separadorTicket: z.string().max(3).default("-"),
    longitudCorrelativo: z.number().int().min(2).max(10).default(5),

    terminosEspecificos: z.string().nullable().optional(),
    imagenes: z.array(imagenGaleriaSchema).default([]),
});

export function serializarPremioAdmin(p: {
    id: string;
    slug: string;
    titulo: string;
    subtitulo: string | null;
    descripcion: string | null;
    imagenPrincipalUrl: string;
    imagenPrincipalPath: string | null;
    animacionImagen: string;
    estado: string;
    destacado: boolean;
    orden: number;
    mostrarContador: boolean;
    mostrarStock: boolean;
    fechaInicio: Date;
    fechaSorteo: Date;
    fechaEntrega: Date | null;
    esDePago: boolean;
    precioTicket: unknown;
    permitirMultiplesTickets: boolean;
    maxTicketsTotal: number | null;
    maxTicketsPorPersona: number;
    usaReferidos: boolean;
    metaReferidos: number;
    incluyePropioEnMeta: boolean;
    premioAutomaticoReferido: string | null;
    sorteoExtraReferidos: boolean;
    premioSorteoReferidos: string | null;
    usaEscalaPrecios: boolean;
    escalaPrecios: unknown;
    precioMinimoTicket: unknown;
    descuentoAplicaATitular: boolean;
    permiteInscripcionGrupal: boolean;
    serieTicket: string;
    separadorTicket: string;
    longitudCorrelativo: number;
    ultimoCorrelativo: number;
    terminosEspecificos: string | null;
    createdAt: Date;
    updatedAt: Date;
    imagenes: {
        id: string;
        url: string;
        path: string | null;
        animacion: string;
        orden: number;
    }[];
    _count?: {
        tickets: number;
        inscripciones: number;
    };
}) {
    return {
        id: p.id,
        slug: p.slug,
        titulo: p.titulo,
        subtitulo: p.subtitulo || "",
        descripcion: p.descripcion || "",
        imagenPrincipalUrl: p.imagenPrincipalUrl,
        imagenPrincipalPath: p.imagenPrincipalPath,
        animacionImagen: p.animacionImagen,
        estado: p.estado,
        destacado: p.destacado,
        orden: p.orden,
        mostrarContador: p.mostrarContador,
        mostrarStock: p.mostrarStock,
        fechaInicio: p.fechaInicio.toISOString(),
        fechaSorteo: p.fechaSorteo.toISOString(),
        fechaEntrega: p.fechaEntrega ? p.fechaEntrega.toISOString() : null,
        esDePago: p.esDePago,
        precioTicket: Number(p.precioTicket),
        permitirMultiplesTickets: p.permitirMultiplesTickets,
        maxTicketsTotal: p.maxTicketsTotal,
        maxTicketsPorPersona: p.maxTicketsPorPersona,
        usaReferidos: p.usaReferidos,
        metaReferidos: p.metaReferidos,
        incluyePropioEnMeta: p.incluyePropioEnMeta,
        premioAutomaticoReferido: p.premioAutomaticoReferido || "",
        sorteoExtraReferidos: p.sorteoExtraReferidos,
        premioSorteoReferidos: p.premioSorteoReferidos || "",
        usaEscalaPrecios: p.usaEscalaPrecios,
        escalaPrecios: normalizarEscalaPrecios(p.escalaPrecios),
        precioMinimoTicket: Number(p.precioMinimoTicket),
        descuentoAplicaATitular: p.descuentoAplicaATitular,
        permiteInscripcionGrupal: p.permiteInscripcionGrupal,
        serieTicket: p.serieTicket,
        separadorTicket: p.separadorTicket,
        longitudCorrelativo: p.longitudCorrelativo,
        ultimoCorrelativo: p.ultimoCorrelativo,
        terminosEspecificos: p.terminosEspecificos || "",
        imagenes: p.imagenes,
        ticketsCount: p._count?.tickets ?? 0,
        inscripcionesCount: p._count?.inscripciones ?? 0,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
    };
}