import { z } from "zod";

export const bannerBodySchema = z.object({
    titulo: z
        .string()
        .trim()
        .min(2, "El título del banner es obligatorio")
        .max(160),
    subtitulo: z.string().trim().max(260).nullable().optional(),
    textoBoton: z.string().trim().max(60).default("Participar ahora"),
    imagenPngUrl: z
        .string()
        .trim()
        .min(1, "Debes subir la imagen PNG de la promoción"),
    imagenPngPath: z.string().trim().nullable().optional(),
    animacion: z
        .enum(["NINGUNA", "FLOTAR", "PULSO", "BRILLO", "REBOTE", "ZOOM"])
        .default("FLOTAR"),
    orden: z.number().int().min(0).default(0),
    activo: z.boolean().default(true),
    premioId: z.string().trim().nullable().optional(),
});