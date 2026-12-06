import { NextResponse } from "next/server";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import { obtenerInscripcionesValidacion } from "@/lib/validaciones-admin";

export async function GET(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permValidarPagos")) {
            return NextResponse.json(
                { error: "No tienes permisos para validar pagos." },
                { status: 403 }
            );
        }

        const { searchParams } = new URL(request.url);
        const estado = searchParams.get("estado") || "TODOS";
        const premioId = searchParams.get("premioId") || "TODOS";
        const q = searchParams.get("q") || "";

        const resultado = await obtenerInscripcionesValidacion({
            estado,
            premioId,
            q,
        });

        return NextResponse.json(resultado);
    } catch (error) {
        console.error("Error en GET /api/admin/validaciones:", error);
        return NextResponse.json(
            { error: "Error al listar las operaciones." },
            { status: 500 }
        );
    }
}