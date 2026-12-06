import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { prisma } from "@/lib/prisma";
import LoginForm from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
    const config = await prisma.configuracionEmpresa.findUnique({
        where: { id: 1 },
        select: {
            razonSocial: true,
            nombreComercial: true,
            logoPrincipalUrl: true,
            colorPrimario: true,
            colorSecundario: true,
        },
    });

    const colorPrimario = config?.colorPrimario || "#F59E0B";
    const nombreEmpresa =
        config?.nombreComercial || config?.razonSocial || "Panel Administrativo";

    return (
        <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#090d16] px-4 py-10">
            {/* Resplandores decorativos */}
            <div
                className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full opacity-20 blur-3xl"
                style={{ backgroundColor: colorPrimario }}
            />

            <div className="relative z-10 w-full max-w-md">
                <div className="mb-6 flex justify-start">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Volver al inicio
                    </Link>
                </div>

                <div className="rounded-3xl border border-slate-800/90 bg-slate-950/90 p-8 shadow-2xl backdrop-blur-xl">
                    <div className="mb-8 flex flex-col items-center text-center">
                        {config?.logoPrincipalUrl ? (
                            <img
                                src={config.logoPrincipalUrl}
                                alt={nombreEmpresa}
                                className="mb-4 h-16 w-auto max-w-[200px] object-contain"
                            />
                        ) : (
                            <div
                                className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-slate-950 shadow-lg"
                                style={{ backgroundColor: colorPrimario }}
                            >
                                <Shield className="h-7 w-7" />
                            </div>
                        )}

                        <h1 className="text-xl font-bold tracking-tight text-white">
                            {nombreEmpresa}
                        </h1>
                        <p className="mt-1 text-sm text-slate-400">
                            Acceso exclusivo para administradores y asistentes
                        </p>
                    </div>

                    <Suspense
                        fallback={
                            <div className="h-56 animate-pulse rounded-xl bg-slate-900/70" />
                        }
                    >
                        <LoginForm colorPrimario={colorPrimario} />
                    </Suspense>
                </div>
            </div>
        </main>
    );
}