import { Prisma } from "@prisma/client";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { formatearCodigoTicket } from "@/lib/tickets-format";
import type { ConfigPublicaDTO, RedSocialItem } from "@/lib/config-publica";
import type { MetodoPagoItem } from "@/components/admin/ConfigEmpresaForm";

export interface ConfigInscripcionPublica {
    config: ConfigPublicaDTO;
    metodosPago: MetodoPagoItem[];
    escaneoFintaActivo: boolean;
    escaneoFintaProbabilidad: number;
}

export function limpiarDni(raw: string): string {
    return raw.replace(/\D/g, "").trim();
}

export function limpiarWhatsapp(raw: string): string {
    return raw.replace(/\D/g, "").trim();
}

export function limpiarCodigoReferido(raw: string): string {
    return raw.replace(/[^A-Za-z0-9]/g, "").trim().toUpperCase();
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

function normalizarMetodosPagoActivos(raw: unknown): MetodoPagoItem[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter(
            (item): item is Record<string, unknown> =>
                typeof item === "object" && item !== null
        )
        .map((item, idx) => ({
            id: typeof item.id === "string" ? item.id : `mp-${idx}`,
            nombre: typeof item.nombre === "string" ? item.nombre.trim() : "",
            titular: typeof item.titular === "string" ? item.titular.trim() : "",
            numero: typeof item.numero === "string" ? item.numero.trim() : "",
            instrucciones:
                typeof item.instrucciones === "string" ? item.instrucciones.trim() : "",
            qrUrl: typeof item.qrUrl === "string" ? item.qrUrl : null,
            qrPath: typeof item.qrPath === "string" ? item.qrPath : null,
            activo: typeof item.activo === "boolean" ? item.activo : true,
        }))
        .filter((item) => item.activo && item.nombre.length > 0);
}

export async function obtenerConfigPublicaExtendida(): Promise<ConfigInscripcionPublica> {
    const configDb = await prisma.configuracionEmpresa.findUnique({
        where: { id: 1 },
    });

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

    return {
        config,
        metodosPago: normalizarMetodosPagoActivos(configDb?.metodosPago),
        escaneoFintaActivo: configDb?.escaneoFintaActivo ?? true,
        escaneoFintaProbabilidad: configDb?.escaneoFintaProbabilidad ?? 35,
    };
}

/**
 * Genera un código personal único con iniciales + 3 dígitos (ej: ES198).
 */
export async function generarCodigoPersonalUnico(
    tx: Prisma.TransactionClient,
    nombres: string,
    apellidos: string
): Promise<string> {
    const primeraNombre =
        nombres
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^A-Za-z]/g, "")
            .toUpperCase()
            .charAt(0) || "P";

    const primeraApellido =
        apellidos
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^A-Za-z]/g, "")
            .toUpperCase()
            .charAt(0) || "X";

    const prefijo = `${primeraNombre}${primeraApellido}`;

    for (let intento = 0; intento < 30; intento++) {
        const digitos = crypto.randomInt(100, 1000);
        const candidato = `${prefijo}${digitos}`;
        const existe = await tx.participante.findUnique({
            where: { codigoPersonal: candidato },
            select: { id: true },
        });
        if (!existe) return candidato;
    }

    for (let intento = 0; intento < 20; intento++) {
        const digitos = crypto.randomInt(1000, 10000);
        const candidato = `${prefijo}${digitos}`;
        const existe = await tx.participante.findUnique({
            where: { codigoPersonal: candidato },
            select: { id: true },
        });
        if (!existe) return candidato;
    }

    return `${prefijo}${Date.now().toString().slice(-5)}`;
}

/**
 * Emite N tickets correlativos de forma atómica evitando duplicados en concurrencia.
 */
export async function emitirTicketsParaInscripcion(
    tx: Prisma.TransactionClient,
    params: {
        premioId: string;
        participanteId: string;
        inscripcionId: string;
        cantidad: number;
    }
) {
    const { premioId, participanteId, inscripcionId, cantidad } = params;

    const premioActualizado = await tx.premio.update({
        where: { id: premioId },
        data: {
            ultimoCorrelativo: {
                increment: cantidad,
            },
        },
        select: {
            serieTicket: true,
            separadorTicket: true,
            longitudCorrelativo: true,
            ultimoCorrelativo: true,
        },
    });

    const correlativoInicio = premioActualizado.ultimoCorrelativo - cantidad + 1;
    const ticketsCreados = [];

    for (let i = 0; i < cantidad; i++) {
        const correlativo = correlativoInicio + i;
        const codigo = formatearCodigoTicket(
            premioActualizado.serieTicket,
            premioActualizado.separadorTicket,
            premioActualizado.longitudCorrelativo,
            correlativo
        );

        const ticket = await tx.ticket.create({
            data: {
                codigo,
                correlativo,
                tipo: "SORTEO",
                premioId,
                participanteId,
                inscripcionId,
                codigoBarrasValor: codigo,
            },
        });

        ticketsCreados.push(ticket);
    }

    return ticketsCreados;
}

/**
 * Recalcula y sincroniza el progreso de referidos aprobados para un referidor en un premio.
 * Reutilizable tanto en premios gratis (al instante) como al aprobar pagos en el panel admin.
 */
export async function sincronizarProgresoReferido(
    tx: Prisma.TransactionClient,
    premioId: string,
    referidorId: string
) {
    const premio = await tx.premio.findUnique({
        where: { id: premioId },
        select: {
            usaReferidos: true,
            metaReferidos: true,
        },
    });

    if (!premio || !premio.usaReferidos) return null;

    const cantidadAprobados = await tx.inscripcion.count({
        where: {
            premioId,
            referidorId,
            estado: "APROBADO",
        },
    });

    const meta = Math.max(1, premio.metaReferidos);
    const metasCompletadas = Math.floor(cantidadAprobados / meta);
    const metaAlcanzada = metasCompletadas >= 1;

    const existente = await tx.progresoReferido.findUnique({
        where: {
            premioId_participanteId: {
                premioId,
                participanteId: referidorId,
            },
        },
    });

    if (existente) {
        return tx.progresoReferido.update({
            where: { id: existente.id },
            data: {
                cantidadReferidos: cantidadAprobados,
                metasCompletadas,
                metaAlcanzada,
                fechaMetaAlcanzada:
                    metaAlcanzada && !existente.fechaMetaAlcanzada
                        ? new Date()
                        : existente.fechaMetaAlcanzada,
            },
        });
    }

    return tx.progresoReferido.create({
        data: {
            premioId,
            participanteId: referidorId,
            cantidadReferidos: cantidadAprobados,
            metasCompletadas,
            metaAlcanzada,
            fechaMetaAlcanzada: metaAlcanzada ? new Date() : null,
        },
    });
}