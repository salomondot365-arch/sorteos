import { NextResponse } from "next/server";
import { obtenerUsuarioActual, tieneAlgunPermiso } from "@/lib/permisos";
import {
    subirImagenOptimizada,
    eliminarArchivoStorage,
    type CarpetaStorage,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";

const CARPETAS_VALIDAS: CarpetaStorage[] = [
    "branding",
    "premios",
    "banners",
    "comprobantes",
    "pagos",
];

const TIPOS_PERMITIDOS = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
];

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB de entrada antes de comprimir a KB

export async function POST(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (
            !tieneAlgunPermiso(usuario, [
                "permEditarConfig",
                "permGestionarPremios",
                "permGestionarBanners",
            ])
        ) {
            return NextResponse.json(
                { error: "No tienes permisos para subir archivos." },
                { status: 403 }
            );
        }

        const formData = await request.formData();
        const archivo = formData.get("file");
        const carpetaRaw = String(formData.get("carpeta") || "branding");
        const prefijo = String(formData.get("prefijo") || "img");
        const pathAnterior = formData.get("pathAnterior")
            ? String(formData.get("pathAnterior"))
            : null;

        if (!CARPETAS_VALIDAS.includes(carpetaRaw as CarpetaStorage)) {
            return NextResponse.json(
                { error: "Carpeta de destino no válida." },
                { status: 400 }
            );
        }

        if (!(archivo instanceof File)) {
            return NextResponse.json(
                { error: "No se recibió ninguna imagen." },
                { status: 400 }
            );
        }

        if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
            return NextResponse.json(
                { error: "Formato no permitido. Usa PNG, JPG o WEBP." },
                { status: 400 }
            );
        }

        if (archivo.size > MAX_BYTES) {
            return NextResponse.json(
                { error: "La imagen supera el límite de 8 MB." },
                { status: 400 }
            );
        }

        const arrayBuffer = await archivo.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const resultado = await subirImagenOptimizada(
            buffer,
            carpetaRaw as CarpetaStorage,
            prefijo
        );

        if (pathAnterior) {
            await eliminarArchivoStorage(pathAnterior);
        }

        return NextResponse.json(resultado, { status: 201 });
    } catch (error) {
        console.error("Error en POST /api/admin/upload:", error);
        const mensaje =
            error instanceof Error
                ? error.message
                : "Error interno al subir la imagen.";
        return NextResponse.json({ error: mensaje }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (
            !tieneAlgunPermiso(usuario, [
                "permEditarConfig",
                "permGestionarPremios",
                "permGestionarBanners",
            ])
        ) {
            return NextResponse.json(
                { error: "No tienes permisos para eliminar archivos." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const path = typeof body?.path === "string" ? body.path : "";

        if (!path) {
            return NextResponse.json(
                { error: "Debes indicar la ruta del archivo." },
                { status: 400 }
            );
        }

        await eliminarArchivoStorage(path);
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Error en DELETE /api/admin/upload:", error);
        return NextResponse.json(
            { error: "No se pudo eliminar el archivo." },
            { status: 500 }
        );
    }
}