import { prisma } from "@/lib/prisma";
import type { TipoAnimacion } from "@prisma/client";

export interface RedSocialItem {
    nombre: string;
    url: string;
}

export interface ConfigPublicaDTO {
    ruc: string;
    razonSocial: string;
    nombreComercial: string;
    slogan: string;
    logoPrincipalUrl: string | null;
    whatsappNumero: string;
    colorPrimario: string;
    colorSecundario: string;
    terminosGenerales: string;
    textoPiePagina: string;
    moduloSorteoActivo: boolean;
    redesSociales: RedSocialItem[];
}

export interface BannerPublicoDTO {
    id: string;
    titulo: string;
    subtitulo: string | null;
    textoBoton: string;
    imagenPngUrl: string;
    animacion: TipoAnimacion;
    premioSlug: string | null;
}

export interface PremioPublicoDTO {
    id: string;
    slug: string;
    titulo: string;
    subtitulo: string | null;
    descripcion: string | null;
    imagenPrincipalUrl: string;
    animacionImagen: TipoAnimacion;
    destacado: boolean;
    mostrarContador: boolean;
    mostrarStock: boolean;
    fechaSorteo: string;
    fechaEntrega: string | null;
    esDePago: boolean;
    precioTicket: number;
    maxTicketsTotal: number | null;
    ticketsEmitidos: number;
    usaReferidos: boolean;
    metaReferidos: number;
    incluyePropioEnMeta: boolean;
    premioAutomaticoReferido: string | null;
    sorteoExtraReferidos: boolean;
    premioSorteoReferidos: string | null;
    serieTicket: string;
    terminosEspecificos: string | null;
}

function normalizarRedes(raw: unknown): RedSocialItem[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter(
            (item): item is { nombre?: unknown; url?: unknown } =>
                typeof item === "object" && item !== null
        )
        .map((item) => ({
            nombre: typeof item.nombre === "string" ? item.nombre.trim() : "",
            url: typeof item.url === "string" ? item.url.trim() : "",
        }))
        .filter((item) => item.nombre.length > 0 && item.url.length > 0);
}

export async function obtenerDatosInicioPublico(): Promise<{
    config: ConfigPublicaDTO;
    banners: BannerPublicoDTO[];
    premios: PremioPublicoDTO[];
}> {
    const [configDb, bannersDb, premiosDb] = await Promise.all([
        prisma.configuracionEmpresa.findUnique({ where: { id: 1 } }),
        prisma.bannerPromocion.findMany({
            where: { activo: true },
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            include: {
                premio: {
                    select: { slug: true, estado: true },
                },
            },
        }),
        prisma.premio.findMany({
            where: { estado: "ACTIVO" },
            orderBy: [{ destacado: "desc" }, { orden: "asc" }, { fechaSorteo: "asc" }],
            include: {
                _count: {
                    select: {
                        tickets: {
                            where: { anulado: false },
                        },
                    },
                },
            },
        }),
    ]);

    const config: ConfigPublicaDTO = {
        ruc: configDb?.ruc || "",
        razonSocial: configDb?.razonSocial || "",
        nombreComercial:
            configDb?.nombreComercial || configDb?.razonSocial || "Sorteos",
        slogan: configDb?.slogan || "",
        logoPrincipalUrl: configDb?.logoPrincipalUrl || null,
        whatsappNumero: configDb?.whatsappNumero || "",
        colorPrimario: configDb?.colorPrimario || "#F59E0B",
        colorSecundario: configDb?.colorSecundario || "#0F172A",
        terminosGenerales: configDb?.terminosGenerales || "",
        textoPiePagina: configDb?.textoPiePagina || "",
        moduloSorteoActivo: configDb?.moduloSorteoActivo ?? true,
        redesSociales: normalizarRedes(configDb?.redesSociales),
    };

    const banners: BannerPublicoDTO[] = bannersDb.map((b) => ({
        id: b.id,
        titulo: b.titulo,
        subtitulo: b.subtitulo,
        textoBoton: b.textoBoton || "Participar ahora",
        imagenPngUrl: b.imagenPngUrl,
        animacion: b.animacion,
        premioSlug: b.premio?.estado === "ACTIVO" ? b.premio.slug : null,
    }));

    const premios: PremioPublicoDTO[] = premiosDb.map((p) => ({
        id: p.id,
        slug: p.slug,
        titulo: p.titulo,
        subtitulo: p.subtitulo,
        descripcion: p.descripcion,
        imagenPrincipalUrl: p.imagenPrincipalUrl,
        animacionImagen: p.animacionImagen,
        destacado: p.destacado,
        mostrarContador: p.mostrarContador,
        mostrarStock: p.mostrarStock,
        fechaSorteo: p.fechaSorteo.toISOString(),
        fechaEntrega: p.fechaEntrega ? p.fechaEntrega.toISOString() : null,
        esDePago: p.esDePago,
        precioTicket: Number(p.precioTicket),
        maxTicketsTotal: p.maxTicketsTotal,
        ticketsEmitidos: p._count.tickets,
        usaReferidos: p.usaReferidos,
        metaReferidos: p.metaReferidos,
        incluyePropioEnMeta: p.incluyePropioEnMeta,
        premioAutomaticoReferido: p.premioAutomaticoReferido,
        sorteoExtraReferidos: p.sorteoExtraReferidos,
        premioSorteoReferidos: p.premioSorteoReferidos,
        serieTicket: p.serieTicket,
        terminosEspecificos: p.terminosEspecificos,
    }));

    return { config, banners, premios };
}