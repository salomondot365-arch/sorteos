import { NextResponse } from "next/server";
import { subirImagenOptimizada } from "@/lib/supabase-storage";

export const runtime = "nodejs";

const TIPOS_PERMITIDOS = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
];

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB de entrada (fotos de celular) -> se comprime a KB

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const archivo = formData.get("file");

        if (!(archivo instanceof File)) {
            return NextResponse.json(
                { error: "Adjunta la captura de tu comprobante de pago." },
                { status: 400 }
            );
        }

        if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
            return NextResponse.json(
                { error: "Formato no permitido. Sube una imagen PNG, JPG o WEBP." },
                { status: 400 }
            );
        }

        if (archivo.size > MAX_BYTES) {
            return NextResponse.json(
                { error: "La captura supera el límite permitido de 10 MB." },
                { status: 400 }
            );
        }

        const arrayBuffer = await archivo.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const resultado = await subirImagenOptimizada(
            buffer,
            "comprobantes",
            "voucher"
        );

        return NextResponse.json(
            {
                url: resultado.url,
                path: resultado.path,
                pesoKb: resultado.pesoKb,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error en POST /api/public/comprobante:", error);
        return NextResponse.json(
            { error: "No se pudo procesar tu comprobante. Intenta nuevamente." },
            { status: 500 }
        );
    }
}