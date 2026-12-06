export interface DatosPlantillaWhatsapp {
    nombre: string;
    premio: string;
    ticket?: string;
    premioReferido?: string;
}

/**
 * Normaliza un número de WhatsApp agregando el prefijo de Perú (51)
 * si el participante escribió un celular local de 9 dígitos.
 */
export function formatearNumeroWhatsapp(raw: string): string {
    const soloDigitos = (raw || "").replace(/\D/g, "");
    if (!soloDigitos) return "";
    if (soloDigitos.length === 9 && soloDigitos.startsWith("9")) {
        return `51${soloDigitos}`;
    }
    return soloDigitos;
}

/**
 * Reemplaza variables {NOMBRE}, {PREMIO}, {TICKET} y {PREMIO_REFERIDO}
 * en la plantilla configurada desde el panel de empresa.
 */
export function construirMensajeWhatsapp(
    plantilla: string,
    datos: DatosPlantillaWhatsapp
): string {
    return plantilla
        .replace(/\{NOMBRE\}/gi, datos.nombre.trim())
        .replace(/\{PREMIO\}/gi, datos.premio.trim())
        .replace(/\{TICKET\}/gi, (datos.ticket || "").trim())
        .replace(/\{PREMIO_REFERIDO\}/gi, (datos.premioReferido || "").trim());
}

/**
 * Genera el enlace oficial de WhatsApp listo para abrir el chat con el texto precargado.
 */
export function construirUrlWhatsapp(numero: string, mensaje: string): string {
    const telefono = formatearNumeroWhatsapp(numero);
    if (!telefono) return "";
    return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}