//src/components/public/FormularioInscripcion.tsx
"use client";

import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FormEvent,
} from "react";
import Link from "next/link";
import {
    Search,
    Lock,
    CheckCircle2,
    AlertCircle,
    Loader2,
    CreditCard,
    Copy,
    Check,
    Upload,
    Users,
    Ticket,
    ArrowRight,
    ArrowLeft,
    ShieldAlert,
    FileText,
    Share2,
    MessageCircle,
    QrCode,
    X,
    UserPlus,
    Trash2,
    TrendingDown,
    Sparkles,
    Tag,
} from "lucide-react";
import type { MetodoPagoItem } from "@/components/admin/ConfigEmpresaForm";
import EscaneoComprobanteModal from "@/components/public/EscaneoComprobanteModal";
import ModalTerminos from "@/components/public/ModalTerminos";
import {
    calcularPrecioConReferidos,
    type TramoDescuentoCantidad,
    type TramoPrecioReferido,
} from "@/lib/precios-referidos";

export interface PremioFormularioDTO {
    id: string;
    slug: string;
    titulo: string;
    esDePago: boolean;
    precioTicket: number;
    permitirMultiplesTickets: boolean;
    maxTicketsTotal: number | null;
    maxTicketsPorPersona: number;
    ticketsEmitidos: number;
    usaDescuentoCantidad: boolean;
    escalaDescuentoCantidad: TramoDescuentoCantidad[];
    usaReferidos: boolean;
    metaReferidos: number;
    incluyePropioEnMeta: boolean;
    premioAutomaticoReferido: string | null;
    sorteoExtraReferidos: boolean;
    premioSorteoReferidos: string | null;
    usaEscalaPrecios: boolean;
    escalaPrecios: TramoPrecioReferido[];
    precioMinimoTicket: number;
    descuentoAplicaATitular: boolean;
    permiteInscripcionGrupal: boolean;
    terminosEspecificos: string | null;
}

interface FormularioInscripcionProps {
    premio: PremioFormularioDTO;
    metodosPago: MetodoPagoItem[];
    colorPrimario: string;
    terminosGenerales: string;
    escaneoFintaActivo: boolean;
    escaneoFintaProbabilidad: number;
    codigoReferidoInicial?: string;
    enfocarDniInicial?: boolean;
}

interface ReferidoLoteItem {
    localId: string;
    dni: string;
    nombres: string;
    apellidos: string;
    whatsapp: string;
    dniBloqueado: boolean;
    buscando: boolean;
}

interface ReferidoResultadoDTO {
    dni: string;
    nombres: string;
    apellidos: string;
    whatsapp: string;
    codigoPersonal: string;
    precioAplicado: number;
    tickets: { id: string; codigo: string }[];
}

interface ResultadoFinal {
    esGratis: boolean;
    mensaje: string;
    totalAPagar: number;
    ahorroTotal: number;
    participante: {
        dni: string;
        nombres: string;
        apellidos: string;
        whatsapp: string;
        codigoPersonal: string;
    };
    tickets: { id: string; codigo: string }[];
    referidosRegistrados: ReferidoResultadoDTO[];
}

export default function FormularioInscripcion({
    premio,
    metodosPago,
    colorPrimario,
    terminosGenerales,
    escaneoFintaActivo,
    escaneoFintaProbabilidad,
    codigoReferidoInicial = "",
    enfocarDniInicial = false,
}: FormularioInscripcionProps) {
    const inputComprobanteRef = useRef<HTMLInputElement | null>(null);
    const inputDniRef = useRef<HTMLInputElement | null>(null);

    const [paso, setPaso] = useState<1 | 2 | 3>(1);

    // Datos del titular (Paso 1)
    const [dni, setDni] = useState("");
    const [dniConsultado, setDniConsultado] = useState(false);
    const [esUsuarioExistente, setEsUsuarioExistente] = useState(false);
    const [buscandoDni, setBuscandoDni] = useState(false);
    const [codigoPersonalExistente, setCodigoPersonalExistente] = useState<
        string | null
    >(null);
    const [referidosPreviosAprobados, setReferidosPreviosAprobados] = useState(0);

    const [nombres, setNombres] = useState("");
    const [apellidos, setApellidos] = useState("");
    const [whatsapp, setWhatsapp] = useState("");
    const [cantidadTickets, setCantidadTickets] = useState(1);

    // Lista de amigos / referidos agregados en el mismo pago grupal
    const [referidosLote, setReferidosLote] = useState<ReferidoLoteItem[]>([]);

    // Código de referido externo (si alguien invitó al titular)
    const [codigoReferido, setCodigoReferido] = useState(
        codigoReferidoInicial.toUpperCase()
    );
    const [validandoRef, setValidandoRef] = useState(false);
    const [referidorNombre, setReferidorNombre] = useState<string | null>(null);
    const [errorReferido, setErrorReferido] = useState<string | null>(null);

    // Términos y modal confirmación primera vez
    const [aceptaTerminos, setAceptaTerminos] = useState(false);
    const [modalTerminosAbierto, setModalTerminosAbierto] = useState(false);
    const [modalConfirmarDatos, setModalConfirmarDatos] = useState(false);

    // Pago y comprobante (Paso 2)
    const [metodoSeleccionadoId, setMetodoSeleccionadoId] = useState<string>(
        metodosPago[0]?.id || ""
    );
    const [numeroOperacion, setNumeroOperacion] = useState("");
    const [archivoComprobante, setArchivoComprobante] = useState<File | null>(
        null
    );
    const [previewComprobante, setPreviewComprobante] = useState<string | null>(
        null
    );
    const [intentosSubida, setIntentosSubida] = useState(1);
    const [qrAmpliado, setQrAmpliado] = useState<MetodoPagoItem | null>(null);
    const [copiadoTexto, setCopiadoTexto] = useState<string | null>(null);

    // Escaneo visual de seguridad
    const [modalEscaneoAbierto, setModalEscaneoAbierto] = useState(false);
    const [estadoEscaneo, setEstadoEscaneo] = useState<
        "ESCANEANDO" | "REINTENTO" | "OK"
    >("ESCANEANDO");

    // Estados globales
    const [enviando, setEnviando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [resultadoFinal, setResultadoFinal] = useState<ResultadoFinal | null>(
        null
    );

    // Cálculo dinámico en vivo (mismo motor que el servidor)
    const cantidadTitularEfectiva = premio.permitirMultiplesTickets
        ? cantidadTickets
        : 1;

    const limiteMaxTicketsTitular =
        premio.maxTicketsPorPersona > 0
            ? Math.min(100, premio.maxTicketsPorPersona)
            : 100;

    const calculoPrecio = calcularPrecioConReferidos({
        esDePago: premio.esDePago,
        precioBase: premio.precioTicket,
        usaEscalaPrecios: premio.usaEscalaPrecios,
        escalaPrecios: premio.escalaPrecios,
        precioMinimoTicket: premio.precioMinimoTicket,
        descuentoAplicaATitular: premio.descuentoAplicaATitular,
        referidosPreviosAprobados,
        cantidadTicketsTitular: cantidadTitularEfectiva,
        cantidadReferidosEnLote: premio.permiteInscripcionGrupal
            ? referidosLote.length
            : 0,
        usaDescuentoCantidad: premio.usaDescuentoCantidad,
        escalaDescuentoCantidad: premio.escalaDescuentoCantidad || [],
    });

    // Enfocar automáticamente el campo DNI al venir del botón gratuito
    useEffect(() => {
        if (!enfocarDniInicial) return;
        const timer = setTimeout(() => {
            inputDniRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
            inputDniRef.current?.focus();
        }, 250);
        return () => clearTimeout(timer);
    }, [enfocarDniInicial]);

    useEffect(() => {
        if (premio.usaReferidos && codigoReferidoInicial.trim().length >= 3) {
            verificarCodigoReferido(codigoReferidoInicial.trim());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        return () => {
            if (previewComprobante) {
                URL.revokeObjectURL(previewComprobante);
            }
        };
    }, [previewComprobante]);

    const copiarAlPortapapeles = async (texto: string, clave: string) => {
        try {
            await navigator.clipboard.writeText(texto);
            setCopiadoTexto(clave);
            setTimeout(() => setCopiadoTexto(null), 2000);
        } catch {
            // Fallback silencioso
        }
    };

    const consultarDni = async () => {
        const limpio = dni.replace(/\D/g, "");
        setError(null);

        if (limpio.length < 8) {
            setError("Ingresa un número de DNI válido (mínimo 8 dígitos).");
            return;
        }

        setBuscandoDni(true);
        try {
            const res = await fetch(
                `/api/public/participante?dni=${encodeURIComponent(limpio)}&premioId=${encodeURIComponent(premio.id)}`
            );
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "No se pudo verificar el DNI.");
                return;
            }

            setDni(limpio);
            setDniConsultado(true);

            if (data.encontrado && data.participante) {
                if (data.participante.bloqueado) {
                    setError(
                        "Este DNI presenta una restricción. Comunícate por WhatsApp."
                    );
                    setDniConsultado(false);
                    return;
                }
                setEsUsuarioExistente(true);
                setNombres(data.participante.nombres);
                setApellidos(data.participante.apellidos);
                setWhatsapp(data.participante.whatsapp);
                setCodigoPersonalExistente(data.participante.codigoPersonal);
                setReferidosPreviosAprobados(data.referidosAprobadosEnPremio || 0);
            } else {
                setEsUsuarioExistente(false);
                setCodigoPersonalExistente(null);
                setReferidosPreviosAprobados(0);
            }
        } catch {
            setError("Error de conexión al consultar tu DNI.");
        } finally {
            setBuscandoDni(false);
        }
    };

    const cambiarOtroDni = () => {
        setDniConsultado(false);
        setEsUsuarioExistente(false);
        setCodigoPersonalExistente(null);
        setReferidosPreviosAprobados(0);
        setNombres("");
        setApellidos("");
        setWhatsapp("");
        setReferidosLote([]);
        setError(null);
        setTimeout(() => inputDniRef.current?.focus(), 60);
    };

    // --- Gestión de amigos / referidos en el mismo pago ---
    const agregarReferidoAlLote = () => {
        if (referidosLote.length >= 30) {
            setError("Puedes agregar hasta 30 amigos por cada pago.");
            return;
        }
        setError(null);
        setReferidosLote((prev) => [
            ...prev,
            {
                localId: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                dni: "",
                nombres: "",
                apellidos: "",
                whatsapp: "",
                dniBloqueado: false,
                buscando: false,
            },
        ]);
    };

    const actualizarReferidoLote = (
        localId: string,
        cambios: Partial<ReferidoLoteItem>
    ) => {
        setReferidosLote((prev) =>
            prev.map((item) =>
                item.localId === localId ? { ...item, ...cambios } : item
            )
        );
    };

    const quitarReferidoLote = (localId: string) => {
        setReferidosLote((prev) => prev.filter((item) => item.localId !== localId));
    };

    const buscarDniReferido = async (item: ReferidoLoteItem) => {
        const limpio = item.dni.replace(/\D/g, "");
        if (limpio.length < 8) return;

        actualizarReferidoLote(item.localId, { buscando: true });
        try {
            const res = await fetch(
                `/api/public/participante?dni=${encodeURIComponent(limpio)}`
            );
            const data = await res.json();
            if (res.ok && data.encontrado && data.participante) {
                actualizarReferidoLote(item.localId, {
                    dni: limpio,
                    nombres: data.participante.nombres,
                    apellidos: data.participante.apellidos,
                    whatsapp: data.participante.whatsapp,
                    dniBloqueado: true,
                    buscando: false,
                });
            } else {
                actualizarReferidoLote(item.localId, {
                    dni: limpio,
                    dniBloqueado: false,
                    buscando: false,
                });
            }
        } catch {
            actualizarReferidoLote(item.localId, { buscando: false });
        }
    };

    const verificarCodigoReferido = async (valorRaw?: string) => {
        const limpio = (valorRaw ?? codigoReferido)
            .replace(/[^A-Za-z0-9]/g, "")
            .toUpperCase();

        setCodigoReferido(limpio);
        setReferidorNombre(null);
        setErrorReferido(null);

        if (!limpio) return;
        if (limpio.length < 3) {
            setErrorReferido("Código incompleto.");
            return;
        }

        setValidandoRef(true);
        try {
            const res = await fetch(
                `/api/public/referido?codigo=${encodeURIComponent(limpio)}`
            );
            const data = await res.json();

            if (!res.ok || !data.valido) {
                setErrorReferido("Código de referido no encontrado.");
                return;
            }

            if (dni && data.referidor?.dni === dni.replace(/\D/g, "")) {
                setErrorReferido("No puedes usar tu propio código con tu mismo DNI.");
                return;
            }

            setReferidorNombre(data.referidor.nombreCompleto);
        } catch {
            setErrorReferido("No se pudo verificar el código.");
        } finally {
            setValidandoRef(false);
        }
    };

    const validarPaso1 = (): boolean => {
        setError(null);
        const dniLimpio = dni.replace(/\D/g, "");
        const wspLimpio = whatsapp.replace(/\D/g, "");

        if (!dniConsultado) {
            setError("Primero presiona 'Verificar DNI' para continuar.");
            return false;
        }
        if (dniLimpio.length < 8) {
            setError("El DNI del titular debe tener al menos 8 dígitos.");
            return false;
        }
        if (nombres.trim().length < 2 || apellidos.trim().length < 2) {
            setError("Completa tus nombres y apellidos correctamente.");
            return false;
        }
        if (wspLimpio.length < 9) {
            setError("Ingresa un WhatsApp válido (9 dígitos o más).");
            return false;
        }

        // Validar todos los referidos agregados al grupo (4 campos obligatorios)
        if (premio.permiteInscripcionGrupal && referidosLote.length > 0) {
            const dnisUsados = new Set<string>([dniLimpio]);

            for (let i = 0; i < referidosLote.length; i++) {
                const ref = referidosLote[i];
                const dniRef = ref.dni.replace(/\D/g, "");
                const wspRef = ref.whatsapp.replace(/\D/g, "");

                if (dniRef.length < 8 || dniRef.length > 12) {
                    setError(
                        `Referido #${i + 1}: ingresa un DNI válido (8 a 12 dígitos).`
                    );
                    return false;
                }
                if (dnisUsados.has(dniRef)) {
                    setError(
                        `El DNI ${dniRef} está duplicado (coincide con el titular u otro referido).`
                    );
                    return false;
                }
                dnisUsados.add(dniRef);

                if (ref.nombres.trim().length < 2 || ref.apellidos.trim().length < 2) {
                    setError(
                        `Referido #${i + 1}: completa nombres y apellidos obligatoriamente.`
                    );
                    return false;
                }
                if (wspRef.length < 9) {
                    setError(
                        `Referido #${i + 1}: ingresa un WhatsApp válido (es obligatorio para enviarle su ticket).`
                    );
                    return false;
                }
            }
        }

        if (premio.usaReferidos && codigoReferido.trim() && errorReferido) {
            setError(errorReferido);
            return false;
        }

        if (!aceptaTerminos) {
            setError("Debes aceptar los términos y condiciones para participar.");
            return false;
        }

        return true;
    };

    const handleContinuarPaso1 = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!validarPaso1()) return;

        // Primera vez del titular o si lleva amigos nuevos en el grupo -> confirmar datos
        if (!esUsuarioExistente || referidosLote.length > 0) {
            setModalConfirmarDatos(true);
            return;
        }

        await avanzarTrasConfirmarDatos();
    };

    const avanzarTrasConfirmarDatos = async () => {
        setModalConfirmarDatos(false);

        if (!premio.esDePago) {
            await enviarInscripcionFinal(null);
        } else {
            setPaso(2);
        }
    };

    const handleSeleccionComprobante = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setError(null);
        if (previewComprobante) {
            URL.revokeObjectURL(previewComprobante);
        }
        setArchivoComprobante(file);
        setPreviewComprobante(URL.createObjectURL(file));
    };

    const handleEnviarPagoConEscaneo = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        if (!archivoComprobante) {
            setError("Adjunta la captura de tu comprobante de pago.");
            return;
        }

        setEstadoEscaneo("ESCANEANDO");
        setModalEscaneoAbierto(true);

        await new Promise((resolve) => setTimeout(resolve, 2400));

        const debePedirSegundoEnvio =
            escaneoFintaActivo &&
            intentosSubida === 1 &&
            Math.random() * 100 < escaneoFintaProbabilidad;

        if (debePedirSegundoEnvio) {
            setEstadoEscaneo("REINTENTO");
            setIntentosSubida(2);
            return;
        }

        try {
            const formData = new FormData();
            formData.append("file", archivoComprobante);

            const resUpload = await fetch("/api/public/comprobante", {
                method: "POST",
                body: formData,
            });

            const dataUpload = await resUpload.json();

            if (!resUpload.ok) {
                setModalEscaneoAbierto(false);
                setError(dataUpload.error || "No se pudo subir tu comprobante.");
                return;
            }

            setEstadoEscaneo("OK");
            await new Promise((resolve) => setTimeout(resolve, 700));

            await enviarInscripcionFinal({
                url: dataUpload.url,
                path: dataUpload.path,
                pesoKb: dataUpload.pesoKb,
            });

            setModalEscaneoAbierto(false);
        } catch {
            setModalEscaneoAbierto(false);
            setError("Error de conexión al procesar tu comprobante.");
        }
    };

    const handleReintentarComprobante = () => {
        setModalEscaneoAbierto(false);
        setArchivoComprobante(null);
        if (previewComprobante) {
            URL.revokeObjectURL(previewComprobante);
            setPreviewComprobante(null);
        }
        if (inputComprobanteRef.current) {
            inputComprobanteRef.current.value = "";
        }
    };

    const enviarInscripcionFinal = async (
        comprobante: { url: string; path: string; pesoKb: number } | null
    ) => {
        setEnviando(true);
        setError(null);

        try {
            const metodoActual = metodosPago.find(
                (m) => m.id === metodoSeleccionadoId
            );

            const res = await fetch("/api/public/inscribir", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    premioId: premio.id,
                    dni: dni.replace(/\D/g, ""),
                    nombres: nombres.trim(),
                    apellidos: apellidos.trim(),
                    whatsapp: whatsapp.replace(/\D/g, ""),
                    cantidadTickets: cantidadTitularEfectiva,
                    codigoReferido: premio.usaReferidos ? codigoReferido.trim() : "",
                    referidosLote: premio.permiteInscripcionGrupal
                        ? referidosLote.map((r) => ({
                            dni: r.dni.replace(/\D/g, ""),
                            nombres: r.nombres.trim(),
                            apellidos: r.apellidos.trim(),
                            whatsapp: r.whatsapp.replace(/\D/g, ""),
                        }))
                        : [],
                    metodoPagoUsado: metodoActual?.nombre || null,
                    numeroOperacion: numeroOperacion.trim() || null,
                    comprobanteUrl: comprobante?.url || null,
                    comprobantePath: comprobante?.path || null,
                    comprobantePesoKb: comprobante?.pesoKb || null,
                    intentosSubida,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "No se pudo completar tu inscripción.");
                setEnviando(false);
                return;
            }

            setResultadoFinal({
                esGratis: data.esGratis,
                mensaje: data.mensaje,
                totalAPagar: data.totalAPagar ?? 0,
                ahorroTotal: data.ahorroTotal ?? 0,
                participante: data.participante,
                tickets: data.tickets || [],
                referidosRegistrados: data.referidosRegistrados || [],
            });
            setPaso(3);
        } catch {
            setError("Error de red al registrar tu inscripción.");
        } finally {
            setEnviando(false);
        }
    };

    const metodoSeleccionado =
        metodosPago.find((m) => m.id === metodoSeleccionadoId) ||
        metodosPago[0] ||
        null;

    const totalMetaVisual = premio.incluyePropioEnMeta
        ? premio.metaReferidos + 1
        : premio.metaReferidos;

    const enlaceReferido =
        resultadoFinal && typeof window !== "undefined"
            ? `${window.location.origin}/premios/${premio.slug}?ref=${resultadoFinal.participante.codigoPersonal}`
            : "";

    const textoTerminosCombinado = [
        premio.terminosEspecificos
            ? `--- TÉRMINOS DE ESTE PREMIO ---\n${premio.terminosEspecificos}`
            : "",
        terminosGenerales
            ? `--- TÉRMINOS GENERALES ---\n${terminosGenerales}`
            : "",
    ]
        .filter(Boolean)
        .join("\n\n");

    const tramosDescuentoCantidad =
        premio.esDePago && premio.usaDescuentoCantidad
            ? (premio.escalaDescuentoCantidad || []).filter(
                (t) => t.minTickets <= limiteMaxTicketsTitular
            )
            : [];

    const mostrarResumenEconomico =
        premio.esDePago &&
        (premio.usaEscalaPrecios ||
            premio.usaDescuentoCantidad ||
            referidosLote.length > 0 ||
            cantidadTitularEfectiva > 1);

    return (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-2xl">
            {/* Banner de acceso rápido en premios gratuitos */}
            {paso === 1 && !premio.esDePago && (
                <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-100">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                        <strong className="block text-emerald-300">
                            Participación 100% Gratuita
                        </strong>
                        Ingresa tu número de DNI abajo y presiona{" "}
                        <strong>Verificar DNI</strong> para obtener tu ticket al instante.
                    </div>
                </div>
            )}

            {/* Indicador de pasos */}
            {paso !== 3 && (
                <div className="mb-6 flex items-center gap-2 text-xs font-bold">
                    <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-slate-950"
                        style={{ backgroundColor: colorPrimario }}
                    >
                        1. Datos y Tickets
                    </span>
                    {premio.esDePago && (
                        <>
                            <span className="h-px flex-1 bg-slate-800" />
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${paso === 2
                                        ? "text-slate-950"
                                        : "border border-slate-800 bg-slate-950 text-slate-400"
                                    }`}
                                style={
                                    paso === 2 ? { backgroundColor: colorPrimario } : undefined
                                }
                            >
                                2. Yape / QR y Captura
                            </span>
                        </>
                    )}
                </div>
            )}

            {error && (
                <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <span>{error}</span>
                </div>
            )}

            {/* =========================================
          PASO 1: TITULAR + REFERIDOS + PRECIO EN VIVO
      ========================================= */}
            {paso === 1 && (
                <form onSubmit={handleContinuarPaso1} className="space-y-5">
                    {/* DNI con verificación local */}
                    <div className="space-y-2">
                        <label
                            htmlFor="dni-input"
                            className="block text-xs font-bold uppercase tracking-wider text-slate-300"
                        >
                            Número de DNI (Titular) *
                        </label>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <input
                                    id="dni-input"
                                    ref={inputDniRef}
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={12}
                                    readOnly={dniConsultado && esUsuarioExistente}
                                    value={dni}
                                    onChange={(e) => {
                                        const soloDigitos = e.target.value.replace(/\D/g, "");
                                        setDni(soloDigitos);
                                        if (dniConsultado && !esUsuarioExistente) {
                                            setDniConsultado(false);
                                        }
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && !dniConsultado && dni.length >= 8) {
                                            e.preventDefault();
                                            consultarDni();
                                        }
                                    }}
                                    placeholder="Ingresa tu DNI (8 dígitos)"
                                    className={`w-full rounded-xl border px-4 py-3 text-sm font-semibold outline-none transition ${dniConsultado && esUsuarioExistente
                                            ? "cursor-not-allowed border-emerald-500/40 bg-slate-950/60 text-emerald-300"
                                            : "border-slate-700 bg-slate-950 text-white focus:border-amber-400"
                                        }`}
                                />
                                {dniConsultado && esUsuarioExistente && (
                                    <Lock className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400" />
                                )}
                            </div>

                            {dniConsultado && esUsuarioExistente ? (
                                <button
                                    type="button"
                                    onClick={cambiarOtroDni}
                                    className="shrink-0 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                                >
                                    Otro DNI
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={buscandoDni || dni.length < 8}
                                    onClick={consultarDni}
                                    style={{ backgroundColor: colorPrimario }}
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:brightness-110 disabled:opacity-50"
                                >
                                    {buscandoDni ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Search className="h-4 w-4" />
                                    )}
                                    Verificar DNI
                                </button>
                            )}
                        </div>

                        {dniConsultado && esUsuarioExistente && (
                            <p className="flex items-center gap-1.5 text-xs text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                DNI encontrado (código personal:{" "}
                                <strong className="font-mono">{codigoPersonalExistente}</strong>
                                ). Tu DNI está bloqueado; puedes actualizar tus nombres o
                                WhatsApp.
                            </p>
                        )}

                        {dniConsultado && !esUsuarioExistente && (
                            <p className="text-xs text-amber-300">
                                Primera vez participando con este DNI. Completa tus datos con
                                cuidado; te pediremos confirmarlos antes de continuar.
                            </p>
                        )}

                        {/* Banner de tarifa desbloqueada por referidos previos */}
                        {dniConsultado &&
                            premio.esDePago &&
                            premio.usaEscalaPrecios &&
                            referidosPreviosAprobados > 0 && (
                                <div className="flex items-start gap-2.5 rounded-2xl border border-sky-500/40 bg-sky-500/15 p-3 text-xs text-sky-100">
                                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                                    <span>
                                        <strong>
                                            ¡Beneficio activo por {referidosPreviosAprobados}{" "}
                                            referido(s) aprobado(s)!
                                        </strong>{" "}
                                        Tu tarifa actual es{" "}
                                        <strong className="text-emerald-300">
                                            S/ {calculoPrecio.precioUnitarioTitular.toFixed(2)}
                                        </strong>{" "}
                                        por ticket
                                        {premio.precioMinimoTicket > 0
                                            ? ` (tope mínimo S/ ${premio.precioMinimoTicket.toFixed(2)}).`
                                            : "."}
                                    </span>
                                </div>
                            )}
                    </div>

                    {/* Resto del formulario tras verificar DNI */}
                    {dniConsultado && (
                        <div className="space-y-4 border-t border-slate-800 pt-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Nombres *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={nombres}
                                        onChange={(e) => setNombres(e.target.value)}
                                        placeholder="Ej: Juan Carlos"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Apellidos *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={apellidos}
                                        onChange={(e) => setApellidos(e.target.value)}
                                        placeholder="Ej: Pérez Quispe"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Número de WhatsApp (aquí te enviaremos tu ticket) *
                                </label>
                                <input
                                    type="tel"
                                    inputMode="numeric"
                                    required
                                    value={whatsapp}
                                    onChange={(e) =>
                                        setWhatsapp(e.target.value.replace(/[^\d+\s]/g, ""))
                                    }
                                    placeholder="Ej: 987654321"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-3 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            {/* Selector de tickets propios + Descuento por cantidad (sin referidos) */}
                            {premio.permitirMultiplesTickets && (
                                <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-bold text-white">
                                                Tus tickets personales (Titular)
                                            </p>
                                            <p className="text-[11px] text-slate-400">
                                                {premio.esDePago ? (
                                                    <>
                                                        {calculoPrecio.tipoDescuentoTitular === "CANTIDAD" ? (
                                                            <span className="font-bold text-emerald-300">
                                                                Descuento por cantidad: -S/{" "}
                                                                {calculoPrecio.descuentoCantidadSoles.toFixed(2)}
                                                            </span>
                                                        ) : calculoPrecio.precioUnitarioTitular <
                                                            premio.precioTicket ? (
                                                            <>
                                                                <span className="mr-1.5 text-slate-500 line-through">
                                                                    S/ {premio.precioTicket.toFixed(2)}
                                                                </span>
                                                                <strong className="text-emerald-300">
                                                                    S/{" "}
                                                                    {calculoPrecio.precioUnitarioTitular.toFixed(
                                                                        2
                                                                    )}{" "}
                                                                    c/u
                                                                </strong>
                                                            </>
                                                        ) : (
                                                            `S/ ${premio.precioTicket.toFixed(2)} por ticket`
                                                        )}
                                                    </>
                                                ) : (
                                                    "Participación gratuita"
                                                )}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setCantidadTickets((c) => Math.max(1, c - 1))
                                                }
                                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-lg font-bold text-white hover:bg-slate-800"
                                            >
                                                -
                                            </button>
                                            <span className="w-10 text-center font-mono text-lg font-extrabold text-white">
                                                {cantidadTickets}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setCantidadTickets((c) =>
                                                        Math.min(limiteMaxTicketsTitular, c + 1)
                                                    )
                                                }
                                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-lg font-bold text-white hover:bg-slate-800"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>

                                    {/* Botones rápidos de paquetes con descuento por cantidad */}
                                    {tramosDescuentoCantidad.length > 0 && (
                                        <div className="space-y-2 border-t border-slate-800/80 pt-3">
                                            <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                                                <Tag className="h-3.5 w-3.5 shrink-0" />
                                                Ahorra llevando más tickets (sin referidos):
                                            </p>

                                            <div className="flex flex-wrap gap-1.5">
                                                {tramosDescuentoCantidad.map((tramo) => {
                                                    const activo =
                                                        calculoPrecio.tramoCantidadAplicado?.minTickets ===
                                                        tramo.minTickets;
                                                    return (
                                                        <button
                                                            key={tramo.minTickets}
                                                            type="button"
                                                            onClick={() =>
                                                                setCantidadTickets(tramo.minTickets)
                                                            }
                                                            className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold transition ${activo
                                                                    ? "border-emerald-400 bg-emerald-500 text-slate-950 shadow"
                                                                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                                                                }`}
                                                        >
                                                            {tramo.minTickets} tk • -S/ {tramo.descuentoSoles}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            {calculoPrecio.siguienteTramoCantidad && (
                                                <p className="text-[11px] text-amber-300">
                                                    ¡Agrega{" "}
                                                    <strong>
                                                        {calculoPrecio.faltanTicketsSiguienteTramo} ticket
                                                        {calculoPrecio.faltanTicketsSiguienteTramo === 1
                                                            ? ""
                                                            : "s"}{" "}
                                                        más
                                                    </strong>{" "}
                                                    y baja{" "}
                                                    <strong className="text-emerald-300">
                                                        S/{" "}
                                                        {calculoPrecio.siguienteTramoCantidad.descuentoSoles.toFixed(
                                                            2
                                                        )}
                                                    </strong>{" "}
                                                    a tu total!
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* =============================================
                  BLOQUE GRUPAL: AGREGAR AMIGOS / REFERIDOS
              ============================================= */}
                            {premio.permiteInscripcionGrupal && (
                                <div className="space-y-3 rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <p className="flex items-center gap-1.5 text-xs font-extrabold text-sky-300">
                                                <Users className="h-4 w-4 shrink-0" />
                                                Inscribe a tus amigos en este mismo pago (
                                                {referidosLote.length})
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">
                                                Paga todo junto en un solo comprobante. Cada amigo
                                                recibirá su propio ticket en su WhatsApp y sumará a tus
                                                referidos.
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={agregarReferidoAlLote}
                                            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-sky-400"
                                        >
                                            <UserPlus className="h-3.5 w-3.5" />
                                            Agregar amigo
                                        </button>
                                    </div>

                                    {/* Aviso motivador del siguiente tramo de descuento por referidos */}
                                    {premio.esDePago &&
                                        premio.usaEscalaPrecios &&
                                        calculoPrecio.siguienteTramo && (
                                            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                                                <TrendingDown className="h-4 w-4 shrink-0 text-amber-300" />
                                                <span>
                                                    ¡Agrega{" "}
                                                    <strong>
                                                        {calculoPrecio.faltanParaSiguienteTramo} amigo
                                                        {calculoPrecio.faltanParaSiguienteTramo === 1
                                                            ? ""
                                                            : "s"}{" "}
                                                        más
                                                    </strong>{" "}
                                                    para bajar el precio a{" "}
                                                    <strong className="text-emerald-300">
                                                        S/ {calculoPrecio.siguienteTramo.precio.toFixed(2)}
                                                    </strong>{" "}
                                                    por ticket!
                                                </span>
                                            </div>
                                        )}

                                    {/* Lista de formularios de amigos */}
                                    {referidosLote.length > 0 && (
                                        <div className="space-y-3 pt-1">
                                            {referidosLote.map((ref, idx) => (
                                                <div
                                                    key={ref.localId}
                                                    className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/90 p-3.5"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-extrabold text-sky-300">
                                                            Amigo / Referido #{idx + 1}
                                                            {premio.esDePago && (
                                                                <span className="ml-2 font-mono text-emerald-300">
                                                                    (S/{" "}
                                                                    {calculoPrecio.precioUnitarioReferido.toFixed(
                                                                        2
                                                                    )}
                                                                    )
                                                                </span>
                                                            )}
                                                        </span>

                                                        <button
                                                            type="button"
                                                            onClick={() => quitarReferidoLote(ref.localId)}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                            Quitar
                                                        </button>
                                                    </div>

                                                    <div className="grid gap-2.5 sm:grid-cols-2">
                                                        <div className="flex gap-1.5">
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                maxLength={12}
                                                                required
                                                                readOnly={ref.dniBloqueado}
                                                                value={ref.dni}
                                                                onChange={(e) =>
                                                                    actualizarReferidoLote(ref.localId, {
                                                                        dni: e.target.value.replace(/\D/g, ""),
                                                                    })
                                                                }
                                                                onBlur={() => {
                                                                    if (ref.dni.length >= 8 && !ref.dniBloqueado) {
                                                                        buscarDniReferido(ref);
                                                                    }
                                                                }}
                                                                placeholder="DNI (obligatorio) *"
                                                                className={`w-full rounded-xl border px-3 py-2 text-xs font-semibold outline-none ${ref.dniBloqueado
                                                                        ? "cursor-not-allowed border-emerald-500/40 bg-slate-900 text-emerald-300"
                                                                        : "border-slate-700 bg-slate-900 text-white focus:border-sky-400"
                                                                    }`}
                                                            />
                                                            {ref.dniBloqueado ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        actualizarReferidoLote(ref.localId, {
                                                                            dni: "",
                                                                            nombres: "",
                                                                            apellidos: "",
                                                                            whatsapp: "",
                                                                            dniBloqueado: false,
                                                                        })
                                                                    }
                                                                    className="shrink-0 rounded-xl border border-slate-700 bg-slate-800 px-2.5 text-[10px] font-bold text-slate-300"
                                                                >
                                                                    Cambiar
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    disabled={ref.buscando || ref.dni.length < 8}
                                                                    onClick={() => buscarDniReferido(ref)}
                                                                    className="shrink-0 rounded-xl border border-slate-700 bg-slate-800 px-2.5 text-[10px] font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                                                                    title="Buscar si ya está registrado"
                                                                >
                                                                    {ref.buscando ? "..." : "Buscar"}
                                                                </button>
                                                            )}
                                                        </div>

                                                        <input
                                                            type="tel"
                                                            inputMode="numeric"
                                                            required
                                                            value={ref.whatsapp}
                                                            onChange={(e) =>
                                                                actualizarReferidoLote(ref.localId, {
                                                                    whatsapp: e.target.value.replace(
                                                                        /[^\d+\s]/g,
                                                                        ""
                                                                    ),
                                                                })
                                                            }
                                                            placeholder="WhatsApp (obligatorio) *"
                                                            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                                                        />

                                                        <input
                                                            type="text"
                                                            required
                                                            value={ref.nombres}
                                                            onChange={(e) =>
                                                                actualizarReferidoLote(ref.localId, {
                                                                    nombres: e.target.value,
                                                                })
                                                            }
                                                            placeholder="Nombres (obligatorio) *"
                                                            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                                                        />

                                                        <input
                                                            type="text"
                                                            required
                                                            value={ref.apellidos}
                                                            onChange={(e) =>
                                                                actualizarReferidoLote(ref.localId, {
                                                                    apellidos: e.target.value,
                                                                })
                                                            }
                                                            placeholder="Apellidos (obligatorio) *"
                                                            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Resumen económico en vivo (cuando el premio es de pago) */}
                            {mostrarResumenEconomico && (
                                <div className="space-y-2 rounded-2xl border border-slate-800 bg-slate-950 p-4 text-xs">
                                    <div className="flex items-center justify-between text-slate-300">
                                        <span>
                                            Titular ({cantidadTitularEfectiva} ticket
                                            {cantidadTitularEfectiva > 1 ? "s" : ""} × S/{" "}
                                            {premio.precioTicket.toFixed(2)})
                                        </span>
                                        <strong className="font-mono text-white">
                                            S/ {(premio.precioTicket * cantidadTitularEfectiva).toFixed(2)}
                                        </strong>
                                    </div>

                                    {calculoPrecio.tipoDescuentoTitular === "CANTIDAD" &&
                                        calculoPrecio.descuentoCantidadSoles > 0 && (
                                            <div className="flex items-center justify-between text-emerald-300">
                                                <span className="inline-flex items-center gap-1 font-semibold">
                                                    <Tag className="h-3.5 w-3.5" />
                                                    Descuento por cantidad (
                                                    {calculoPrecio.tramoCantidadAplicado?.minTickets}+ tk)
                                                </span>
                                                <strong className="font-mono">
                                                    -S/ {calculoPrecio.descuentoCantidadSoles.toFixed(2)}
                                                </strong>
                                            </div>
                                        )}

                                    {calculoPrecio.tipoDescuentoTitular === "REFERIDOS" &&
                                        calculoPrecio.subtotalTitular <
                                        premio.precioTicket * cantidadTitularEfectiva && (
                                            <div className="flex items-center justify-between text-sky-300">
                                                <span className="font-semibold">
                                                    Tarifa por referidos (titular)
                                                </span>
                                                <strong className="font-mono">
                                                    S/ {calculoPrecio.subtotalTitular.toFixed(2)}
                                                </strong>
                                            </div>
                                        )}

                                    {referidosLote.length > 0 && (
                                        <div className="flex items-center justify-between text-slate-300">
                                            <span>
                                                Referidos ({referidosLote.length} amigo
                                                {referidosLote.length > 1 ? "s" : ""} × S/{" "}
                                                {calculoPrecio.precioUnitarioReferido.toFixed(2)})
                                            </span>
                                            <strong className="font-mono text-white">
                                                S/ {calculoPrecio.subtotalReferidos.toFixed(2)}
                                            </strong>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between border-t border-slate-800 pt-2.5">
                                        <div>
                                            <span className="text-sm font-extrabold text-white">
                                                Total a pagar ({calculoPrecio.totalTicketsLote} tk)
                                            </span>
                                            {calculoPrecio.ahorroTotal > 0 && (
                                                <p className="text-[11px] font-bold text-emerald-400">
                                                    ¡Ahorras S/ {calculoPrecio.ahorroTotal.toFixed(2)}!
                                                </p>
                                            )}
                                        </div>

                                        <div className="text-right">
                                            {calculoPrecio.ahorroTotal > 0 && (
                                                <span className="mr-2 font-mono text-xs text-slate-500 line-through">
                                                    S/ {calculoPrecio.totalSinDescuento.toFixed(2)}
                                                </span>
                                            )}
                                            <span
                                                className="font-mono text-xl font-black"
                                                style={{ color: colorPrimario }}
                                            >
                                                S/ {calculoPrecio.totalAPagar.toFixed(2)}
                                            </span>
                                        </div>
                                    </div>

                                    {calculoPrecio.topeMinimoAplicado && (
                                        <p className="text-[10px] text-slate-400">
                                            • Aplicado tope mínimo configurado de S/{" "}
                                            {premio.precioMinimoTicket.toFixed(2)} por ticket.
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Campo de Código de Referido externo */}
                            {premio.usaReferidos && (
                                <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                                        <Users className="h-4 w-4 shrink-0" />
                                        <span>
                                            ¿Te invitó alguien? Ingresa su código de inscripción
                                            (opcional)
                                        </span>
                                    </div>

                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            maxLength={20}
                                            value={codigoReferido}
                                            onChange={(e) => {
                                                setCodigoReferido(
                                                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                                                );
                                                setReferidorNombre(null);
                                                setErrorReferido(null);
                                            }}
                                            onBlur={() => {
                                                if (codigoReferido.trim()) {
                                                    verificarCodigoReferido();
                                                }
                                            }}
                                            placeholder="Ej: ES198"
                                            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm uppercase text-white outline-none focus:border-emerald-400"
                                        />
                                        <button
                                            type="button"
                                            disabled={validandoRef || !codigoReferido.trim()}
                                            onClick={() => verificarCodigoReferido()}
                                            className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                                        >
                                            {validandoRef ? "..." : "Validar"}
                                        </button>
                                    </div>

                                    {referidorNombre && (
                                        <p className="flex items-center gap-1.5 text-xs text-emerald-300">
                                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                            Código válido de <strong>{referidorNombre}</strong> (+1 a
                                            su lista de referidos).
                                        </p>
                                    )}

                                    {errorReferido && (
                                        <p className="text-xs text-red-400">{errorReferido}</p>
                                    )}
                                </div>
                            )}

                            {/* Términos */}
                            <div className="flex items-start gap-2.5 pt-1">
                                <input
                                    id="aceptaTerminos"
                                    type="checkbox"
                                    checked={aceptaTerminos}
                                    onChange={(e) => setAceptaTerminos(e.target.checked)}
                                    className="mt-1 h-4 w-4 accent-amber-400"
                                />
                                <label
                                    htmlFor="aceptaTerminos"
                                    className="text-xs leading-relaxed text-slate-300"
                                >
                                    Acepto los{" "}
                                    <button
                                        type="button"
                                        onClick={() => setModalTerminosAbierto(true)}
                                        className="inline-flex items-center gap-1 font-bold underline"
                                        style={{ color: colorPrimario }}
                                    >
                                        <FileText className="h-3 w-3" />
                                        términos y condiciones
                                    </button>{" "}
                                    de este sorteo y confirmo que los datos registrados son
                                    verídicos.
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={enviando}
                                style={{ backgroundColor: colorPrimario }}
                                className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl transition hover:brightness-110 disabled:opacity-60"
                            >
                                {enviando ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Generando participación...
                                    </>
                                ) : premio.esDePago ? (
                                    <>
                                        Continuar al Pago (S/ {calculoPrecio.totalAPagar.toFixed(2)}
                                        )
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                ) : (
                                    <>
                                        Obtener{" "}
                                        {calculoPrecio.totalTicketsLote > 1
                                            ? `los ${calculoPrecio.totalTicketsLote} Tickets Gratis`
                                            : "mi Ticket Gratis Ahora"}
                                        <Ticket className="h-4 w-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </form>
            )}

            {/* =========================================
          PASO 2: QR, YAPE/CUENTAS COPIABLES Y CAPTURA
      ========================================= */}
            {paso === 2 && (
                <form onSubmit={handleEnviarPagoConEscaneo} className="space-y-5">
                    {/* Resumen total y desglose del lote */}
                    <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-xs text-amber-200/80">
                                    Total exacto a yapear / transferir (
                                    {calculoPrecio.totalTicketsLote} ticket
                                    {calculoPrecio.totalTicketsLote > 1 ? "s" : ""})
                                </p>
                                <div className="flex flex-wrap items-baseline gap-2">
                                    <p className="text-2xl font-black text-amber-300">
                                        S/ {calculoPrecio.totalAPagar.toFixed(2)}
                                    </p>
                                    {calculoPrecio.ahorroTotal > 0 && (
                                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                                            Ahorras S/ {calculoPrecio.ahorroTotal.toFixed(2)}
                                        </span>
                                    )}
                                </div>
                                {calculoPrecio.tipoDescuentoTitular === "CANTIDAD" &&
                                    calculoPrecio.descuentoCantidadSoles > 0 && (
                                        <p className="mt-1 text-[11px] font-semibold text-emerald-300">
                                            Incluye descuento por cantidad (-S/{" "}
                                            {calculoPrecio.descuentoCantidadSoles.toFixed(2)} por{" "}
                                            {cantidadTitularEfectiva} tickets).
                                        </p>
                                    )}
                            </div>

                            <button
                                type="button"
                                onClick={() => setPaso(1)}
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                Editar datos
                            </button>
                        </div>

                        {referidosLote.length > 0 && (
                            <div className="border-t border-amber-500/20 pt-2.5 text-[11px] text-amber-100/90">
                                <p className="font-bold text-amber-300">
                                    Participantes incluidos en este comprobante:
                                </p>
                                <ul className="mt-1 space-y-0.5">
                                    <li>
                                        • <strong>Titular:</strong> {nombres} {apellidos} (DNI {dni}
                                        ) — {cantidadTitularEfectiva} tk (S/{" "}
                                        {calculoPrecio.subtotalTitular.toFixed(2)})
                                    </li>
                                    {referidosLote.map((r, i) => (
                                        <li key={r.localId}>
                                            • <strong>Referido #{i + 1}:</strong> {r.nombres}{" "}
                                            {r.apellidos} (DNI {r.dni}) — 1 tk (S/{" "}
                                            {calculoPrecio.precioUnitarioReferido.toFixed(2)})
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Cuentas oficiales: QR visible + números de Yape/cuentas para copiar */}
                    {metodosPago.length > 0 ? (
                        <div className="space-y-3">
                            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                                <CreditCard
                                    className="h-4 w-4"
                                    style={{ color: colorPrimario }}
                                />
                                Realiza el pago usando cualquiera de nuestras cuentas oficiales
                            </p>

                            <div className="space-y-3">
                                {metodosPago.map((mp) => {
                                    const seleccionado = metodoSeleccionado?.id === mp.id;
                                    return (
                                        <div
                                            key={mp.id}
                                            onClick={() => setMetodoSeleccionadoId(mp.id)}
                                            className={`cursor-pointer rounded-2xl border p-4 transition ${seleccionado
                                                    ? "border-amber-400/70 bg-slate-950 shadow-lg"
                                                    : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                                                }`}
                                        >
                                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={`h-3.5 w-3.5 rounded-full border-2 ${seleccionado
                                                                    ? "border-amber-400 bg-amber-400"
                                                                    : "border-slate-600"
                                                                }`}
                                                        />
                                                        <p className="text-sm font-extrabold text-white">
                                                            {mp.nombre}
                                                        </p>
                                                    </div>

                                                    {mp.titular && (
                                                        <p className="text-xs text-slate-400">
                                                            Titular:{" "}
                                                            <strong className="text-slate-200">
                                                                {mp.titular}
                                                            </strong>
                                                        </p>
                                                    )}

                                                    {mp.numero && (
                                                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                                            <span className="rounded-lg bg-slate-900 px-3 py-1.5 font-mono text-sm font-black text-amber-300">
                                                                {mp.numero}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    copiarAlPortapapeles(mp.numero, mp.id);
                                                                }}
                                                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
                                                            >
                                                                {copiadoTexto === mp.id ? (
                                                                    <>
                                                                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                                                                        Copiado
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Copy className="h-3.5 w-3.5" />
                                                                        Copiar número
                                                                    </>
                                                                )}
                                                            </button>
                                                        </div>
                                                    )}

                                                    {mp.instrucciones && (
                                                        <p className="text-[11px] text-slate-400">
                                                            {mp.instrucciones}
                                                        </p>
                                                    )}
                                                </div>

                                                {mp.qrUrl && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setQrAmpliado(mp);
                                                        }}
                                                        className="flex shrink-0 flex-col items-center gap-1 self-center rounded-2xl border border-slate-700 bg-white p-2 transition hover:scale-105"
                                                    >
                                                        <img
                                                            src={mp.qrUrl}
                                                            alt={`QR ${mp.nombre}`}
                                                            className="h-28 w-28 object-contain"
                                                        />
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-slate-900">
                                                            <QrCode className="h-3 w-3" />
                                                            Ampliar QR
                                                        </span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                            Realiza tu transferencia a las cuentas oficiales de la empresa y
                            sube debajo la captura de tu comprobante.
                        </div>
                    )}

                    {/* Número de operación opcional */}
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300">
                            N° de operación (opcional, acelera la validación)
                        </label>
                        <input
                            type="text"
                            maxLength={60}
                            value={numeroOperacion}
                            onChange={(e) => setNumeroOperacion(e.target.value)}
                            placeholder="Ej: 04581293"
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                        />
                    </div>

                    {/* Subida de captura de comprobante */}
                    <div className="space-y-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                            Captura del comprobante de pago por S/{" "}
                            {calculoPrecio.totalAPagar.toFixed(2)} *
                        </label>

                        <input
                            ref={inputComprobanteRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleSeleccionComprobante}
                            className="hidden"
                        />

                        <div
                            onClick={() => inputComprobanteRef.current?.click()}
                            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/70 p-6 text-center transition hover:border-amber-400/70"
                        >
                            {previewComprobante ? (
                                <div className="space-y-3">
                                    <img
                                        src={previewComprobante}
                                        alt="Vista previa comprobante"
                                        className="mx-auto max-h-52 rounded-xl object-contain"
                                    />
                                    <p className="text-xs font-semibold text-amber-300">
                                        Clic para cambiar la captura
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <Upload className="mb-2 h-8 w-8 text-slate-500" />
                                    <p className="text-sm font-bold text-white">
                                        Toca aquí para subir tu captura
                                    </p>
                                    <p className="mt-1 text-xs text-slate-400">
                                        PNG, JPG o WEBP (se comprime automáticamente a KB
                                        conservando nitidez)
                                    </p>
                                </>
                            )}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={enviando || !archivoComprobante}
                        style={{ backgroundColor: colorPrimario }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl transition hover:brightness-110 disabled:opacity-50"
                    >
                        {enviando ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Enviando comprobante...
                            </>
                        ) : (
                            <>
                                Enviar Comprobante (S/ {calculoPrecio.totalAPagar.toFixed(2)}) y
                                Participar
                                <ArrowRight className="h-4 w-4" />
                            </>
                        )}
                    </button>
                </form>
            )}

            {/* =========================================
          PASO 3: CONFIRMACIÓN FINAL INDIVIDUAL / GRUPAL
      ========================================= */}
            {paso === 3 && resultadoFinal && (
                <div className="space-y-6 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/15 text-emerald-400">
                        <CheckCircle2 className="h-9 w-9" />
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-2xl font-black text-white">
                            {resultadoFinal.esGratis
                                ? "¡Ya están participando!"
                                : "¡Comprobante Recibido!"}
                        </h3>
                        <p className="text-sm text-slate-300">{resultadoFinal.mensaje}</p>
                    </div>

                    {/* Tickets inmediatos si el premio es gratis */}
                    {resultadoFinal.esGratis && resultadoFinal.tickets.length > 0 && (
                        <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                            <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                                Ticket(s) del Titular ({resultadoFinal.participante.nombres})
                            </p>
                            <div className="flex flex-wrap justify-center gap-2">
                                {resultadoFinal.tickets.map((t) => (
                                    <span
                                        key={t.id}
                                        className="rounded-xl border border-emerald-400/40 bg-slate-950 px-4 py-2 font-mono text-xl font-black text-emerald-300"
                                    >
                                        {t.codigo}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Listado de referidos incluidos en este pago grupal */}
                    {resultadoFinal.referidosRegistrados.length > 0 && (
                        <div className="space-y-2.5 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-left">
                            <p className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                                Referidos incluidos ({resultadoFinal.referidosRegistrados.length}
                                )
                            </p>
                            <div className="space-y-2">
                                {resultadoFinal.referidosRegistrados.map((ref) => (
                                    <div
                                        key={ref.dni}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/80 px-3 py-2 text-xs"
                                    >
                                        <div>
                                            <p className="font-bold text-white">
                                                {ref.nombres} {ref.apellidos}
                                            </p>
                                            <p className="font-mono text-[11px] text-slate-400">
                                                DNI: {ref.dni} • WhatsApp: {ref.whatsapp}
                                            </p>
                                        </div>
                                        {resultadoFinal.esGratis && ref.tickets.length > 0 ? (
                                            <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-black text-emerald-300">
                                                {ref.tickets[0].codigo}
                                            </span>
                                        ) : (
                                            <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                                                Enviaremos a su WhatsApp
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Aviso de WhatsApp si es premio de pago */}
                    {!resultadoFinal.esGratis && (
                        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-left text-xs text-amber-100">
                            <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                            <div>
                                <p className="font-bold text-amber-300">
                                    Validación en proceso (Total: S/{" "}
                                    {resultadoFinal.totalAPagar.toFixed(2)})
                                </p>
                                <p className="mt-1 leading-relaxed">
                                    Nuestro equipo validará tu comprobante y enviará el ticket
                                    oficial con código de barras al WhatsApp{" "}
                                    <strong>{resultadoFinal.participante.whatsapp}</strong>
                                    {resultadoFinal.referidosRegistrados.length > 0
                                        ? " y al WhatsApp individual de cada uno de tus amigos registrados."
                                        : "."}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Código personal de referidos */}
                    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950 p-5 text-left">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Tu Código Personal de Inscripción
                            </span>
                            <span
                                className="rounded-lg px-3 py-1 font-mono text-base font-black text-slate-950"
                                style={{ backgroundColor: colorPrimario }}
                            >
                                {resultadoFinal.participante.codigoPersonal}
                            </span>
                        </div>

                        {premio.usaReferidos && (
                            <>
                                <p className="text-xs leading-relaxed text-slate-300">
                                    Comparte este código o inscribe a{" "}
                                    <strong>{premio.metaReferidos} personas</strong>{" "}
                                    {premio.incluyePropioEnMeta
                                        ? `(llegando a ${totalMetaVisual} contigo)`
                                        : ""}{" "}
                                    para llevarte:{" "}
                                    <strong className="text-emerald-300">
                                        {premio.premioAutomaticoReferido ||
                                            "el premio automático por referidos"}
                                    </strong>
                                    .
                                </p>

                                <div className="flex flex-wrap gap-2 pt-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            copiarAlPortapapeles(
                                                resultadoFinal.participante.codigoPersonal,
                                                "codigo-personal"
                                            )
                                        }
                                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                                    >
                                        {copiadoTexto === "codigo-personal" ? (
                                            <>
                                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                                Código copiado
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="h-3.5 w-3.5" />
                                                Copiar código
                                            </>
                                        )}
                                    </button>

                                    {enlaceReferido && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                copiarAlPortapapeles(enlaceReferido, "link-ref")
                                            }
                                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
                                        >
                                            {copiadoTexto === "link-ref" ? (
                                                <>
                                                    <Check className="h-3.5 w-3.5" />
                                                    Enlace copiado
                                                </>
                                            ) : (
                                                <>
                                                    <Share2 className="h-3.5 w-3.5" />
                                                    Copiar enlace directo
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <Link
                            href={`/consultar?dni=${resultadoFinal.participante.dni}`}
                            style={{ backgroundColor: colorPrimario }}
                            className="flex-1 rounded-2xl px-4 py-3 text-center text-xs font-extrabold text-slate-950 transition hover:brightness-110"
                        >
                            Ver mis tickets y referidos
                        </Link>
                        <button
                            type="button"
                            onClick={() => {
                                setPaso(1);
                                setResultadoFinal(null);
                                setArchivoComprobante(null);
                                setPreviewComprobante(null);
                                setNumeroOperacion("");
                                setIntentosSubida(1);
                                setCantidadTickets(1);
                                cambiarOtroDni();
                            }}
                            className="flex-1 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-bold text-slate-200 hover:bg-slate-800"
                        >
                            Nueva inscripción
                        </button>
                    </div>
                </div>
            )}

            {/* =========================================
          MODAL ADVERTENCIA / CONFIRMACIÓN DE DATOS
      ========================================= */}
            {modalConfirmarDatos && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={() => setModalConfirmarDatos(false)}
                    />
                    <div className="relative z-10 flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-amber-500/40 bg-slate-950 shadow-2xl">
                        <div className="flex items-start gap-3 border-b border-slate-800 p-5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                                <ShieldAlert className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="text-base font-extrabold text-white">
                                    ¡Verifica los datos antes de continuar!
                                </h3>
                                <p className="mt-1 text-xs text-slate-400">
                                    Una vez registrado, el número de DNI no podrá modificarse.
                                    Confirma que los nombres, DNI y WhatsApp estén bien escritos:
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3 overflow-y-auto p-5 text-xs">
                            <div className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                    Titular ({cantidadTitularEfectiva} ticket
                                    {cantidadTitularEfectiva > 1 ? "s" : ""})
                                </p>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-400">DNI:</span>
                                    <strong className="font-mono text-amber-300">{dni}</strong>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-400">Nombre:</span>
                                    <strong className="text-right uppercase text-white">
                                        {nombres} {apellidos}
                                    </strong>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-400">WhatsApp:</span>
                                    <strong className="font-mono text-emerald-300">
                                        {whatsapp}
                                    </strong>
                                </div>
                            </div>

                            {referidosLote.length > 0 && (
                                <div className="space-y-2 rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                                        Referidos en este pago ({referidosLote.length})
                                    </p>
                                    {referidosLote.map((r, i) => (
                                        <div
                                            key={r.localId}
                                            className="flex flex-col gap-0.5 border-t border-slate-800/80 pt-2 first:border-0 first:pt-0"
                                        >
                                            <span className="font-bold uppercase text-white">
                                                {i + 1}. {r.nombres} {r.apellidos}
                                            </span>
                                            <span className="font-mono text-[11px] text-slate-400">
                                                DNI: {r.dni} • WhatsApp:{" "}
                                                <strong className="text-emerald-300">
                                                    {r.whatsapp}
                                                </strong>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex gap-3 border-t border-slate-800 p-5">
                            <button
                                type="button"
                                onClick={() => setModalConfirmarDatos(false)}
                                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-800"
                            >
                                No, corregir
                            </button>
                            <button
                                type="button"
                                onClick={avanzarTrasConfirmarDatos}
                                style={{ backgroundColor: colorPrimario }}
                                className="flex-1 rounded-xl px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
                            >
                                Sí, todo correcto
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal QR ampliado */}
            {qrAmpliado && qrAmpliado.qrUrl && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={() => setQrAmpliado(null)}
                    />
                    <div className="relative z-10 w-full max-w-sm space-y-4 rounded-3xl border border-slate-800 bg-slate-950 p-6 text-center shadow-2xl">
                        <button
                            type="button"
                            onClick={() => setQrAmpliado(null)}
                            className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <h3 className="text-base font-extrabold text-white">
                            QR {qrAmpliado.nombre}
                        </h3>
                        {qrAmpliado.titular && (
                            <p className="text-xs text-slate-400">{qrAmpliado.titular}</p>
                        )}
                        <div className="mx-auto inline-block rounded-2xl bg-white p-4">
                            <img
                                src={qrAmpliado.qrUrl}
                                alt={`QR ${qrAmpliado.nombre}`}
                                className="h-64 w-64 object-contain"
                            />
                        </div>
                        {qrAmpliado.numero && (
                            <p className="font-mono text-sm font-bold text-amber-300">
                                {qrAmpliado.numero}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* Modal Escaneo visual aleatorio */}
            <EscaneoComprobanteModal
                abierto={modalEscaneoAbierto}
                previewUrl={previewComprobante}
                colorPrimario={colorPrimario}
                estadoEscaneo={estadoEscaneo}
                onReintentar={handleReintentarComprobante}
            />

            {/* Modal Términos */}
            <ModalTerminos
                abierto={modalTerminosAbierto}
                titulo={`Términos y Condiciones - ${premio.titulo}`}
                contenido={textoTerminosCombinado}
                onCerrar={() => setModalTerminosAbierto(false)}
            />
        </div>
    );
}