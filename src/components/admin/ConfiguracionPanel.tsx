"use client";

import { useState } from "react";
import { Building2, Sliders, Users } from "lucide-react";
import ConfigEmpresaForm, {
    type ConfiguracionFormData,
} from "@/components/admin/ConfigEmpresaForm";
import UsuariosCrud, {
    type UsuarioItem,
} from "@/components/admin/UsuariosCrud";

interface ConfiguracionPanelProps {
    configuracion: ConfiguracionFormData;
    usuarios: UsuarioItem[];
    usuarioActualId: string;
    puedeEditarConfig: boolean;
    puedeGestionarUsuarios: boolean;
}

type PestanaId = "empresa" | "operacion" | "usuarios";

export default function ConfiguracionPanel({
    configuracion,
    usuarios,
    usuarioActualId,
    puedeEditarConfig,
    puedeGestionarUsuarios,
}: ConfiguracionPanelProps) {
    const pestanaInicial: PestanaId = puedeEditarConfig ? "empresa" : "usuarios";
    const [pestana, setPestana] = useState<PestanaId>(pestanaInicial);

    const todasLasTabs: {
        id: PestanaId;
        label: string;
        icon: typeof Building2;
        visible: boolean;
    }[] = [
            {
                id: "empresa",
                label: "Empresa y Logos",
                icon: Building2,
                visible: puedeEditarConfig,
            },
            {
                id: "operacion",
                label: "Pagos, Mensajes y Módulos",
                icon: Sliders,
                visible: puedeEditarConfig,
            },
            {
                id: "usuarios",
                label: "Usuarios y Permisos",
                icon: Users,
                visible: puedeGestionarUsuarios,
            },
        ];

    const tabs = todasLasTabs.filter((t) => t.visible);

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-white">
                    Configuración del Sistema
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                    Administra los datos de tu empresa, logos, medios de pago, términos,
                    módulos activos y cuentas del personal.
                </p>
            </div>

            {/* Pestañas */}
            <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const activa = pestana === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setPestana(tab.id)}
                            style={
                                activa
                                    ? { backgroundColor: configuracion.colorPrimario }
                                    : undefined
                            }
                            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${activa
                                    ? "text-slate-950 shadow"
                                    : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white"
                                }`}
                        >
                            <Icon className="h-4 w-4" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {pestana === "empresa" && puedeEditarConfig && (
                <ConfigEmpresaForm inicial={configuracion} seccion="empresa" />
            )}

            {pestana === "operacion" && puedeEditarConfig && (
                <ConfigEmpresaForm inicial={configuracion} seccion="operacion" />
            )}

            {pestana === "usuarios" && puedeGestionarUsuarios && (
                <UsuariosCrud
                    usuariosIniciales={usuarios}
                    usuarioActualId={usuarioActualId}
                    colorPrimario={configuracion.colorPrimario}
                />
            )}
        </div>
    );
}