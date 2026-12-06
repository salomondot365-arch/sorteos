"use client";

import { useState, type FormEvent } from "react";
import {
    UserPlus,
    Pencil,
    Trash2,
    Shield,
    UserCheck,
    X,
    Loader2,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";
import type { PermisosUsuario, RolSistema } from "@/types/next-auth";

export interface UsuarioItem extends PermisosUsuario {
    id: string;
    nombre: string;
    email: string;
    rol: RolSistema;
    activo: boolean;
    createdAt: string;
}

interface UsuariosCrudProps {
    usuariosIniciales: UsuarioItem[];
    usuarioActualId: string;
    colorPrimario: string;
}

const LISTA_PERMISOS: {
    clave: keyof PermisosUsuario;
    titulo: string;
    descripcion: string;
}[] = [
        {
            clave: "permValidarPagos",
            titulo: "Validar pagos y enviar WhatsApp",
            descripcion: "Aprobar/rechazar comprobantes y copiar imagen del ticket.",
        },
        {
            clave: "permImprimirTickets",
            titulo: "Listado e impresión A4 de tickets",
            descripcion: "Ver tickets únicos e imprimir hojas A4 (16 por hoja).",
        },
        {
            clave: "permGestionarPremios",
            titulo: "Gestionar premios y referidos",
            descripcion: "Crear, editar o eliminar premios, series y reglas de referidos.",
        },
        {
            clave: "permGestionarBanners",
            titulo: "Gestionar banners PNG animados",
            descripcion: "Subir y ordenar promociones animadas en el inicio.",
        },
        {
            clave: "permEjecutarSorteo",
            titulo: "Ejecutar módulo de sorteo",
            descripcion: "Operar la ruleta/sorteo y registrar ganadores.",
        },
        {
            clave: "permVerReportes",
            titulo: "Ver participantes y reportes",
            descripcion: "Consultar participantes por DNI y metas de referidos.",
        },
        {
            clave: "permEditarConfig",
            titulo: "Editar configuración de empresa",
            descripcion: "Modificar RUC, logos, WhatsApp, pagos y términos.",
        },
        {
            clave: "permGestionarUsuarios",
            titulo: "Administrar usuarios y permisos",
            descripcion: "Crear, editar o eliminar cuentas del panel.",
        },
    ];

interface FormUsuarioState extends PermisosUsuario {
    nombre: string;
    email: string;
    password: string;
    rol: RolSistema;
    activo: boolean;
}

const FORM_VACIO: FormUsuarioState = {
    nombre: "",
    email: "",
    password: "",
    rol: "ASISTENTE",
    activo: true,
    permValidarPagos: true,
    permGestionarPremios: false,
    permEditarConfig: false,
    permImprimirTickets: true,
    permEjecutarSorteo: false,
    permGestionarUsuarios: false,
    permVerReportes: true,
    permGestionarBanners: false,
};

export default function UsuariosCrud({
    usuariosIniciales,
    usuarioActualId,
    colorPrimario,
}: UsuariosCrudProps) {
    const [usuarios, setUsuarios] = useState<UsuarioItem[]>(usuariosIniciales);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [form, setForm] = useState<FormUsuarioState>(FORM_VACIO);
    const [guardando, setGuardando] = useState(false);
    const [eliminandoId, setEliminandoId] = useState<string | null>(null);
    const [feedbackOk, setFeedbackOk] = useState<string | null>(null);
    const [feedbackError, setFeedbackError] = useState<string | null>(null);
    const [errorModal, setErrorModal] = useState<string | null>(null);

    const abrirNuevo = () => {
        setEditandoId(null);
        setForm(FORM_VACIO);
        setErrorModal(null);
        setModalAbierto(true);
    };

    const abrirEditar = (u: UsuarioItem) => {
        setEditandoId(u.id);
        setForm({
            nombre: u.nombre,
            email: u.email,
            password: "",
            rol: u.rol,
            activo: u.activo,
            permValidarPagos: u.permValidarPagos,
            permGestionarPremios: u.permGestionarPremios,
            permEditarConfig: u.permEditarConfig,
            permImprimirTickets: u.permImprimirTickets,
            permEjecutarSorteo: u.permEjecutarSorteo,
            permGestionarUsuarios: u.permGestionarUsuarios,
            permVerReportes: u.permVerReportes,
            permGestionarBanners: u.permGestionarBanners,
        });
        setErrorModal(null);
        setModalAbierto(true);
    };

    const cerrarModal = () => {
        setModalAbierto(false);
        setEditandoId(null);
        setErrorModal(null);
    };

    const handleGuardar = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorModal(null);
        setFeedbackOk(null);
        setFeedbackError(null);
        setGuardando(true);

        try {
            const url = editandoId
                ? `/api/admin/usuarios/${editandoId}`
                : "/api/admin/usuarios";
            const method = editandoId ? "PUT" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
            });

            const data = await res.json();

            if (!res.ok) {
                setErrorModal(data.error || "No se pudo guardar el usuario.");
                setGuardando(false);
                return;
            }

            if (editandoId) {
                setUsuarios((prev) =>
                    prev.map((u) => (u.id === editandoId ? data.usuario : u))
                );
                setFeedbackOk("Usuario actualizado correctamente.");
            } else {
                setUsuarios((prev) => [data.usuario, ...prev]);
                setFeedbackOk("Usuario creado correctamente.");
            }

            cerrarModal();
        } catch {
            setErrorModal("Error de conexión al guardar el usuario.");
        } finally {
            setGuardando(false);
        }
    };

    const handleEliminar = async (u: UsuarioItem) => {
        const confirmado = window.confirm(
            `¿Seguro que deseas eliminar a "${u.nombre}" (${u.email})? Esta acción no se puede deshacer.`
        );
        if (!confirmado) return;

        setFeedbackOk(null);
        setFeedbackError(null);
        setEliminandoId(u.id);

        try {
            const res = await fetch(`/api/admin/usuarios/${u.id}`, {
                method: "DELETE",
            });
            const data = await res.json();

            if (!res.ok) {
                setFeedbackError(data.error || "No se pudo eliminar el usuario.");
                return;
            }

            setUsuarios((prev) => prev.filter((item) => item.id !== u.id));
            setFeedbackOk("Usuario eliminado correctamente.");
        } catch {
            setFeedbackError("Error de conexión al eliminar el usuario.");
        } finally {
            setEliminandoId(null);
        }
    };

    const contarPermisos = (u: UsuarioItem) => {
        if (u.rol === "ADMIN") return LISTA_PERMISOS.length;
        return LISTA_PERMISOS.filter((p) => u[p.clave]).length;
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h2 className="text-base font-bold text-white">
                        Administradores y Asistentes Administrativos
                    </h2>
                    <p className="text-xs text-slate-400">
                        Asigna permisos específicos a cada asistente según sus funciones.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={abrirNuevo}
                    style={{ backgroundColor: colorPrimario }}
                    className="inline-flex items-center gap-2 self-start rounded-xl px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow transition hover:brightness-110"
                >
                    <UserPlus className="h-4 w-4" />
                    Nuevo Usuario
                </button>
            </div>

            {feedbackOk && (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{feedbackOk}</span>
                </div>
            )}

            {feedbackError && (
                <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{feedbackError}</span>
                </div>
            )}

            {/* Tabla de usuarios */}
            <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/50">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                            <tr>
                                <th className="px-5 py-3.5">Usuario</th>
                                <th className="px-5 py-3.5">Rol</th>
                                <th className="px-5 py-3.5">Permisos</th>
                                <th className="px-5 py-3.5">Estado</th>
                                <th className="px-5 py-3.5 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                            {usuarios.map((u) => {
                                const esYo = u.id === usuarioActualId;
                                return (
                                    <tr key={u.id} className="hover:bg-slate-900/70">
                                        <td className="px-5 py-4">
                                            <p className="font-semibold text-white">
                                                {u.nombre}{" "}
                                                {esYo && (
                                                    <span className="ml-1 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-amber-300">
                                                        Tú
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs text-slate-400">{u.email}</p>
                                        </td>

                                        <td className="px-5 py-4">
                                            {u.rol === "ADMIN" ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
                                                    <Shield className="h-3.5 w-3.5" />
                                                    Administrador
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-300">
                                                    <UserCheck className="h-3.5 w-3.5" />
                                                    Asistente Admin.
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span className="text-xs text-slate-300">
                                                {u.rol === "ADMIN"
                                                    ? "Acceso total"
                                                    : `${contarPermisos(u)} de ${LISTA_PERMISOS.length} activos`}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            {u.activo ? (
                                                <span className="inline-flex rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                                                    Activo
                                                </span>
                                            ) : (
                                                <span className="inline-flex rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-semibold text-red-300">
                                                    Inactivo
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => abrirEditar(u)}
                                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                    Editar
                                                </button>

                                                {!esYo && (
                                                    <button
                                                        type="button"
                                                        disabled={eliminandoId === u.id}
                                                        onClick={() => handleEliminar(u)}
                                                        className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                                                    >
                                                        {eliminandoId === u.id ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        )}
                                                        Eliminar
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Crear / Editar usuario */}
            {modalAbierto && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                        onClick={cerrarModal}
                    />

                    <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
                            <h3 className="text-base font-bold text-white">
                                {editandoId ? "Editar Usuario y Permisos" : "Nuevo Usuario"}
                            </h3>
                            <button
                                type="button"
                                onClick={cerrarModal}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleGuardar}
                            className="flex-1 space-y-5 overflow-y-auto p-6"
                        >
                            {errorModal && (
                                <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                                    <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                                    <span>{errorModal}</span>
                                </div>
                            )}

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Nombre completo *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.nombre}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, nombre: e.target.value }))
                                        }
                                        placeholder="Ej: María López"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Correo electrónico *
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={form.email}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, email: e.target.value }))
                                        }
                                        placeholder="asistente@empresa.com"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        {editandoId
                                            ? "Nueva contraseña (dejar vacío para mantener)"
                                            : "Contraseña inicial *"}
                                    </label>
                                    <input
                                        type="password"
                                        required={!editandoId}
                                        minLength={editandoId ? undefined : 6}
                                        value={form.password}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, password: e.target.value }))
                                        }
                                        placeholder="Mínimo 6 caracteres"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">
                                        Rol
                                    </label>
                                    <select
                                        value={form.rol}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                rol: e.target.value as RolSistema,
                                            }))
                                        }
                                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-400"
                                    >
                                        <option value="ASISTENTE">Asistente Administrativo</option>
                                        <option value="ADMIN">Administrador (Acceso Total)</option>
                                    </select>
                                </div>
                            </div>

                            <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-200">
                                <input
                                    type="checkbox"
                                    checked={form.activo}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, activo: e.target.checked }))
                                    }
                                    className="h-4 w-4 accent-amber-400"
                                />
                                Cuenta activa (puede iniciar sesión en el panel)
                            </label>

                            {/* Permisos granulares */}
                            <div className="space-y-3 border-t border-slate-800 pt-4">
                                <div>
                                    <p className="text-sm font-bold text-white">
                                        Permisos Adicionales del Asistente
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        {form.rol === "ADMIN"
                                            ? "El rol Administrador posee todos los permisos habilitados automáticamente."
                                            : "Marca exactamente qué módulos puede operar este asistente."}
                                    </p>
                                </div>

                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {LISTA_PERMISOS.map((permiso) => {
                                        const marcado =
                                            form.rol === "ADMIN" ? true : form[permiso.clave];
                                        return (
                                            <label
                                                key={permiso.clave}
                                                className={`flex items-start gap-3 rounded-2xl border p-3 transition ${marcado
                                                        ? "border-amber-500/40 bg-amber-500/10"
                                                        : "border-slate-800 bg-slate-900/60"
                                                    } ${form.rol === "ADMIN"
                                                        ? "cursor-not-allowed opacity-75"
                                                        : "cursor-pointer"
                                                    }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    disabled={form.rol === "ADMIN"}
                                                    checked={marcado}
                                                    onChange={(e) =>
                                                        setForm((prev) => ({
                                                            ...prev,
                                                            [permiso.clave]: e.target.checked,
                                                        }))
                                                    }
                                                    className="mt-0.5 h-4 w-4 accent-amber-400"
                                                />
                                                <div>
                                                    <p className="text-xs font-bold text-white">
                                                        {permiso.titulo}
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                                        {permiso.descripcion}
                                                    </p>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
                                <button
                                    type="button"
                                    onClick={cerrarModal}
                                    className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardando}
                                    style={{ backgroundColor: colorPrimario }}
                                    className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
                                >
                                    {guardando ? (
                                        <>
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            Guardando...
                                        </>
                                    ) : editandoId ? (
                                        "Guardar Cambios"
                                    ) : (
                                        "Crear Usuario"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}