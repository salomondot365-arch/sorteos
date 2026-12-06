import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import { obtenerTicketsAdmin } from "@/lib/tickets-admin";

const patchTicketSchema = z.discriminatedUnion("accion", [
    z.object({
        accion: z.literal("MARCAR_IMPRESOS"),
        ids: z.array(z.string().min(1)).min(1, "Selecciona al menos un ticket"),
    }),
    z.object({
        accion: z.literal("ANULAR"),
        id: z.string().min(1),
        motivoAnulacion: z
            .string()
            .trim()
            .max(250)
            .optional()
            .default("Anulado por administración"),
    }),
    z.object({
        accion: z.literal("REACTIVAR"),
        id: z.string().min(1),
    }),
]);

export async function GET(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permImprimirTickets")) {
            return NextResponse.json(
                { error: "No tienes permisos para acceder a los tickets." },
                { status: 403 }
            );
        }

        const { searchParams } = new URL(request.url);
        const premioId = searchParams.get("premioId") || "TODOS";
        const impreso = searchParams.get("impreso") || "TODOS";
        const anulado = searchParams.get("anulado") || "VIGENTES";
        const q = searchParams.get("q") || "";

        const data = await obtenerTicketsAdmin({
            premioId,
            impreso,
            anulado,
            q,
        });

        return NextResponse.json(data);
    } catch (error) {
        console.error("Error en GET /api/admin/tickets:", error);
        return NextResponse.json(
            { error: "Error al listar los tickets." },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permImprimirTickets")) {
            return NextResponse.json(
                { error: "No tienes permisos para gestionar tickets." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validacion = patchTicketSchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Datos inválidos en la operación de tickets.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;

        if (data.accion === "MARCAR_IMPRESOS") {
            await prisma.ticket.updateMany({
                where: {
                    id: { in: data.ids },
                    anulado: false,
                },
                data: {
                    impreso: true,
                    impresoAt: new Date(),
                    vecesImpreso: { increment: 1 },
                },
            });

            revalidatePath("/admin/tickets");
            return NextResponse.json({
                mensaje: `${data.ids.length} ticket(s) marcados como impresos.`,
            });
        }

        if (data.accion === "ANULAR") {
            await prisma.ticket.update({
                where: { id: data.id },
                data: {
                    anulado: true,
                    motivoAnulacion:
                        data.motivoAnulacion?.trim() || "Anulado por administración",
                },
            });

            revalidatePath("/admin/tickets");
            revalidatePath("/");
            return NextResponse.json({ mensaje: "Ticket anulado correctamente." });
        }

        await prisma.ticket.update({
            where: { id: data.id },
            data: {
                anulado: false,
                motivoAnulacion: null,
            },
        });

        revalidatePath("/admin/tickets");
        revalidatePath("/");
        return NextResponse.json({ mensaje: "Ticket reactivado correctamente." });
    } catch (error) {
        console.error("Error en PATCH /api/admin/tickets:", error);
        return NextResponse.json(
            { error: "No se pudo actualizar el estado del ticket." },
            { status: 500 }
        );
    }
}