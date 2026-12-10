export interface TramoPrecioReferido {
    minPersonas: number;
    precio: number;
}

export interface TramoDescuentoCantidad {
    minTickets: number;
    descuentoSoles: number;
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
    // Descuento por cantidad de tickets comprados sin referidos (opcional para retrocompatibilidad)
    usaDescuentoCantidad?: boolean;
    escalaDescuentoCantidad?: TramoDescuentoCantidad[];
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
    // Detalle de descuento por cantidad de tickets (sin referidos)
    tipoDescuentoTitular: "NINGUNO" | "REFERIDOS" | "CANTIDAD";
    descuentoCantidadSoles: number;
    tramoCantidadAplicado: TramoDescuentoCantidad | null;
    siguienteTramoCantidad: TramoDescuentoCantidad | null;
    faltanTicketsSiguienteTramo: number;
}

function redondearMoneda(valor: number): number {
    return Math.round(valor * 100) / 100;
}

/**
 * Normaliza, valida y ordena ascendentemente la escala de precios por referidos almacenada en JSON.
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
 * Normaliza, valida y ordena ascendentemente la escala de descuentos por cantidad de tickets.
 * Ejemplo: [{ minTickets: 5, descuentoSoles: 5 }, { minTickets: 10, descuentoSoles: 10 }]
 */
export function normalizarDescuentoCantidad(
    raw: unknown
): TramoDescuentoCantidad[] {
    if (!Array.isArray(raw)) return [];

    const mapaPorMin = new Map<number, number>();

    for (const item of raw) {
        if (typeof item !== "object" || item === null) continue;
        const registro = item as Record<string, unknown>;
        const minTickets = Math.floor(Number(registro.minTickets));
        const descuentoSoles = Number(registro.descuentoSoles);

        if (
            Number.isFinite(minTickets) &&
            minTickets >= 2 &&
            Number.isFinite(descuentoSoles) &&
            descuentoSoles > 0
        ) {
            mapaPorMin.set(minTickets, redondearMoneda(descuentoSoles));
        }
    }

    return Array.from(mapaPorMin.entries())
        .map(([minTickets, descuentoSoles]) => ({ minTickets, descuentoSoles }))
        .sort((a, b) => a.minTickets - b.minTickets);
}

/**
 * Motor único de cálculo usado tanto en el navegador (vista en vivo)
 * como en el servidor (al crear inscripciones), impidiendo manipulación de precios.
 * Soporta escala por referidos y descuento por cantidad de tickets sin referidos.
 */
export function calcularPrecioConReferidos(
    params: ParametrosCalculoPrecio
): ResultadoCalculoPrecio {
    const cantTitular = Math.max(
        1,
        Math.floor(params.cantidadTicketsTitular || 1)
    );
    const cantRefLote = Math.max(
        0,
        Math.floor(params.cantidadReferidosEnLote || 0)
    );
    const totalTicketsLote = cantTitular + cantRefLote;
    const totalPersonasEscala =
        1 +
        Math.max(0, Math.floor(params.referidosPreviosAprobados || 0)) +
        cantRefLote;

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
            tipoDescuentoTitular: "NINGUNO",
            descuentoCantidadSoles: 0,
            tramoCantidadAplicado: null,
            siguienteTramoCantidad: null,
            faltanTicketsSiguienteTramo: 0,
        };
    }

    const precioBase = redondearMoneda(Math.max(0, params.precioBase || 0));
    const subtotalTitularSinDescuento = redondearMoneda(precioBase * cantTitular);

    // 1. Evaluar escala por referidos (si aplica)
    const tramosRef = params.usaEscalaPrecios
        ? normalizarEscalaPrecios(params.escalaPrecios)
        : [];

    let precioUnitarioReferido = precioBase;
    let precioUnitarioTitularPorRef = precioBase;
    let tramoAplicado: TramoPrecioReferido | null = null;
    let siguienteTramo: TramoPrecioReferido | null = null;
    let faltanParaSiguienteTramo = 0;
    let topeMinimoAplicado = false;

    if (params.usaEscalaPrecios && tramosRef.length > 0) {
        const pisoConfigurado = Math.max(0, Number(params.precioMinimoTicket || 0));
        const pisoEfectivo =
            pisoConfigurado > 0 ? Math.min(precioBase, pisoConfigurado) : 0;

        const aplicarPiso = (precioCrudo: number) =>
            redondearMoneda(Math.max(pisoEfectivo, Math.min(precioBase, precioCrudo)));

        for (const tramo of tramosRef) {
            if (totalPersonasEscala >= tramo.minPersonas) {
                tramoAplicado = tramo;
            }
        }

        const precioBrutoTramo = tramoAplicado ? tramoAplicado.precio : precioBase;
        const precioEscalaFinal = aplicarPiso(precioBrutoTramo);
        topeMinimoAplicado = pisoEfectivo > 0 && precioBrutoTramo < pisoEfectivo;

        const sigRef =
            tramosRef.find(
                (t) =>
                    t.minPersonas > totalPersonasEscala &&
                    aplicarPiso(t.precio) < precioEscalaFinal
            ) || null;

        if (sigRef) {
            siguienteTramo = {
                minPersonas: sigRef.minPersonas,
                precio: aplicarPiso(sigRef.precio),
            };
            faltanParaSiguienteTramo = Math.max(
                0,
                sigRef.minPersonas - totalPersonasEscala
            );
        }

        precioUnitarioReferido = precioEscalaFinal;
        precioUnitarioTitularPorRef = params.descuentoAplicaATitular
            ? precioEscalaFinal
            : precioBase;
    }

    const subtotalTitularPorRef = redondearMoneda(
        precioUnitarioTitularPorRef * cantTitular
    );
    const ahorroTitularPorRef = redondearMoneda(
        Math.max(0, subtotalTitularSinDescuento - subtotalTitularPorRef)
    );

    // 2. Evaluar descuento por cantidad de tickets del titular (sin referidos)
    const tramosCant = params.usaDescuentoCantidad
        ? normalizarDescuentoCantidad(params.escalaDescuentoCantidad)
        : [];

    let tramoCantidadAplicado: TramoDescuentoCantidad | null = null;
    let siguienteTramoCantidad: TramoDescuentoCantidad | null = null;
    let faltanTicketsSiguienteTramo = 0;
    let descuentoCantidadBruto = 0;

    if (params.usaDescuentoCantidad && tramosCant.length > 0) {
        for (const tramo of tramosCant) {
            if (cantTitular >= tramo.minTickets) {
                tramoCantidadAplicado = tramo;
            }
        }

        if (tramoCantidadAplicado) {
            // Nunca dejar el subtotal negativo
            descuentoCantidadBruto = redondearMoneda(
                Math.min(
                    subtotalTitularSinDescuento,
                    tramoCantidadAplicado.descuentoSoles
                )
            );
        }

        const sigCant =
            tramosCant.find(
                (t) =>
                    t.minTickets > cantTitular &&
                    t.descuentoSoles > descuentoCantidadBruto
            ) || null;

        if (sigCant) {
            siguienteTramoCantidad = sigCant;
            faltanTicketsSiguienteTramo = Math.max(
                0,
                sigCant.minTickets - cantTitular
            );
        }
    }

    // 3. Elegir automáticamente el beneficio más conveniente para el titular
    let subtotalTitular = subtotalTitularSinDescuento;
    let precioUnitarioTitular = precioBase;
    let tipoDescuentoTitular: "NINGUNO" | "REFERIDOS" | "CANTIDAD" = "NINGUNO";
    let descuentoCantidadSoles = 0;

    if (
        descuentoCantidadBruto > 0 &&
        descuentoCantidadBruto >= ahorroTitularPorRef
    ) {
        subtotalTitular = redondearMoneda(
            Math.max(0, subtotalTitularSinDescuento - descuentoCantidadBruto)
        );
        precioUnitarioTitular = redondearMoneda(subtotalTitular / cantTitular);
        tipoDescuentoTitular = "CANTIDAD";
        descuentoCantidadSoles = descuentoCantidadBruto;
    } else if (ahorroTitularPorRef > 0) {
        subtotalTitular = subtotalTitularPorRef;
        precioUnitarioTitular = precioUnitarioTitularPorRef;
        tipoDescuentoTitular = "REFERIDOS";
    }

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
        siguienteTramo,
        faltanParaSiguienteTramo,
        topeMinimoAplicado,
        tieneDescuentoActivo: ahorroTotal > 0,
        tipoDescuentoTitular,
        descuentoCantidadSoles,
        tramoCantidadAplicado,
        siguienteTramoCantidad,
        faltanTicketsSiguienteTramo,
    };
}