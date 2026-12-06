import Link from "next/link";
import { getServerSession } from "next-auth";
import {
    Gift,
    CheckCircle2,
    Ticket,
    Users,
    Settings,
    ArrowRight,
    Clock,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
    const session = await getServerSession(authOptions);

    const [
        premiosActivos,
        pendientesValidacion,
        ticketsEmitidos,
        totalParticipantes,
        config,
    ] = await Promise.all([
        prisma.premio.count({ where: { estado: "ACTIVO" } }),
        prisma.inscripcion.count({ where: { estado: "PENDIENTE" } }),
        prisma.ticket.count({ where: { anulado: false } }),
        prisma.participante.count(),
        prisma.configuracionEmpresa.findUnique({
            where: { id: 1 },
            select: {
                ruc: true,
                razonSocial: true,
                logoPrincipalUrl: true,
                whatsappNumero: true,
                colorPrimario: true,
            },
        }),
    ]);

    const colorPrimario = config?.colorPrimario || "#F59E0B";
    const faltaConfigurar =
        !config?.ruc || !config?.whatsappNumero || !config?.logoPrincipalUrl;

    const tarjetas = [
        {
            titulo: "Premios activos",
            valor: premiosActivos,
            icon: Gift,
            detalle: "Publicados en el inicio",
        },
        {
            titulo: "Pagos por validar",
            valor: pendientesValidacion,
            icon: Clock,
            detalle: "Esperando revisión",
        },
        {
            titulo: "Tickets únicos",
            valor: ticketsEmitidos,
            icon: Ticket,
            detalle: "Emitidos vigentes",
        },
        {
            titulo: "Participantes",
            valor: totalParticipantes,
            icon: Users,
            detalle: "Registrados por DNI",
        },
    ];

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white">
                        Hola, {session?.user.nombre}
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Bienvenido al panel administrativo de{" "}
                        <span className="font-medium text-slate-200">
                            {config?.razonSocial || "tu empresa"}
                        </span>
                        .
                    </p>
                </div>

                <Link
                    href="/admin/configuracion"
                    style={{ backgroundColor: colorPrimario }}
                    className="inline-flex items-center gap-2 self-start rounded-xl px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110"
                >
                    <Settings className="h-4 w-4" />
                    Ir a Configuración
                </Link>
            </div>

            {faltaConfigurar && (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="text-sm font-bold text-amber-300">
                            Completa la configuración inicial de tu empresa
                        </h2>
                        <p className="mt-1 text-xs text-amber-100/80">
                            Aún faltan datos clave (RUC, logo o número de WhatsApp). Todo lo
                            que configures se reflejará automáticamente en la página de
                            inicio.
                        </p>
                    </div>
                    <Link
                        href="/admin/configuracion"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                    >
                        Configurar ahora
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            )}

            {/* Métricas principales */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {tarjetas.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div
                            key={card.titulo}
                            className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-400">
                                    {card.titulo}
                                </span>
                                <div
                                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800"
                                    style={{ color: colorPrimario }}
                                >
                                    <Icon className="h-4 w-4" />
                                </div>
                            </div>
                            <p className="mt-3 text-3xl font-extrabold text-white">
                                {card.valor}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">{card.detalle}</p>
                        </div>
                    );
                })}
            </div>

            {/* Accesos rápidos */}
            <div className="grid gap-4 md:grid-cols-2">
                <Link
                    href="/admin/configuracion"
                    className="group flex items-center justify-between rounded-2xl border border-slate-800/80 bg-slate-900/50 p-5 transition hover:border-slate-700 hover:bg-slate-900"
                >
                    <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-amber-400">
                            <Settings className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-white">
                                Configuración y Usuarios
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-400">
                                RUC, razón social, logos, WhatsApp, términos y permisos de
                                asistentes.
                            </p>
                        </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-1 group-hover:text-white" />
                </Link>

                <Link
                    href="/admin/validaciones"
                    className="group flex items-center justify-between rounded-2xl border border-slate-800/80 bg-slate-900/50 p-5 transition hover:border-slate-700 hover:bg-slate-900"
                >
                    <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-emerald-400">
                            <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-white">
                                Validar Comprobantes
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-400">
                                Aprueba pagos, genera tickets con código de barras y envía por
                                WhatsApp.
                            </p>
                        </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-1 group-hover:text-white" />
                </Link>
            </div>
        </div>
    );
}