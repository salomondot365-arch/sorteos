import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { limpiarCodigoReferido } from "@/lib/inscripciones-service";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const codigo = limpiarCodigoReferido(searchParams.get("codigo") || "");

        if (codigo.length < 3) {
            return NextResponse.json(
                { valido: false, error: "Código de referido demasiado corto." },
                { status: 400 }
            );
        }

        const referidor = await prisma.participante.findUnique({
            where: { codigoPersonal: codigo },
            select: {
                id: true,
                dni: true,
                nombres: true,
                apellidos: true,
                codigoPersonal: true,
                bloqueado: true,
            },
        });

        if (!referidor || referidor.bloqueado) {
            return NextResponse.json({
                valido: false,
                referidor: null,
            });
        }

        return NextResponse.json({
            valido: true,
            referidor: {
                codigoPersonal: referidor.codigoPersonal,
                nombreCompleto: `${referidor.nombres} ${referidor.apellidos}`.trim(),
                dni: referidor.dni,
            },
        });
    } catch (error) {
        console.error("Error en GET /api/public/referido:", error);
        return NextResponse.json(
            { valido: false, error: "No se pudo verificar el código." },
            { status: 500 }
        );
    }
}