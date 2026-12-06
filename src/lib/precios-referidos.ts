export interface TramoPrecioReferido {
    minPersonas: number;
    precio: number;
}

export interface ParametrosCalculoPrecio {
    esDePago: boolean;
    precioBase: number;
    usaEscalaPrecios: boolean;
    escalaPrecios: TramoPrecioReferido[];
    precioMinimoTicket: number;
    descuentoAplicaATitular: boolean;
    referidosPreviosAprobados: number;
    cantidadTicketsTitular: number;
    cantidadReferidosEnLote: number;
}

export interface ResultadoCalculoPrecio {
    precioBase: number;
    precioUnitarioTitular: number;
    precioUnitarioReferido: number;
    subtotalTitular: number;
    subtotalReferidos: number;
    totalTicketsLote: number;
    totalAPagar: number;
    totalSinDescuento: number;
    ahorroTotal: number;
    totalPersonasEscala: number;
    tramoAplicado: TramoPrecioReferido | null;
    siguienteTramo: TramoPrecioReferido | null;
    faltanParaSiguienteTramo: number;
    topeMinimoAplicado: boolean;
    tieneDescuentoActivo: boolean;
}

function redondearMoneda(valor: number): number {
    return Math.round(valor * 100) / 100;
}

/**
 * Normaliza, valida y ordena ascendentemente la escala de precios almacenada en JSON.
 */
export function normalizarEscalaPrecios(raw: unknown): TramoPrecioReferido[] {
    if (!Array.isArray(raw)) return [];

    const mapaPorMin = new Map<number, number>();

    for (const item of raw) {
        if (typeof item !== "object" || item === null) continue;
        const registro = item as Record<string, unknown>;
        const minPersonas = Math.floor(Number(registro.minPersonas));
        const precio = Number(registro.precio);

        if (
            Number.isFinite(minPersonas) &&
            minPersonas >= 1 &&
            Number.isFinite(precio) &&
            precio >= 0
        ) {
            mapaPorMin.set(minPersonas, redondearMoneda(precio));
        }
    }

    return Array.from(mapaPorMin.entries())
        .map(([minPersonas, precio]) => ({ minPersonas, precio }))
        .sort((a, b) => a.minPersonas - b.minPersonas);
}

/**
 * Motor único de cálculo usado tanto en el navegador (vista en vivo)
 * como en el servidor (al crear inscripciones), impidiendo manipulación de precios.
 */
export function calcularPrecioConReferidos(
    params: ParametrosCalculoPrecio
): ResultadoCalculoPrecio {
    const cantTitular = Math.max(1, Math.floor(params.cantidadTicketsTitular || 1));
    const cantRefLote = Math.max(0, Math.floor(params.cantidadReferidosEnLote || 0));
    const totalTicketsLote = cantTitular + cantRefLote;
    const totalPersonasEscala =
        1 + Math.max(0, Math.floor(params.referidosPreviosAprobados || 0)) + cantRefLote;

    if (!params.esDePago) {
        return {
            precioBase: 0,
            precioUnitarioTitular: 0,
            precioUnitarioReferido: 0,
            subtotalTitular: 0,
            subtotalReferidos: 0,
            totalTicketsLote,
            totalAPagar: 0,
            totalSinDescuento: 0,
            ahorroTotal: 0,
            totalPersonasEscala,
            tramoAplicado: null,
            siguienteTramo: null,
            faltanParaSiguienteTramo: 0,
            topeMinimoAplicado: false,
            tieneDescuentoActivo: false,
        };
    }

    const precioBase = redondearMoneda(Math.max(0, params.precioBase || 0));
    const tramos = normalizarEscalaPrecios(params.escalaPrecios);

    if (!params.usaEscalaPrecios || tramos.length === 0) {
        const subtotalTitular = redondearMoneda(precioBase * cantTitular);
        const subtotalReferidos = redondearMoneda(precioBase * cantRefLote);
        const totalAPagar = redondearMoneda(subtotalTitular + subtotalReferidos);

        return {
            precioBase,
            precioUnitarioTitular: precioBase,
            precioUnitarioReferido: precioBase,
            subtotalTitular,
            subtotalReferidos,
            totalTicketsLote,
            totalAPagar,
            totalSinDescuento: totalAPagar,
            ahorroTotal: 0,
            totalPersonasEscala,
            tramoAplicado: null,
            siguienteTramo: null,
            faltanParaSiguienteTramo: 0,
            topeMinimoAplicado: false,
            tieneDescuentoActivo: false,
        };
    }

    // Tope/piso mínimo configurable (ej. S/ 10 -> ningún ticket baja de S/ 10)
    const pisoConfigurado = Math.max(0, Number(params.precioMinimoTicket || 0));
    const pisoEfectivo =
        pisoConfigurado > 0 ? Math.min(precioBase, pisoConfigurado) : 0;

    const aplicarPiso = (precioCrudo: number) =>
        redondearMoneda(Math.max(pisoEfectivo, Math.min(precioBase, precioCrudo)));

    // Buscar el tramo más alto alcanzado según totalPersonasEscala
    let tramoAplicado: TramoPrecioReferido | null = null;
    for (const tramo of tramos) {
        if (totalPersonasEscala >= tramo.minPersonas) {
            tramoAplicado = tramo;
        }
    }

    const precioBrutoTramo = tramoAplicado ? tramoAplicado.precio : precioBase;
    const precioEscalaFinal = aplicarPiso(precioBrutoTramo);
    const topeMinimoAplicado =
        pisoEfectivo > 0 && precioBrutoTramo < pisoEfectivo;

    // Buscar si existe un siguiente tramo que reduzca aún más el precio
    const siguienteTramo =
        tramos.find(
            (t) =>
                t.minPersonas > totalPersonasEscala &&
                aplicarPiso(t.precio) < precioEscalaFinal
        ) || null;

    const faltanParaSiguienteTramo = siguienteTramo
        ? Math.max(0, siguienteTramo.minPersonas - totalPersonasEscala)
        : 0;

    const precioUnitarioReferido = precioEscalaFinal;
    const precioUnitarioTitular = params.descuentoAplicaATitular
        ? precioEscalaFinal
        : precioBase;

    const subtotalTitular = redondearMoneda(precioUnitarioTitular * cantTitular);
    const subtotalReferidos = redondearMoneda(
        precioUnitarioReferido * cantRefLote
    );
    const totalAPagar = redondearMoneda(subtotalTitular + subtotalReferidos);
    const totalSinDescuento = redondearMoneda(precioBase * totalTicketsLote);
    const ahorroTotal = redondearMoneda(
        Math.max(0, totalSinDescuento - totalAPagar)
    );

    return {
        precioBase,
        precioUnitarioTitular,
        precioUnitarioReferido,
        subtotalTitular,
        subtotalReferidos,
        totalTicketsLote,
        totalAPagar,
        totalSinDescuento,
        ahorroTotal,
        totalPersonasEscala,
        tramoAplicado,
        siguienteTramo: siguienteTramo
            ? {
                minPersonas: siguienteTramo.minPersonas,
                precio: aplicarPiso(siguienteTramo.precio),
            }
            : null,
        faltanParaSiguienteTramo,
        topeMinimoAplicado,
        tieneDescuentoActivo:
            precioUnitarioTitular < precioBase || precioUnitarioReferido < precioBase,
    };
}