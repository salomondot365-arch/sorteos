"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
    Save,
    Loader2,
    Plus,
    Trash2,
    CheckCircle2,
    AlertCircle,
    Building2,
    CreditCard,
    MessageSquare,
    Sparkles,
    FileText,
    Share2,
} from "lucide-react";
import SubirImagenControl from "@/components/admin/SubirImagenControl";

export interface MetodoPagoItem {
    id: string;
    nombre: string;
    titular: string;
    numero: string;
    instrucciones: string;
    qrUrl: string | null;
    qrPath: string | null;
    activo: boolean;
}

export interface RedSocialConfigItem {
    id: string;
    nombre: string;
    url: string;
}

export interface ConfiguracionFormData {
    ruc: string;
    razonSocial: string;
    nombreComercial: string;
    slogan: string;
    logoPrincipalUrl: string | null;
    logoPrincipalPath: string | null;
    logoTicketUrl: string | null;
    logoTicketPath: string | null;
    faviconUrl: string | null;
    faviconPath: string | null;
    whatsappNumero: string;
    colorPrimario: string;
    colorSecundario: string;
    terminosGenerales: string;
    textoPiePagina: string;
    moduloSorteoActivo: boolean;
    escaneoFintaActivo: boolean;
    escaneoFintaProbabilidad: number;
    plantillaMsgAprobado: string;
    plantillaMsgGratis: string;
    plantillaMsgNoValido: string;
    plantillaMsgReferidoMeta: string;
    metodosPago: MetodoPagoItem[];
    redesSociales: RedSocialConfigItem[];
}

interface ConfigEmpresaFormProps {
    inicial: ConfiguracionFormData;
    seccion: "empresa" | "operacion";
}

export default function ConfigEmpresaForm({
    inicial,
    seccion,
}: ConfigEmpresaFormProps) {
    const router = useRouter();
    const [form, setForm] = useState<ConfiguracionFormData>(inicial);
    const [guardando, setGuardando] = useState(false);
    const [mensajeOk, setMensajeOk] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const actualizarCampo = <K extends keyof ConfiguracionFormData>(
        campo: K,
        valor: ConfiguracionFormData[K]
    ) => {
        setForm((prev) => ({ ...prev, [campo]: valor }));
    };

    const agregarMetodoPago = () => {
        setForm((prev) => ({
            ...prev,
            metodosPago: [
                ...prev.metodosPago,
                {
                    id: `mp-${Date.now()}`,
                    nombre: "Yape",
                    titular: "",
                    numero: "",
                    instrucciones: "",
                    qrUrl: null,
                    qrPath: null,
                    activo: true,
                },
            ],
        }));
    };

    const actualizarMetodoPago = (
        id: string,
        cambios: Partial<MetodoPagoItem>
    ) => {
        setForm((prev) => ({
            ...prev,
            metodosPago: prev.metodosPago.map((item) =>
                item.id === id ? { ...item, ...cambios } : item
            ),
        }));
    };

    const eliminarMetodoPago = (id: string) => {
        setForm((prev) => ({
            ...prev,
            metodosPago: prev.metodosPago.filter((item) => item.id !== id),
        }));
    };

    const agregarRedSocial = () => {
        setForm((prev) => ({
            ...prev,
            redesSociales: [
                ...prev.redesSociales,
                { id: `rs-${Date.now()}`, nombre: "Facebook", url: "https://" },
            ],
        }));
    };

    const actualizarRedSocial = (
        id: string,
        cambios: Partial<RedSocialConfigItem>
    ) => {
        setForm((prev) => ({
            ...prev,
            redesSociales: prev.redesSociales.map((item) =>
                item.id === id ? { ...item, ...cambios } : item
            ),
        }));
    };

    const eliminarRedSocial = (id: string) => {
        setForm((prev) => ({
            ...prev,
            redesSociales: prev.redesSociales.filter((item) => item.id !== id),
        }));
    };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setMensajeOk(null);
        setError(null);
        setGuardando(true);

        try {
            const res = await fetch("/api/admin/configuracion", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "No se pudo guardar la configuración.");
                setGuardando(false);
                return;
            }

            setMensajeOk("Cambios guardados y aplicados en el sitio.");
            router.refresh();
        } catch {
            setError("Error de conexión al guardar.");
        } finally {
            setGuardando(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {mensajeOk && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    <span>{mensajeOk}</span>
                </div>
            )}

            {error && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
                    <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
                    <span>{error}</span>
                </div>
            )}

            {seccion === "empresa" && (
                <>
                    {/* Datos fiscales y contacto */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 space-y-5">
                        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
                            <Building2 className="h-5 w-5 text-amber-400" />
                            <h2 className="text-base font-bold text-white">
                                Identidad de la Empresa
                            </h2>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    RUC
                                </label>
                                <input
                                    type="text"
                                    value={form.ruc}
                                    onChange={(e) => actualizarCampo("ruc", e.target.value)}
                                    placeholder="20123456789"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Razón Social *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.razonSocial}
                                    onChange={(e) =>
                                        actualizarCampo("razonSocial", e.target.value)
                                    }
                                    placeholder="MI EMPRESA S.A.C."
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Nombre Comercial (visible en encabezado)
                                </label>
                                <input
                                    type="text"
                                    value={form.nombreComercial}
                                    onChange={(e) =>
                                        actualizarCampo("nombreComercial", e.target.value)
                                    }
                                    placeholder="Premios Express"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    WhatsApp oficial (con código de país, ej: 51999888777)
                                </label>
                                <input
                                    type="text"
                                    value={form.whatsappNumero}
                                    onChange={(e) =>
                                        actualizarCampo("whatsappNumero", e.target.value)
                                    }
                                    placeholder="51987654321"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5 md:col-span-2">
                                <label className="text-xs font-semibold text-slate-300">
                                    Slogan o frase principal
                                </label>
                                <input
                                    type="text"
                                    value={form.slogan}
                                    onChange={(e) => actualizarCampo("slogan", e.target.value)}
                                    placeholder="Participa fácil, seguro y gana al instante"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Color Primario de Marca
                                </label>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        value={form.colorPrimario}
                                        onChange={(e) =>
                                            actualizarCampo("colorPrimario", e.target.value)
                                        }
                                        className="h-10 w-14 cursor-pointer rounded-lg border border-slate-700 bg-slate-950 p-1"
                                    />
                                    <input
                                        type="text"
                                        value={form.colorPrimario}
                                        onChange={(e) =>
                                            actualizarCampo("colorPrimario", e.target.value)
                                        }
                                        className="w-32 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Color Secundario
                                </label>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        value={form.colorSecundario}
                                        onChange={(e) =>
                                            actualizarCampo("colorSecundario", e.target.value)
                                        }
                                        className="h-10 w-14 cursor-pointer rounded-lg border border-slate-700 bg-slate-950 p-1"
                                    />
                                    <input
                                        type="text"
                                        value={form.colorSecundario}
                                        onChange={(e) =>
                                            actualizarCampo("colorSecundario", e.target.value)
                                        }
                                        className="w-32 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5 md:col-span-2">
                                <label className="text-xs font-semibold text-slate-300">
                                    Texto del pie de página
                                </label>
                                <input
                                    type="text"
                                    value={form.textoPiePagina}
                                    onChange={(e) =>
                                        actualizarCampo("textoPiePagina", e.target.value)
                                    }
                                    placeholder="Todos los derechos reservados."
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Logos optimizados en Supabase Storage */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
                        <h2 className="border-b border-slate-800 pb-3 text-base font-bold text-white">
                            Logos e Identidad Visual (Compresión automática a KB)
                        </h2>

                        <div className="grid gap-4 lg:grid-cols-3">
                            <SubirImagenControl
                                etiqueta="Logo Principal"
                                descripcion="Cabecera web, login y pie de página (PNG limpio recomendado)."
                                carpeta="branding"
                                prefijo="logo-principal"
                                url={form.logoPrincipalUrl}
                                path={form.logoPrincipalPath}
                                onChange={({ url, path }) => {
                                    actualizarCampo("logoPrincipalUrl", url);
                                    actualizarCampo("logoPrincipalPath", path);
                                }}
                            />

                            <SubirImagenControl
                                etiqueta="Logo para Tickets"
                                descripcion="Aparece al costado del ticket A4 y de la imagen para WhatsApp."
                                carpeta="branding"
                                prefijo="logo-ticket"
                                url={form.logoTicketUrl}
                                path={form.logoTicketPath}
                                onChange={({ url, path }) => {
                                    actualizarCampo("logoTicketUrl", url);
                                    actualizarCampo("logoTicketPath", path);
                                }}
                            />

                            <SubirImagenControl
                                etiqueta="Favicon"
                                descripcion="Ícono cuadrado pequeño en la pestaña del navegador."
                                carpeta="branding"
                                prefijo="favicon"
                                url={form.faviconUrl}
                                path={form.faviconPath}
                                onChange={({ url, path }) => {
                                    actualizarCampo("faviconUrl", url);
                                    actualizarCampo("faviconPath", path);
                                }}
                            />
                        </div>
                    </div>

                    {/* Redes sociales */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-2.5">
                                <Share2 className="h-5 w-5 text-amber-400" />
                                <h2 className="text-base font-bold text-white">
                                    Redes Sociales
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={agregarRedSocial}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Agregar red
                            </button>
                        </div>

                        {form.redesSociales.length === 0 ? (
                            <p className="text-xs text-slate-500">
                                No hay redes agregadas todavía.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {form.redesSociales.map((red) => (
                                    <div
                                        key={red.id}
                                        className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-12"
                                    >
                                        <input
                                            type="text"
                                            value={red.nombre}
                                            onChange={(e) =>
                                                actualizarRedSocial(red.id, { nombre: e.target.value })
                                            }
                                            placeholder="Facebook / TikTok / Instagram"
                                            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white sm:col-span-4"
                                        />
                                        <input
                                            type="url"
                                            value={red.url}
                                            onChange={(e) =>
                                                actualizarRedSocial(red.id, { url: e.target.value })
                                            }
                                            placeholder="https://facebook.com/tuempresa"
                                            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white sm:col-span-7"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => eliminarRedSocial(red.id)}
                                            className="flex items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-red-300 hover:bg-red-500/20 sm:col-span-1"
                                            aria-label="Eliminar red social"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}

            {seccion === "operacion" && (
                <>
                    {/* Módulos opcionales y seguridad de escaneo */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 space-y-5">
                        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
                            <Sparkles className="h-5 w-5 text-amber-400" />
                            <h2 className="text-base font-bold text-white">
                                Módulos Opcionales y Seguridad de Comprobantes
                            </h2>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                                <div>
                                    <p className="text-sm font-bold text-white">
                                        Módulo de Sorteo en Vivo
                                    </p>
                                    <p className="mt-1 text-xs text-slate-400">
                                        Activa o desactiva el módulo vistoso para realizar sorteos
                                        en pantalla con los tickets aprobados.
                                    </p>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={form.moduloSorteoActivo}
                                    onChange={(e) =>
                                        actualizarCampo("moduloSorteoActivo", e.target.checked)
                                    }
                                    className="mt-1 h-5 w-5 accent-amber-400"
                                />
                            </label>

                            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                                <label className="flex cursor-pointer items-start justify-between gap-4">
                                    <div>
                                        <p className="text-sm font-bold text-white">
                                            Escaneo visual aleatorio por seguridad
                                        </p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            Muestra una animación de escaneo al subir la captura y
                                            aleatoriamente solicita reenviarla para disuadir fraudes.
                                        </p>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={form.escaneoFintaActivo}
                                        onChange={(e) =>
                                            actualizarCampo("escaneoFintaActivo", e.target.checked)
                                        }
                                        className="mt-1 h-5 w-5 accent-amber-400"
                                    />
                                </label>

                                {form.escaneoFintaActivo && (
                                    <div className="space-y-1 border-t border-slate-800 pt-3">
                                        <div className="flex justify-between text-xs">
                                            <span className="text-slate-300">
                                                Probabilidad de pedir segundo envío
                                            </span>
                                            <span className="font-bold text-amber-400">
                                                {form.escaneoFintaProbabilidad}%
                                            </span>
                                        </div>
                                        <input
                                            type="range"
                                            min={0}
                                            max={100}
                                            step={5}
                                            value={form.escaneoFintaProbabilidad}
                                            onChange={(e) =>
                                                actualizarCampo(
                                                    "escaneoFintaProbabilidad",
                                                    Number(e.target.value)
                                                )
                                            }
                                            className="w-full accent-amber-400"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Métodos de pago y QR */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div className="flex items-center gap-2.5">
                                <CreditCard className="h-5 w-5 text-amber-400" />
                                <h2 className="text-base font-bold text-white">
                                    Cuentas y Métodos de Pago (Yape, Plin, Bancos, QR)
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={agregarMetodoPago}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Agregar método
                            </button>
                        </div>

                        {form.metodosPago.length === 0 ? (
                            <p className="text-xs text-slate-500">
                                Agrega tus cuentas de Yape, Plin o bancos para que se muestren
                                en los premios de pago.
                            </p>
                        ) : (
                            <div className="space-y-4">
                                {form.metodosPago.map((mp) => (
                                    <div
                                        key={mp.id}
                                        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
                                                <input
                                                    type="checkbox"
                                                    checked={mp.activo}
                                                    onChange={(e) =>
                                                        actualizarMetodoPago(mp.id, {
                                                            activo: e.target.checked,
                                                        })
                                                    }
                                                    className="h-4 w-4 accent-amber-400"
                                                />
                                                Visible para clientes
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => eliminarMetodoPago(mp.id)}
                                                className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                Eliminar
                                            </button>
                                        </div>

                                        <div className="grid gap-3 md:grid-cols-3">
                                            <input
                                                type="text"
                                                value={mp.nombre}
                                                onChange={(e) =>
                                                    actualizarMetodoPago(mp.id, {
                                                        nombre: e.target.value,
                                                    })
                                                }
                                                placeholder="Ej: Yape / Plin / BCP"
                                                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                                            />
                                            <input
                                                type="text"
                                                value={mp.titular}
                                                onChange={(e) =>
                                                    actualizarMetodoPago(mp.id, {
                                                        titular: e.target.value,
                                                    })
                                                }
                                                placeholder="Nombre del titular"
                                                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                                            />
                                            <input
                                                type="text"
                                                value={mp.numero}
                                                onChange={(e) =>
                                                    actualizarMetodoPago(mp.id, {
                                                        numero: e.target.value,
                                                    })
                                                }
                                                placeholder="Número o CCI"
                                                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                                            />
                                        </div>

                                        <input
                                            type="text"
                                            value={mp.instrucciones}
                                            onChange={(e) =>
                                                actualizarMetodoPago(mp.id, {
                                                    instrucciones: e.target.value,
                                                })
                                            }
                                            placeholder="Instrucción opcional (Ej: Enviar captura con número de operación visible)"
                                            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                                        />

                                        <SubirImagenControl
                                            etiqueta="Código QR (opcional)"
                                            carpeta="pagos"
                                            prefijo="qr-pago"
                                            url={mp.qrUrl}
                                            path={mp.qrPath}
                                            compacto
                                            onChange={({ url, path }) =>
                                                actualizarMetodoPago(mp.id, {
                                                    qrUrl: url,
                                                    qrPath: path,
                                                })
                                            }
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Plantillas de mensajes WhatsApp */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
                        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
                            <MessageSquare className="h-5 w-5 text-emerald-400" />
                            <h2 className="text-base font-bold text-white">
                                Plantillas de Mensajes para WhatsApp
                            </h2>
                        </div>

                        <p className="text-xs text-slate-400">
                            Variables disponibles:{" "}
                            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">
                                {"{NOMBRE}"}
                            </code>{" "}
                            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">
                                {"{PREMIO}"}
                            </code>{" "}
                            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">
                                {"{TICKET}"}
                            </code>{" "}
                            <code className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">
                                {"{PREMIO_REFERIDO}"}
                            </code>
                        </p>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Mensaje al aprobar pago y enviar ticket
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.plantillaMsgAprobado}
                                    onChange={(e) =>
                                        actualizarCampo("plantillaMsgAprobado", e.target.value)
                                    }
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Mensaje para inscripción gratuita
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.plantillaMsgGratis}
                                    onChange={(e) =>
                                        actualizarCampo("plantillaMsgGratis", e.target.value)
                                    }
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Mensaje opcional cuando el comprobante NO es válido
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.plantillaMsgNoValido}
                                    onChange={(e) =>
                                        actualizarCampo("plantillaMsgNoValido", e.target.value)
                                    }
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white outline-none focus:border-amber-400"
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">
                                    Mensaje al completar meta de referidos
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.plantillaMsgReferidoMeta}
                                    onChange={(e) =>
                                        actualizarCampo("plantillaMsgReferidoMeta", e.target.value)
                                    }
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white outline-none focus:border-amber-400"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Términos y condiciones generales */}
                    <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-6 space-y-3">
                        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
                            <FileText className="h-5 w-5 text-amber-400" />
                            <h2 className="text-base font-bold text-white">
                                Términos y Condiciones Generales
                            </h2>
                        </div>

                        <textarea
                            rows={8}
                            value={form.terminosGenerales}
                            onChange={(e) =>
                                actualizarCampo("terminosGenerales", e.target.value)
                            }
                            placeholder="Escribe aquí las bases y condiciones generales aplicables a todos los sorteos..."
                            className="w-full rounded-2xl border border-slate-700 bg-slate-950 p-4 text-sm text-white outline-none focus:border-amber-400"
                        />
                    </div>
                </>
            )}

            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={guardando}
                    style={{ backgroundColor: form.colorPrimario }}
                    className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-60"
                >
                    {guardando ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Guardando cambios...
                        </>
                    ) : (
                        <>
                            <Save className="h-4 w-4" />
                            Guardar Configuración
                        </>
                    )}
                </button>
            </div>
        </form>
    );
}