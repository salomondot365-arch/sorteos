import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import crypto from "crypto";

export type CarpetaStorage =
    | "branding"
    | "premios"
    | "banners"
    | "comprobantes"
    | "pagos";

export interface ResultadoSubida {
    url: string;
    path: string;
    pesoKb: number;
    width: number;
    height: number;
}

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "sorteos-media";

function getSupabaseAdmin() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !serviceKey) {
        throw new Error(
            "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env"
        );
    }

    return createClient(url, serviceKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    });
}

const PERFILES_COMPRESION: Record<
    CarpetaStorage,
    { maxWidth: number; maxHeight: number; quality: number; alphaQuality: number }
> = {
    branding: {
        maxWidth: 800,
        maxHeight: 800,
        quality: 88,
        alphaQuality: 100,
    },
    pagos: {
        maxWidth: 900,
        maxHeight: 900,
        quality: 86,
        alphaQuality: 100,
    },
    banners: {
        maxWidth: 1400,
        maxHeight: 1000,
        quality: 85,
        alphaQuality: 100,
    },
    premios: {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 85,
        alphaQuality: 100,
    },
    comprobantes: {
        // Mantiene legibilidad nítida de montos y N° de operación pesando pocos KB
        maxWidth: 1280,
        maxHeight: 1600,
        quality: 78,
        alphaQuality: 90,
    },
};

export async function subirImagenOptimizada(
    bufferOriginal: Buffer,
    carpeta: CarpetaStorage,
    prefijo = "img"
): Promise<ResultadoSubida> {
    const perfil = PERFILES_COMPRESION[carpeta];

    const { data: bufferOptimizado, info } = await sharp(bufferOriginal)
        .rotate()
        .resize({
            width: perfil.maxWidth,
            height: perfil.maxHeight,
            fit: "inside",
            withoutEnlargement: true,
        })
        .webp({
            quality: perfil.quality,
            alphaQuality: perfil.alphaQuality,
            effort: 5,
        })
        .toBuffer({ resolveWithObject: true });

    const idUnico = crypto.randomBytes(6).toString("hex");
    const prefijoLimpio = prefijo
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "")
        .slice(0, 24);
    const nombreArchivo = `${prefijoLimpio || "img"}-${Date.now()}-${idUnico}.webp`;
    const rutaStorage = `${carpeta}/${nombreArchivo}`;

    const supabase = getSupabaseAdmin();

    const { error } = await supabase.storage
        .from(BUCKET)
        .upload(rutaStorage, bufferOptimizado, {
            contentType: "image/webp",
            cacheControl: "31536000",
            upsert: false,
        });

    if (error) {
        throw new Error(`Error al subir a Supabase Storage: ${error.message}`);
    }

    const { data: urlData } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(rutaStorage);

    const pesoKb = Math.max(1, Math.round(bufferOptimizado.byteLength / 1024));

    return {
        url: urlData.publicUrl,
        path: rutaStorage,
        pesoKb,
        width: info.width,
        height: info.height,
    };
}

export async function eliminarArchivoStorage(
    path: string | null | undefined
): Promise<void> {
    if (!path || !path.trim()) return;

    try {
        const supabase = getSupabaseAdmin();
        await supabase.storage.from(BUCKET).remove([path.trim()]);
    } catch (error) {
        console.error("No se pudo eliminar archivo anterior en Storage:", error);
    }
}