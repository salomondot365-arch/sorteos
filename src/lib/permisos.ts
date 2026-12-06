import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { PermisosUsuario, RolSistema } from "@/types/next-auth";

export type ClavePermiso = keyof PermisosUsuario;

export interface UsuarioAutenticado extends PermisosUsuario {
    id: string;
    nombre: string;
    email: string;
    rol: RolSistema;
    activo: boolean;
}

/**
 * Obtiene el usuario autenticado directamente desde la base de datos
 * para que cambios de permisos o desactivación apliquen en tiempo real.
 */
export async function obtenerUsuarioActual(): Promise<UsuarioAutenticado | null> {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return null;

    const usuario = await prisma.usuario.findUnique({
        where: { id: session.user.id },
        select: {
            id: true,
            nombre: true,
            email: true,
            rol: true,
            activo: true,
            permValidarPagos: true,
            permGestionarPremios: true,
            permEditarConfig: true,
            permImprimirTickets: true,
            permEjecutarSorteo: true,
            permGestionarUsuarios: true,
            permVerReportes: true,
            permGestionarBanners: true,
        },
    });

    if (!usuario || !usuario.activo) return null;

    const esAdmin = usuario.rol === "ADMIN";

    return {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol as RolSistema,
        activo: usuario.activo,
        permValidarPagos: esAdmin ? true : usuario.permValidarPagos,
        permGestionarPremios: esAdmin ? true : usuario.permGestionarPremios,
        permEditarConfig: esAdmin ? true : usuario.permEditarConfig,
        permImprimirTickets: esAdmin ? true : usuario.permImprimirTickets,
        permEjecutarSorteo: esAdmin ? true : usuario.permEjecutarSorteo,
        permGestionarUsuarios: esAdmin ? true : usuario.permGestionarUsuarios,
        permVerReportes: esAdmin ? true : usuario.permVerReportes,
        permGestionarBanners: esAdmin ? true : usuario.permGestionarBanners,
    };
}

export function tienePermiso(
    usuario: UsuarioAutenticado | null,
    permiso: ClavePermiso
): boolean {
    if (!usuario) return false;
    if (usuario.rol === "ADMIN") return true;
    return Boolean(usuario[permiso]);
}

export function tieneAlgunPermiso(
    usuario: UsuarioAutenticado | null,
    permisos: ClavePermiso[]
): boolean {
    if (!usuario) return false;
    if (usuario.rol === "ADMIN") return true;
    return permisos.some((p) => Boolean(usuario[p]));
}