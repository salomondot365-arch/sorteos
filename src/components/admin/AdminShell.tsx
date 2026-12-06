"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
    LayoutDashboard,
    Settings,
    Gift,
    Image as ImageIcon,
    CheckCircle2,
    Printer,
    Sparkles,
    Users,
    LogOut,
    Menu,
    X,
    ExternalLink,
    Shield,
} from "lucide-react";
import type { PermisosUsuario, RolSistema } from "@/types/next-auth";

interface AdminShellProps {
    children: ReactNode;
    usuario: {
        id: string;
        nombre: string;
        email: string;
        rol: RolSistema;
    } & PermisosUsuario;
    empresa: {
        nombreComercial: string;
        logoPrincipalUrl: string | null;
        colorPrimario: string;
        moduloSorteoActivo: boolean;
    };
}

interface NavItem {
    href: string;
    label: string;
    icon: typeof LayoutDashboard;
    visible: boolean;
}

export default function AdminShell({
    children,
    usuario,
    empresa,
}: AdminShellProps) {
    const pathname = usePathname();
    const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

    const esAdmin = usuario.rol === "ADMIN";

    const navItems: NavItem[] = [
        {
            href: "/admin",
            label: "Resumen",
            icon: LayoutDashboard,
            visible: true,
        },
        {
            href: "/admin/validaciones",
            label: "Validar Pagos",
            icon: CheckCircle2,
            visible: esAdmin || usuario.permValidarPagos,
        },
        {
            href: "/admin/tickets",
            label: "Tickets e Impresión A4",
            icon: Printer,
            visible: esAdmin || usuario.permImprimirTickets,
        },
        {
            href: "/admin/premios",
            label: "Premios y Referidos",
            icon: Gift,
            visible: esAdmin || usuario.permGestionarPremios,
        },
        {
            href: "/admin/banners",
            label: "Banners PNG",
            icon: ImageIcon,
            visible: esAdmin || usuario.permGestionarBanners,
        },
        {
            href: "/admin/sorteo",
            label: "Módulo de Sorteo",
            icon: Sparkles,
            visible:
                empresa.moduloSorteoActivo &&
                (esAdmin || usuario.permEjecutarSorteo),
        },
        {
            href: "/admin/participantes",
            label: "Participantes",
            icon: Users,
            visible: esAdmin || usuario.permVerReportes,
        },
        {
            href: "/admin/configuracion",
            label: "Configuración y Usuarios",
            icon: Settings,
            visible:
                esAdmin || usuario.permEditarConfig || usuario.permGestionarUsuarios,
        },
    ].filter((item) => item.visible);

    const esActivo = (href: string) => {
        if (href === "/admin") return pathname === "/admin";
        return pathname.startsWith(href);
    };

    const renderNav = () => (
        <div className="flex h-full flex-col">
            {/* Encabezado */}
            <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-5">
                {empresa.logoPrincipalUrl ? (
                    <img
                        src={empresa.logoPrincipalUrl}
                        alt={empresa.nombreComercial}
                        className="h-9 w-auto max-w-[130px] object-contain"
                    />
                ) : (
                    <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-950"
                        style={{ backgroundColor: empresa.colorPrimario }}
                    >
                        <Shield className="h-5 w-5" />
                    </div>
                )}
                <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                        {empresa.nombreComercial}
                    </p>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                        {usuario.rol === "ADMIN" ? "Administrador" : "Asistente Admin."}
                    </p>
                </div>
            </div>

            {/* Enlaces */}
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = esActivo(item.href);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenuMovilAbierto(false)}
                            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${active
                                    ? "bg-slate-800/90 text-white shadow-sm"
                                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                                }`}
                            style={
                                active
                                    ? {
                                        borderLeft: `3px solid ${empresa.colorPrimario}`,
                                    }
                                    : undefined
                            }
                        >
                            <Icon
                                className="h-4 w-4 shrink-0"
                                style={active ? { color: empresa.colorPrimario } : undefined}
                            />
                            <span className="truncate">{item.label}</span>
                        </Link>
                    );
                })}
            </nav>

            {/* Pie del sidebar */}
            <div className="space-y-2 border-t border-slate-800/80 p-3">
                <Link
                    href="/"
                    target="_blank"
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
                >
                    <span>Ver sitio público</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                </Link>

                <div className="rounded-xl bg-slate-900/50 px-3.5 py-2.5">
                    <p className="truncate text-xs font-semibold text-white">
                        {usuario.nombre}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">{usuario.email}</p>
                </div>

                <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/admin/login" })}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
                >
                    <LogOut className="h-3.5 w-3.5" />
                    Cerrar sesión
                </button>
            </div>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-[#090d16] text-slate-100">
            {/* Sidebar escritorio */}
            <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-slate-950/90 lg:block">
                <div className="sticky top-0 h-screen">{renderNav()}</div>
            </aside>

            {/* Drawer móvil */}
            {menuMovilAbierto && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
                        onClick={() => setMenuMovilAbierto(false)}
                    />
                    <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-800 bg-slate-950">
                        <button
                            type="button"
                            onClick={() => setMenuMovilAbierto(false)}
                            className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                            aria-label="Cerrar menú"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        {renderNav()}
                    </aside>
                </div>
            )}

            {/* Contenido principal */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/85 px-4 py-3 backdrop-blur-md lg:hidden">
                    <button
                        type="button"
                        onClick={() => setMenuMovilAbierto(true)}
                        className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-200"
                        aria-label="Abrir menú"
                    >
                        <Menu className="h-5 w-5" />
                    </button>
                    <span className="truncate text-sm font-bold text-white">
                        {empresa.nombreComercial}
                    </span>
                    <div className="w-9" />
                </header>

                <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
            </div>
        </div>
    );
}