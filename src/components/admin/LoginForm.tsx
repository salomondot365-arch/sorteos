"use client";

import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    Eye,
    EyeOff,
    Lock,
    Mail,
    Loader2,
    AlertCircle,
    ShieldCheck,
} from "lucide-react";

interface LoginFormProps {
    colorPrimario: string;
}

export default function LoginForm({ colorPrimario }: LoginFormProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get("callbackUrl") || "/admin";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        if (!email.trim() || !password) {
            setError("Completa tu correo electrónico y contraseña.");
            return;
        }

        setCargando(true);

        try {
            const resultado = await signIn("credentials", {
                email: email.trim().toLowerCase(),
                password,
                redirect: false,
            });

            if (resultado?.error) {
                setError(resultado.error);
                setCargando(false);
                return;
            }

            router.push(callbackUrl);
            router.refresh();
        } catch {
            setError("Ocurrió un error al intentar iniciar sesión. Intenta nuevamente.");
            setCargando(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 text-sm text-red-200">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                    <span>{error}</span>
                </div>
            )}

            <div className="space-y-1.5">
                <label
                    htmlFor="email"
                    className="block text-sm font-medium text-slate-300"
                >
                    Correo electrónico
                </label>
                <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@empresa.com"
                        className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <label
                    htmlFor="password"
                    className="block text-sm font-medium text-slate-300"
                >
                    Contraseña
                </label>
                <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        id="password"
                        type={mostrarPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 py-3 pl-10 pr-11 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                    />
                    <button
                        type="button"
                        onClick={() => setMostrarPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-white"
                        aria-label="Mostrar u ocultar contraseña"
                    >
                        {mostrarPassword ? (
                            <EyeOff className="h-4 w-4" />
                        ) : (
                            <Eye className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </div>

            <button
                type="submit"
                disabled={cargando}
                style={{ backgroundColor: colorPrimario }}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {cargando ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verificando acceso...
                    </>
                ) : (
                    <>
                        <ShieldCheck className="h-4 w-4" />
                        Ingresar al Panel
                    </>
                )}
            </button>
        </form>
    );
}