"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { EstadoInscripcion } from "@prisma/client";
import {
    Search,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Clock,
    Eye,
    MessageCircle,
    AlertTriangle,
    Loader2,
    X,
    Ticket,
    Users,
    ZoomIn,
    ShieldCheck,
    Send,
    Save,
    Image as ImageIcon,
    Crown,
    Phone,
} from "lucide-react";
import type {
    InscripcionValidacionDTO,
    MiembroLoteValidacionDTO,
} from "@/lib/validaciones-admin";
import TicketVisualCard, {
    type EmpresaTicketDatos,
} from "@/components/admin/TicketVisualCard";
import {
    construirMensajeWhatsapp,
    construirUrlWhatsapp,
} from "@/lib/whatsapp-helper";

interface PremioFiltroItem {
    id: string;
    titulo: string;
    serieTicket: string;
}

interface PlantillasConfig {
    aprobado: string;
    noValido: string;
}

interface ValidacionesPanelProps {
    inscripcionesIniciales: InscripcionValidacionDTO[];
    conteosIniciales: {
        PENDIENTE: number;
        APROBADO: number;
        NO_VALIDO: number;
        TODOS: number;
    };
    premios: PremioFiltroItem[];
    empresa: EmpresaTicketDatos;
    plantillas: PlantillasConfig;
}

function formatearFechaHora(iso: string): string {
    return new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(iso));
}

export default function ValidacionesPanel({
    inscripcionesIniciales,
    conteosIniciales,
    premios,
    empresa,
    plantillas,
}: ValidacionesPanelProps) {
    const router = useRouter();

    const [inscripciones, setInscripciones] = useState<
        InscripcionValidacionDTO[]
    >(inscripcionesIniciales);
    const [conteos, setConteos] = useState(conteosIniciales);

    const [filtroEstado, setFiltroEstado] = useState<
        "PENDIENTE" | "APROBADO" | "NO_VALIDO" | "TODOS"
    >("PENDIENTE");
    const [filtroPremioId, setFiltroPremioId] = useState("TODOS");
    const [busqueda, setBusqueda] = useState("");
    const [cargandoLista, setCargandoLista] = useState(false);

    // Modal de inspección / validación
    const [seleccionada, setSeleccionada] =
        useState<InscripcionValidacionDTO | null>(null);
    const [miembroActivoId, setMiembroActivoId] = useState<string | null>(null);
    const [indiceTicketMiembro, setIndiceTicketMiembro] = useState(0);
    const [zoomComprobante, setZoomComprobante] = useState(false);

    // Campos editables en el modal
    const [numeroOperacionInput, setNumeroOperacionInput] = useState("");
    const [observacionInput, setObservacionInput] = useState("");
    const [motivoRechazoInput, setMotivoRechazoInput] = useState(
        "La captura no es legible o la operación no figura en cuenta."
    );
    const [mostrarFormRechazo, setMostrarFormRechazo] = useState(false);

    // Estados de acción
    const [procesandoAccion, setProcesandoAccion] = useState(false);
    const [mensajeModalOk, setMensajeModalOk] = useState<string | null>(null);
    const [errorModal, setErrorModal] = useState<string | null>(null);
    const [alertaReferidoMeta, setAlertaReferidoMeta] = useState(false);

    const recargarLista = async (opts?: {
        estado?: "PENDIENTE" | "APROBADO" | "NO_VALIDO" | "TODOS";
        premioId?: string;
        q?: string;
    }) => {
        const est = opts?.estado ?? filtroEstado;
        const prem = opts?.premioId ?? filtroPremioId;
        const query = opts?.q ?? busqueda;

        setCargandoLista(true);
        try {
            const params = new URLSearchParams();
            params.set("estado", est);
            params.set("premioId", prem);
            if (query.trim()) params.set("q", query.trim());

            const res = await fetch(`/api/admin/validaciones?${params.toString()}`);
            const data = await res.json();

            if (res.ok) {
                setInscripciones(data.inscripciones);
                setConteos(data.conteos);
            }
        } catch (err) {
            console.error("Error recargando validaciones:", err);
        } finally {
            setCargandoLista(false);
        }
    };

    const abrirModal = (item: InscripcionValidacionDTO) => {
        setSeleccionada(item);
        setMiembroActivoId(item.miembrosLote[0]?.inscripcionId || item.id);
        setIndiceTicketMiembro(0);
        setZoomComprobante(false);
        setNumeroOperacionInput(item.numeroOperacion || "");
        setObservacionInput(item.observacionAdmin || "");
        setMotivoRechazoInput(
            item.motivoRechazo ||
            "La captura no es legible o la operación no figura en cuenta."
        );
        setMostrarFormRechazo(false);
        setMensajeModalOk(null);
        setErrorModal(null);
        setAlertaReferidoMeta(false);
    };

    const cerrarModal = () => {
        setSeleccionada(null);
        setMiembroActivoId(null);
        setZoomComprobante(false);
        setMensajeModalOk(null);
        setErrorModal(null);
        setAlertaReferidoMeta(false);
    };

    const sincronizarItemEnLista = (actualizada: InscripcionValidacionDTO) => {
        setSeleccionada(actualizada);
        setInscripciones((prev) => {
            const existe = prev.some((x) => x.id === actualizada.id);
            if (!existe) return prev;
            return prev.map((x) => (x.id === actualizada.id ? actualizada : x));
        });
    };

    const handleAprobar = async () => {
        if (!seleccionada) return;
        setProcesandoAccion(true);
        setErrorModal(null);
        setMensajeModalOk(null);

        try {
            const res = await fetch(`/api/admin/validaciones/${seleccionada.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accion: "APROBAR",
                    numeroOperacion: numeroOperacionInput.trim() || null,
                    observacionAdmin: observacionInput.trim() || null,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setErrorModal(data.error || "No se pudo validar la operación.");
                return;
            }

            sincronizarItemEnLista(data.inscripcion);
            setMiembroActivoId(
                data.inscripcion.miembrosLote[0]?.inscripcionId || data.inscripcion.id
            );
            setIndiceTicketMiembro(0);
            setMensajeModalOk(data.mensaje);
            setAlertaReferidoMeta(Boolean(data.referidorAlcanzoMeta));
            await recargarLista();
            router.refresh();
        } catch {
            setErrorModal("Error de conexión al aprobar la operación.");
        } finally {
            setProcesandoAccion(false);
        }
    };

    const handleMarcarNoValido = async () => {
        if (!seleccionada) return;
        setProcesandoAccion(true);
        setErrorModal(null);
        setMensajeModalOk(null);

        try {
            const res = await fetch(`/api/admin/validaciones/${seleccionada.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accion: "NO_VALIDO",
                    motivoRechazo:
                        motivoRechazoInput.trim() || "Comprobante no válido o ilegible",
                    observacionAdmin: observacionInput.trim() || null,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setErrorModal(data.error || "No se pudo marcar como no válida.");
                return;
            }

            sincronizarItemEnLista(data.inscripcion);
            setMostrarFormRechazo(false);
            setMensajeModalOk(data.mensaje);
            await recargarLista();
            router.refresh();
        } catch {
            setErrorModal("Error de conexión al actualizar la operación.");
        } finally {
            setProcesandoAccion(false);
        }
    };

    const handleGuardarNotas = async () => {
        if (!seleccionada) return;
        setProcesandoAccion(true);
        setErrorModal(null);
        setMensajeModalOk(null);

        try {
            const res = await fetch(`/api/admin/validaciones/${seleccionada.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accion: "ACTUALIZAR_NOTA",
                    numeroOperacion: numeroOperacionInput.trim() || null,
                    observacionAdmin: observacionInput.trim() || null,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                setErrorModal(data.error || "No se pudieron guardar las notas.");
                return;
            }

            sincronizarItemEnLista(data.inscripcion);
            setMensajeModalOk("Datos de operación guardados.");
        } catch {
            setErrorModal("Error de conexión al guardar notas.");
        } finally {
            setProcesandoAccion(false);
        }
    };

    const handleEnviarWhatsappMiembro = async (
        miembro: MiembroLoteValidacionDTO
    ) => {
        if (!seleccionada) return;

        const listaCodigos = miembro.tickets.map((t) => t.codigo).join(", ");
        const nombreCompleto =
            `${miembro.participante.nombres} ${miembro.participante.apellidos}`.trim();

        const mensaje = construirMensajeWhatsapp(plantillas.aprobado, {
            nombre: nombreCompleto,
            premio: seleccionada.premio.titulo,
            ticket: listaCodigos,
            premioReferido: seleccionada.premio.premioAutomaticoReferido || "",
        });

        const url = construirUrlWhatsapp(miembro.participante.whatsapp, mensaje);
        if (url) {
            window.open(url, "_blank", "noopener,noreferrer");
        }

        try {
            const res = await fetch(`/api/admin/validaciones/${seleccionada.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accion: "MARCAR_WHATSAPP",
                    enviado: true,
                    miembroInscripcionId: miembro.inscripcionId,
                }),
            });
            const data = await res.json();
            if (res.ok && data.inscripcion) {
                sincronizarItemEnLista(data.inscripcion);
            }
        } catch {
            // Silencioso para no interrumpir la apertura de WhatsApp
        }
    };

    const handleEnviarWhatsappNoValido = async () => {
        if (!seleccionada) return;

        const nombreCompleto =
            `${seleccionada.participante.nombres} ${seleccionada.participante.apellidos}`.trim();

        let mensaje = construirMensajeWhatsapp(plantillas.noValido, {
            nombre: nombreCompleto,
            premio: seleccionada.premio.titulo,
        });

        if (seleccionada.motivoRechazo) {
            mensaje += `\nMotivo: ${seleccionada.motivoRechazo}`;
        }

        const url = construirUrlWhatsapp(
            seleccionada.participante.whatsapp,
            mensaje
        );

        if (url) {
            window.open(url, "_blank", "noopener,noreferrer");
        }

        try {
            const res = await fetch(`/api/admin/validaciones/${seleccionada.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    accion: "MARCAR_WHATSAPP",
                    enviado: true,
                    miembroInscripcionId: seleccionada.id,
                }),
            });
            const data = await res.json();
            if (res.ok && data.inscripcion) {
                sincronizarItemEnLista(data.inscripcion);
            }
        } catch {
            // Silencioso
        }
    };

    const renderBadgeEstado = (estado: EstadoInscripcion) => {
        if (estado === "APROBADO") {
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Aprobado
                </span>
            );
        }
        if (estado === "NO_VALIDO") {
            return (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-1 text-[11px] font-bold text-red-300">
                    <XCircle className="h-3.5 w-3.5" />
                    No Válido
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                <Clock className="h-3.5 w-3.5" />
                Pendiente
            </span>
        );
    };

    const pestanasEstado: {
        id: "PENDIENTE" | "APROBADO" | "NO_VALIDO" | "TODOS";
        label: string;
        cantidad: number;
    }[] = [
            { id: "PENDIENTE", label: "Pendientes", cantidad: conteos.PENDIENTE },
            { id: "APROBADO", label: "Aprobados", cantidad: conteos.APROBADO },
            { id: "NO_VALIDO", label: "No Válidos", cantidad: conteos.NO_VALIDO },
            { id: "TODOS", label: "Todos", cantidad: conteos.TODOS },
        ];

    const miembroActivo: MiembroLoteValidacionDTO | null = seleccionada
        ? seleccionada.miembrosLote.find(
            (m) => m.inscripcionId === miembroActivoId
        ) ||
        seleccionada.miembrosLote[0] ||
        null
        : null;

    const ticketActualMiembro =
        miembroActivo && miembroActivo.tickets.length > 0
            ? miembroActivo.tickets[
            Math.min(indiceTicketMiembro, miembroActivo.tickets.length - 1)
            ]
            : null;

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            {/* Encabezado */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white">
                        Validación de Pagos y Envío de Tickets
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Cada tarjeta muestra el pago del <strong>Titular</strong> primero
                        (junto con sus referidos si es pago grupal). Al validar se generan
                        todos los tickets para enviarlos por separado a cada WhatsApp.
                    </p>
                </div>

                <button
                    type="button"
                    disabled={cargandoLista}
                    onClick={() => recargarLista()}
                    className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                    <RefreshCw
                        className={`h-4 w-4 ${cargandoLista ? "animate-spin" : ""}`}
                    />
                    Actualizar lista
                </button>
            </div>

            {/* Pestañas de estado */}
            <div className="flex flex-wrap gap-2">
                {pestanasEstado.map((tab) => {
                    const activa = filtroEstado === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                                setFiltroEstado(tab.id);
                                recargarLista({ estado: tab.id });
                            }}
                            style={
                                activa ? { backgroundColor: empresa.colorPrimario } : undefined
                            }
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${activa
                                ? "text-slate-950 shadow"
                                : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white"
                                }`}
                        >
                            <span>{tab.label}</span>
                            <span
                                className={`rounded-full px-2 py-0.5 text-[10px] ${activa
                                    ? "bg-slate-950/20 text-slate-950"
                                    : "bg-slate-800 text-slate-300"
                                    }`}
                            >
                                {tab.cantidad}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Barra de búsqueda y filtro por premio */}
            <div className="flex flex-col gap-3 md:flex-row">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") recargarLista();
                        }}
                        placeholder="Buscar por DNI, nombre o WhatsApp (titular o referido), N° operación o ticket..."
                        className="w-full rounded-xl border border-slate-800 bg-slate-900/70 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />
                </div>

                <select
                    value={filtroPremioId}
                    onChange={(e) => {
                        setFiltroPremioId(e.target.value);
                        recargarLista({ premioId: e.target.value });
                    }}
                    className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-400 md:w-72"
                >
                    <option value="TODOS">Todos los premios</option>
                    {premios.map((p) => (
                        <option key={p.id} value={p.id}>
                            {p.titulo} ({p.serieTicket})
                        </option>
                    ))}
                </select>

                <button
                    type="button"
                    onClick={() => recargarLista()}
                    className="rounded-xl bg-slate-800 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-700"
                >
                    Buscar
                </button>
            </div>

            {/* GRILLA DE PAGOS AGRUPADOS POR TITULAR */}
            {inscripciones.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
                    <ShieldCheck className="mb-3 h-10 w-10 text-slate-600" />
                    <h3 className="text-base font-bold text-white">
                        No hay operaciones en esta vista
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                        Cambia el filtro de estado o espera nuevas inscripciones desde el
                        sitio público.
                    </p>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2">
                    {inscripciones.map((item) => {
                        const cantReferidos = Math.max(0, item.totalMiembrosLote - 1);
                        return (
                            <article
                                key={item.id}
                                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/60 shadow-lg transition hover:border-slate-700"
                            >
                                <div className="space-y-4 p-5">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <button
                                                type="button"
                                                onClick={() => abrirModal(item)}
                                                className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 transition hover:border-amber-400"
                                                title="Ver comprobante y validar"
                                            >
                                                {item.comprobanteUrl ? (
                                                    <img
                                                        src={item.comprobanteUrl}
                                                        alt="Comprobante"
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <ImageIcon className="h-6 w-6 text-slate-600" />
                                                )}
                                            </button>

                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-300">
                                                        <Crown className="h-3 w-3" />
                                                        Titular
                                                    </span>
                                                    {item.esGrupal && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-extrabold text-sky-300">
                                                            <Users className="h-3 w-3" />+{cantReferidos}{" "}
                                                            referido{cantReferidos === 1 ? "" : "s"}
                                                        </span>
                                                    )}
                                                    {renderBadgeEstado(item.estado)}
                                                </div>

                                                <h3 className="mt-1.5 truncate text-base font-extrabold text-white">
                                                    {item.participante.nombres}{" "}
                                                    {item.participante.apellidos}
                                                </h3>

                                                <p className="font-mono text-xs text-slate-400">
                                                    DNI: {item.participante.dni} •{" "}
                                                    <span className="text-emerald-400">
                                                        {item.participante.whatsapp}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            <p
                                                className="font-mono text-lg font-black"
                                                style={{ color: empresa.colorPrimario }}
                                            >
                                                {item.premio.esDePago
                                                    ? `S/ ${item.montoTotalLote.toFixed(2)}`
                                                    : "GRATIS"}
                                            </p>
                                            <p className="text-[11px] font-semibold text-slate-400">
                                                {item.totalTicketsLote} ticket
                                                {item.totalTicketsLote === 1 ? "" : "s"}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Premio, operación y fecha */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/90 bg-slate-950/70 px-3.5 py-2.5 text-xs">
                                        <div className="min-w-0">
                                            <p className="truncate font-bold text-slate-100">
                                                {item.premio.titulo}
                                            </p>
                                            <p className="text-[11px] text-slate-400">
                                                {formatearFechaHora(item.createdAt)}
                                                {item.metodoPagoUsado
                                                    ? ` • ${item.metodoPagoUsado}`
                                                    : ""}
                                                {item.comprobantePesoKb
                                                    ? ` • ${item.comprobantePesoKb} KB`
                                                    : ""}
                                            </p>
                                        </div>

                                        {item.numeroOperacion && (
                                            <div className="flex items-center gap-1.5">
                                                <span className="rounded-lg bg-slate-900 px-2 py-1 font-mono text-[11px] font-bold text-slate-200">
                                                    Op: {item.numeroOperacion}
                                                </span>
                                                {item.operacionDuplicada && (
                                                    <span
                                                        title="Número de operación repetido en otro pago"
                                                        className="inline-flex items-center gap-0.5 rounded-lg bg-red-500/20 px-2 py-1 text-[10px] font-bold text-red-300"
                                                    >
                                                        <AlertTriangle className="h-3 w-3" />
                                                        Duplicado
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Mini grilla interna de integrantes */}
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                                            <span className="font-bold uppercase tracking-wider">
                                                Participantes en este pago ({item.totalMiembrosLote})
                                            </span>
                                            {item.estado === "APROBADO" && (
                                                <span className="font-semibold text-emerald-400">
                                                    WhatsApp: {item.whatsappEnviadosCount}/
                                                    {item.totalMiembrosLote} enviados
                                                </span>
                                            )}
                                        </div>

                                        <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                                            {item.miembrosLote.map((m, idx) => (
                                                <div
                                                    key={m.inscripcionId}
                                                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold text-slate-100">
                                                            <span className="mr-1.5 text-[10px] font-extrabold uppercase text-amber-300">
                                                                {m.esTitular ? "TITULAR" : `REF #${idx}`}
                                                            </span>
                                                            {m.participante.nombres}{" "}
                                                            {m.participante.apellidos}
                                                        </p>
                                                        <p className="font-mono text-[10px] text-slate-400">
                                                            DNI {m.participante.dni} •{" "}
                                                            {m.participante.whatsapp}
                                                        </p>
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-1.5">
                                                        {m.tickets.length > 0 ? (
                                                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                                                {m.tickets[0].codigo}
                                                                {m.tickets.length > 1
                                                                    ? ` +${m.tickets.length - 1}`
                                                                    : ""}
                                                            </span>
                                                        ) : (
                                                            <span className="font-mono text-[10px] text-slate-500">
                                                                S/ {m.montoIndividual.toFixed(2)}
                                                            </span>
                                                        )}

                                                        {m.whatsappEnviado && (
                                                            <CheckCircle2
                                                                className="h-3.5 w-3.5 text-emerald-400"
                                                                aria-label="WhatsApp enviado"
                                                            />
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Pie de la tarjeta */}
                                <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/70 px-5 py-3">
                                    <div className="text-[11px] text-slate-500">
                                        {item.validadoPor
                                            ? `Validado por ${item.validadoPor.nombre}`
                                            : item.intentosSubida > 1
                                                ? `Subido tras ${item.intentosSubida} intentos`
                                                : "Esperando revisión"}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => abrirModal(item)}
                                        style={
                                            item.estado === "PENDIENTE"
                                                ? { backgroundColor: empresa.colorPrimario }
                                                : undefined
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${item.estado === "PENDIENTE"
                                            ? "text-slate-950 shadow hover:brightness-110"
                                            : "border border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                                            }`}
                                    >
                                        <Eye className="h-3.5 w-3.5" />
                                        {item.estado === "PENDIENTE"
                                            ? item.esGrupal
                                                ? `Validar Grupo (${item.totalTicketsLote} tk)`
                                                : "Revisar y Validar"
                                            : item.esGrupal
                                                ? `Tickets y WhatsApp (${item.whatsappEnviadosCount}/${item.totalMiembrosLote})`
                                                : "Ver Ticket / WhatsApp"}
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* MODAL DE VALIDACIÓN, GRILLA INDIVIDUAL Y WHATSAPP */}
            {seleccionada && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
                    <div
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={cerrarModal}
                    />

                    <div className="relative z-10 flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h2 className="text-base font-extrabold text-white">
                                    Titular: {seleccionada.participante.nombres}{" "}
                                    {seleccionada.participante.apellidos}
                                </h2>
                                {renderBadgeEstado(seleccionada.estado)}
                                {seleccionada.esGrupal && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                                        <Users className="h-3.5 w-3.5" />
                                        Pago Grupal ({seleccionada.totalMiembrosLote} personas •{" "}
                                        {seleccionada.totalTicketsLote} tickets)
                                    </span>
                                )}
                                {seleccionada.operacionDuplicada && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/15 px-2.5 py-0.5 text-[11px] font-bold text-red-300">
                                        <AlertTriangle className="h-3.5 w-3.5" />
                                        Alerta: N° operación repetido
                                    </span>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={cerrarModal}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="grid flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
                            {/* Columna Izquierda: Comprobante y control anti-fraude */}
                            <div className="space-y-4 lg:col-span-4">
                                <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                            Comprobante del Pago
                                        </p>
                                        {seleccionada.comprobanteUrl && (
                                            <button
                                                type="button"
                                                onClick={() => setZoomComprobante(true)}
                                                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-700"
                                            >
                                                <ZoomIn className="h-3.5 w-3.5" />
                                                Ampliar
                                            </button>
                                        )}
                                    </div>

                                    {seleccionada.comprobanteUrl ? (
                                        <div
                                            onClick={() => setZoomComprobante(true)}
                                            className="flex h-64 cursor-zoom-in items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-2"
                                        >
                                            <img
                                                src={seleccionada.comprobanteUrl}
                                                alt="Captura del comprobante"
                                                className="h-full w-full object-contain"
                                            />
                                        </div>
                                    ) : (
                                        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950 text-xs text-slate-500">
                                            Sin comprobante adjunto (inscripción gratuita)
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950/80 p-3 text-xs">
                                        <div>
                                            <span className="text-slate-500">Total del pago:</span>
                                            <p className="font-mono text-base font-black text-amber-300">
                                                {seleccionada.premio.esDePago
                                                    ? `S/ ${seleccionada.montoTotalLote.toFixed(2)}`
                                                    : "GRATIS"}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">Total tickets:</span>
                                            <p className="font-mono text-base font-black text-white">
                                                {seleccionada.totalTicketsLote} tk
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">Medio:</span>
                                            <p className="font-semibold text-slate-200">
                                                {seleccionada.metodoPagoUsado || "No especificado"}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="text-slate-500">DNI Titular:</span>
                                            <p className="font-mono font-bold text-slate-200">
                                                {seleccionada.participante.dni}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-slate-300">
                                            N° de Operación (control anti-duplicados)
                                        </label>
                                        <input
                                            type="text"
                                            value={numeroOperacionInput}
                                            onChange={(e) => setNumeroOperacionInput(e.target.value)}
                                            placeholder="Anota el N° de operación de la captura"
                                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-amber-400"
                                        />
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-slate-300">
                                            Observación interna
                                        </label>
                                        <input
                                            type="text"
                                            value={observacionInput}
                                            onChange={(e) => setObservacionInput(e.target.value)}
                                            placeholder="Ej: Verificado en cuenta Yape"
                                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                                        />
                                    </div>

                                    {seleccionada.estado !== "PENDIENTE" && (
                                        <button
                                            type="button"
                                            disabled={procesandoAccion}
                                            onClick={handleGuardarNotas}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                                        >
                                            <Save className="h-3.5 w-3.5" />
                                            Guardar nota / operación
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Columna Derecha */}
                            <div className="space-y-4 lg:col-span-8">
                                {mensajeModalOk && (
                                    <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                                        <span>{mensajeModalOk}</span>
                                    </div>
                                )}

                                {alertaReferidoMeta && (
                                    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/15 p-3.5 text-xs text-amber-200">
                                        <Users className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                                        <span>
                                            <strong>¡Meta de Referidos Alcanzada!</strong> Con esta
                                            aprobación, un participante completó su meta para ganar el
                                            premio automático. Revísalo en Participantes → Referidos.
                                        </span>
                                    </div>
                                )}

                                {errorModal && (
                                    <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
                                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                                        <span>{errorModal}</span>
                                    </div>
                                )}

                                {/* CASO 1: PENDIENTE */}
                                {seleccionada.estado === "PENDIENTE" && (
                                    <div className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                                        <div>
                                            <h3 className="text-base font-extrabold text-white">
                                                {seleccionada.esGrupal
                                                    ? `Validar Pago Grupal (${seleccionada.totalMiembrosLote} personas • ${seleccionada.totalTicketsLote} tickets)`
                                                    : `Validar Operación para: ${seleccionada.premio.titulo}`}
                                            </h3>
                                            <p className="mt-1 text-xs text-slate-400">
                                                Al presionar <strong>Validar</strong> se emitirán todos
                                                los tickets correlativos de la serie{" "}
                                                <strong className="font-mono text-amber-300">
                                                    {seleccionada.premio.serieTicket}
                                                </strong>{" "}
                                                y podrás copiar la imagen y enviarla al WhatsApp de cada
                                                participante por separado.
                                            </p>
                                        </div>

                                        <div className="grid gap-2.5 sm:grid-cols-2">
                                            {seleccionada.miembrosLote.map((m, idx) => (
                                                <div
                                                    key={m.inscripcionId}
                                                    className={`rounded-2xl border p-3.5 text-xs ${m.esTitular
                                                        ? "border-amber-500/40 bg-amber-500/10"
                                                        : "border-slate-800 bg-slate-950/80"
                                                        }`}
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-extrabold uppercase text-amber-300">
                                                            {m.esTitular
                                                                ? "Titular (Pagador)"
                                                                : `Referido #${idx}`}
                                                        </span>
                                                        <span className="font-mono font-bold text-white">
                                                            {m.cantidadTickets} tk • S/{" "}
                                                            {m.montoIndividual.toFixed(2)}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 font-bold text-white">
                                                        {m.participante.nombres} {m.participante.apellidos}
                                                    </p>
                                                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                                                        DNI: {m.participante.dni} •{" "}
                                                        <span className="text-emerald-300">
                                                            {m.participante.whatsapp}
                                                        </span>
                                                    </p>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <button
                                                type="button"
                                                disabled={procesandoAccion}
                                                onClick={handleAprobar}
                                                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-emerald-400 disabled:opacity-60"
                                            >
                                                {procesandoAccion ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    <CheckCircle2 className="h-5 w-5" />
                                                )}
                                                {seleccionada.esGrupal
                                                    ? `Validar Todos (${seleccionada.totalTicketsLote} tickets)`
                                                    : "Validar y Generar Ticket"}
                                            </button>

                                            <button
                                                type="button"
                                                disabled={procesandoAccion}
                                                onClick={() => setMostrarFormRechazo((prev) => !prev)}
                                                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 px-5 py-3.5 text-sm font-bold text-red-300 transition hover:bg-red-500/20 disabled:opacity-60"
                                            >
                                                <XCircle className="h-5 w-5" />
                                                Marcar como No Válido
                                            </button>
                                        </div>

                                        {mostrarFormRechazo && (
                                            <div className="space-y-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-4">
                                                <label className="block text-xs font-bold text-red-200">
                                                    Motivo por el que no es válido (quedará registrado)
                                                </label>
                                                <textarea
                                                    rows={2}
                                                    value={motivoRechazoInput}
                                                    onChange={(e) =>
                                                        setMotivoRechazoInput(e.target.value)
                                                    }
                                                    className="w-full rounded-xl border border-red-500/30 bg-slate-950 p-3 text-xs text-white outline-none focus:border-red-400"
                                                />
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setMostrarFormRechazo(false)}
                                                        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300"
                                                    >
                                                        Cancelar
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={procesandoAccion}
                                                        onClick={handleMarcarNoValido}
                                                        className="inline-flex items-center gap-1.5 rounded-xl bg-red-500 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-400 disabled:opacity-60"
                                                    >
                                                        Confirmar No Válido
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* CASO 2: APROBADO */}
                                {seleccionada.estado === "APROBADO" && (
                                    <div className="space-y-5">
                                        <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-slate-900/60 p-4">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
                                                    <Users className="h-4 w-4 text-emerald-400" />
                                                    Envío Individual de Tickets (
                                                    {seleccionada.whatsappEnviadosCount}/
                                                    {seleccionada.totalMiembrosLote} enviados)
                                                </h3>
                                                <span className="text-[11px] text-slate-400">
                                                    Selecciona una persona para copiar su ticket y
                                                    enviarlo a su WhatsApp
                                                </span>
                                            </div>

                                            <div className="grid gap-2.5 sm:grid-cols-2">
                                                {seleccionada.miembrosLote.map((m, idx) => {
                                                    const activo =
                                                        miembroActivo?.inscripcionId === m.inscripcionId;
                                                    return (
                                                        <div
                                                            key={m.inscripcionId}
                                                            onClick={() => {
                                                                setMiembroActivoId(m.inscripcionId);
                                                                setIndiceTicketMiembro(0);
                                                            }}
                                                            className={`cursor-pointer space-y-2.5 rounded-2xl border p-3.5 transition ${activo
                                                                ? "border-amber-400 bg-slate-950 shadow-lg"
                                                                : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                                                                }`}
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span
                                                                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${m.esTitular
                                                                        ? "bg-amber-500/20 text-amber-300"
                                                                        : "bg-sky-500/20 text-sky-300"
                                                                        }`}
                                                                >
                                                                    {m.esTitular ? "Titular" : `Referido #${idx}`}
                                                                </span>

                                                                {m.whatsappEnviado ? (
                                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                                                        <CheckCircle2 className="h-3 w-3" />
                                                                        Enviado
                                                                    </span>
                                                                ) : (
                                                                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                                                                        Pendiente envío
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div>
                                                                <p className="truncate text-xs font-extrabold text-white">
                                                                    {m.participante.nombres}{" "}
                                                                    {m.participante.apellidos}
                                                                </p>
                                                                <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                                                                    <span>DNI: {m.participante.dni}</span>
                                                                    <span>•</span>
                                                                    <span className="inline-flex items-center gap-0.5 text-emerald-300">
                                                                        <Phone className="h-3 w-3" />
                                                                        {m.participante.whatsapp}
                                                                    </span>
                                                                </p>
                                                            </div>

                                                            <div className="flex flex-wrap gap-1">
                                                                {m.tickets.map((t) => (
                                                                    <span
                                                                        key={t.id}
                                                                        className="rounded-md border border-amber-500/30 bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-black text-amber-300"
                                                                    >
                                                                        {t.codigo}
                                                                    </span>
                                                                ))}
                                                            </div>

                                                            <div className="flex gap-2 pt-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setMiembroActivoId(m.inscripcionId);
                                                                        setIndiceTicketMiembro(0);
                                                                    }}
                                                                    className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-700"
                                                                >
                                                                    {activo ? "Ticket en visor" : "Ver Ticket"}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setMiembroActivoId(m.inscripcionId);
                                                                        setIndiceTicketMiembro(0);
                                                                        handleEnviarWhatsappMiembro(m);
                                                                    }}
                                                                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-emerald-400"
                                                                >
                                                                    <Send className="h-3 w-3" />
                                                                    WhatsApp
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {miembroActivo && ticketActualMiembro && (
                                            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div>
                                                        <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
                                                            <Ticket className="h-4 w-4 text-amber-400" />
                                                            Ticket de {miembroActivo.participante.nombres}{" "}
                                                            {miembroActivo.participante.apellidos}
                                                        </h3>
                                                        <p className="mt-0.5 text-xs text-slate-400">
                                                            1. Copia la imagen del ticket • 2. Presiona Enviar
                                                            por WhatsApp y pega la imagen (Ctrl+V) en su chat.
                                                        </p>
                                                    </div>

                                                    <span className="rounded-lg bg-slate-950 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
                                                        WhatsApp: {miembroActivo.participante.whatsapp}
                                                    </span>
                                                </div>

                                                {miembroActivo.tickets.length > 1 && (
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-xs font-semibold text-slate-400">
                                                            Tickets de esta persona (
                                                            {miembroActivo.tickets.length}):
                                                        </span>
                                                        {miembroActivo.tickets.map((t, idx) => (
                                                            <button
                                                                key={t.id}
                                                                type="button"
                                                                onClick={() => setIndiceTicketMiembro(idx)}
                                                                style={
                                                                    idx === indiceTicketMiembro
                                                                        ? { backgroundColor: empresa.colorPrimario }
                                                                        : undefined
                                                                }
                                                                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold transition ${idx === indiceTicketMiembro
                                                                    ? "text-slate-950"
                                                                    : "border border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
                                                                    }`}
                                                            >
                                                                {t.codigo}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}

                                                <TicketVisualCard
                                                    ticket={{
                                                        codigo: ticketActualMiembro.codigo,
                                                        codigoBarrasValor:
                                                            ticketActualMiembro.codigoBarrasValor,
                                                        premioTitulo: seleccionada.premio.titulo,
                                                        fechaSorteo: seleccionada.premio.fechaSorteo,
                                                        participanteNombre: `${miembroActivo.participante.nombres} ${miembroActivo.participante.apellidos}`,
                                                        participanteDni: miembroActivo.participante.dni,
                                                    }}
                                                    empresa={empresa}
                                                />

                                                <div className="space-y-3 border-t border-slate-800 pt-4">
                                                    <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-slate-300">
                                                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                                            Mensaje para {miembroActivo.participante.nombres}:
                                                        </p>
                                                        <p className="whitespace-pre-line leading-relaxed">
                                                            {construirMensajeWhatsapp(plantillas.aprobado, {
                                                                nombre: `${miembroActivo.participante.nombres} ${miembroActivo.participante.apellidos}`,
                                                                premio: seleccionada.premio.titulo,
                                                                ticket: miembroActivo.tickets
                                                                    .map((t) => t.codigo)
                                                                    .join(", "),
                                                            })}
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleEnviarWhatsappMiembro(miembroActivo)
                                                        }
                                                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-emerald-400"
                                                    >
                                                        <Send className="h-4 w-4" />
                                                        2. Enviar WhatsApp a{" "}
                                                        {miembroActivo.participante.nombres} (
                                                        {miembroActivo.participante.whatsapp})
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* CASO 3: NO VÁLIDO */}
                                {seleccionada.estado === "NO_VALIDO" && (
                                    <div className="space-y-4 rounded-2xl border border-red-500/30 bg-slate-900/60 p-6">
                                        <div className="flex items-start gap-3">
                                            <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-400" />
                                            <div>
                                                <h3 className="text-base font-extrabold text-white">
                                                    Operación Registrada como No Válida
                                                </h3>
                                                <p className="mt-1 text-xs text-slate-300">
                                                    Motivo registrado:{" "}
                                                    <strong className="text-red-300">
                                                        {seleccionada.motivoRechazo || "No especificado"}
                                                    </strong>
                                                </p>
                                                {seleccionada.validadoPor && (
                                                    <p className="mt-1 text-[11px] text-slate-400">
                                                        Revisado por: {seleccionada.validadoPor.nombre}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-3 border-t border-slate-800 pt-4">
                                            <p className="text-xs text-slate-400">
                                                <strong>Opcional:</strong> Si deseas avisarle al titular{" "}
                                                <strong>{seleccionada.participante.nombres}</strong>{" "}
                                                que su comprobante no es válido para que lo intente
                                                nuevamente:
                                            </p>

                                            <button
                                                type="button"
                                                onClick={handleEnviarWhatsappNoValido}
                                                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25"
                                            >
                                                <MessageCircle className="h-4 w-4" />
                                                Enviar aviso de No Válido al Titular por WhatsApp
                                                (Opcional)
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Visor ampliado del comprobante */}
            {zoomComprobante && seleccionada?.comprobanteUrl && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
                    onClick={() => setZoomComprobante(false)}
                >
                    <button
                        type="button"
                        onClick={() => setZoomComprobante(false)}
                        className="absolute right-5 top-5 rounded-xl bg-slate-900 p-2 text-white hover:bg-slate-800"
                    >
                        <X className="h-6 w-6" />
                    </button>
                    <img
                        src={seleccionada.comprobanteUrl}
                        alt="Comprobante ampliado"
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[90vh] max-w-[92vw] rounded-2xl border border-slate-700 object-contain shadow-2xl"
                    />
                </div>
            )}
        </div>
    );
}