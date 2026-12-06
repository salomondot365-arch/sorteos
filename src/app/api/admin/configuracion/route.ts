import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";

const metodoPagoSchema = z.object({
    id: z.string().min(1),
    nombre: z.string().trim().min(1, "Nombre del método requerido"),
    titular: z.string().trim().default(""),
    numero: z.string().trim().default(""),
    instrucciones: z.string().trim().default(""),
    qrUrl: z.string().trim().nullable().optional(),
    qrPath: z.string().trim().nullable().optional(),
    activo: z.boolean().default(true),
});

const redSocialSchema = z.object({
    id: z.string().min(1),
    nombre: z.string().trim().min(1, "Nombre de red social requerido"),
    url: z.string().trim().min(1, "URL requerida"),
});

const configuracionSchema = z.object({
    ruc: z.string().trim().max(20).default(""),
    razonSocial: z.string().trim().min(1, "La razón social es obligatoria").max(160),
    nombreComercial: z.string().trim().max(120).nullable().optional(),
    slogan: z.string().trim().max(200).nullable().optional(),
    logoPrincipalUrl: z.string().trim().nullable().optional(),
    logoPrincipalPath: z.string().trim().nullable().optional(),
    logoTicketUrl: z.string().trim().nullable().optional(),
    logoTicketPath: z.string().trim().nullable().optional(),
    faviconUrl: z.string().trim().nullable().optional(),
    faviconPath: z.string().trim().nullable().optional(),
    whatsappNumero: z.string().trim().max(25).default(""),
    colorPrimario: z
        .string()
        .regex(/^#[0-9A-Fa-f]{6}$/, "Color primario hexadecimal inválido")
        .default("#F59E0B"),
    colorSecundario: z
        .string()
        .regex(/^#[0-9A-Fa-f]{6}$/, "Color secundario hexadecimal inválido")
        .default("#0F172A"),
    terminosGenerales: z.string().default(""),
    textoPiePagina: z.string().trim().max(200).nullable().optional(),
    moduloSorteoActivo: z.boolean().default(true),
    escaneoFintaActivo: z.boolean().default(true),
    escaneoFintaProbabilidad: z.number().int().min(0).max(100).default(35),
    plantillaMsgAprobado: z.string().min(5),
    plantillaMsgGratis: z.string().min(5),
    plantillaMsgNoValido: z.string().min(5),
    plantillaMsgReferidoMeta: z.string().min(5),
    metodosPago: z.array(metodoPagoSchema).default([]),
    redesSociales: z.array(redSocialSchema).default([]),
});

export async function GET() {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!usuario) {
            return NextResponse.json({ error: "No autenticado." }, { status: 401 });
        }

        const config = await prisma.configuracionEmpresa.upsert({
            where: { id: 1 },
            update: {},
            create: { id: 1 },
        });

        return NextResponse.json({ configuracion: config });
    } catch (error) {
        console.error("Error en GET /api/admin/configuracion:", error);
        return NextResponse.json(
            { error: "Error al obtener la configuración." },
            { status: 500 }
        );
    }
}

export async function PUT(request: Request) {
    try {
        const usuario = await obtenerUsuarioActual();
        if (!tienePermiso(usuario, "permEditarConfig")) {
            return NextResponse.json(
                { error: "No tienes permisos para editar la configuración." },
                { status: 403 }
            );
        }

        const body = await request.json();
        const validacion = configuracionSchema.safeParse(body);

        if (!validacion.success) {
            return NextResponse.json(
                {
                    error:
                        validacion.error.issues[0]?.message ||
                        "Datos de configuración inválidos.",
                },
                { status: 400 }
            );
        }

        const data = validacion.data;

        const actualizada = await prisma.configuracionEmpresa.upsert({
            where: { id: 1 },
            update: {
                ruc: data.ruc,
                razonSocial: data.razonSocial,
                nombreComercial: data.nombreComercial || null,
                slogan: data.slogan || null,
                logoPrincipalUrl: data.logoPrincipalUrl || null,
                logoPrincipalPath: data.logoPrincipalPath || null,
                logoTicketUrl: data.logoTicketUrl || null,
                logoTicketPath: data.logoTicketPath || null,
                faviconUrl: data.faviconUrl || null,
                faviconPath: data.faviconPath || null,
                whatsappNumero: data.whatsappNumero,
                colorPrimario: data.colorPrimario,
                colorSecundario: data.colorSecundario,
                terminosGenerales: data.terminosGenerales,
                textoPiePagina: data.textoPiePagina || null,
                moduloSorteoActivo: data.moduloSorteoActivo,
                escaneoFintaActivo: data.escaneoFintaActivo,
                escaneoFintaProbabilidad: data.escaneoFintaProbabilidad,
                plantillaMsgAprobado: data.plantillaMsgAprobado,
                plantillaMsgGratis: data.plantillaMsgGratis,
                plantillaMsgNoValido: data.plantillaMsgNoValido,
                plantillaMsgReferidoMeta: data.plantillaMsgReferidoMeta,
                metodosPago: data.metodosPago,
                redesSociales: data.redesSociales,
            },
            create: {
                id: 1,
                ruc: data.ruc,
                razonSocial: data.razonSocial,
                nombreComercial: data.nombreComercial || null,
                slogan: data.slogan || null,
                logoPrincipalUrl: data.logoPrincipalUrl || null,
                logoPrincipalPath: data.logoPrincipalPath || null,
                logoTicketUrl: data.logoTicketUrl || null,
                logoTicketPath: data.logoTicketPath || null,
                faviconUrl: data.faviconUrl || null,
                faviconPath: data.faviconPath || null,
                whatsappNumero: data.whatsappNumero,
                colorPrimario: data.colorPrimario,
                colorSecundario: data.colorSecundario,
                terminosGenerales: data.terminosGenerales,
                textoPiePagina: data.textoPiePagina || null,
                moduloSorteoActivo: data.moduloSorteoActivo,
                escaneoFintaActivo: data.escaneoFintaActivo,
                escaneoFintaProbabilidad: data.escaneoFintaProbabilidad,
                plantillaMsgAprobado: data.plantillaMsgAprobado,
                plantillaMsgGratis: data.plantillaMsgGratis,
                plantillaMsgNoValido: data.plantillaMsgNoValido,
                plantillaMsgReferidoMeta: data.plantillaMsgReferidoMeta,
                metodosPago: data.metodosPago,
                redesSociales: data.redesSociales,
            },
        });

        revalidatePath("/");
        revalidatePath("/admin");
        revalidatePath("/admin/login");
        revalidatePath("/admin/configuracion");

        return NextResponse.json({
            mensaje: "Configuración guardada correctamente.",
            configuracion: actualizada,
        });
    } catch (error) {
        console.error("Error en PUT /api/admin/configuracion:", error);
        return NextResponse.json(
            { error: "Error al guardar la configuración." },
            { status: 500 }
        );
    }
}