import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { limpiarDni } from "@/lib/inscripciones-service";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const dni = limpiarDni(searchParams.get("dni") || "");
        const premioId = (searchParams.get("premioId") || "").trim();

        if (dni.length < 8 || dni.length > 12) {
            return NextResponse.json(
                { error: "Ingresa un DNI válido (entre 8 y 12 dígitos)." },
                { status: 400 }
            );
        }

        const participante = await prisma.participante.findUnique({
            where: { dni },
            select: {
                id: true,
                dni: true,
                nombres: true,
                apellidos: true,
                whatsapp: true,
                codigoPersonal: true,
                bloqueado: true,
            },
        });

        if (!participante) {
            return NextResponse.json({
                encontrado: false,
                participante: null,
                referidosAprobadosEnPremio: 0,
                ticketsEnPremio: 0,
            });
        }

        let referidosAprobadosEnPremio = 0;
        let ticketsEnPremio = 0;

        if (premioId) {
            const [conteoReferidos, conteoTickets] = await Promise.all([
                prisma.inscripcion.count({
                    where: {
                        premioId,
                        referidorId: participante.id,
                        estado: "APROBADO",
                    },
                }),
                prisma.ticket.count({
                    where: {
                        premioId,
                        participanteId: participante.id,
                        anulado: false,
                    },
                }),
            ]);

            referidosAprobadosEnPremio = conteoReferidos;
            ticketsEnPremio = conteoTickets;
        }

        return NextResponse.json({
            encontrado: true,
            participante,
            referidosAprobadosEnPremio,
            ticketsEnPremio,
        });
    } catch (error) {
        console.error("Error en GET /api/public/participante:", error);
        return NextResponse.json(
            { error: "No se pudo consultar el DNI en este momento." },
            { status: 500 }
        );
    }
}