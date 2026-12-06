import "next-auth";
import "next-auth/jwt";

export type RolSistema = "ADMIN" | "ASISTENTE";

export interface PermisosUsuario {
    permValidarPagos: boolean;
    permGestionarPremios: boolean;
    permEditarConfig: boolean;
    permImprimirTickets: boolean;
    permEjecutarSorteo: boolean;
    permGestionarUsuarios: boolean;
    permVerReportes: boolean;
    permGestionarBanners: boolean;
}

declare module "next-auth" {
    interface User extends PermisosUsuario {
        id: string;
        nombre: string;
        email: string;
        rol: RolSistema;
    }

    interface Session {
        user: {
            id: string;
            nombre: string;
            email: string;
            rol: RolSistema;
        } & PermisosUsuario;
    }
}

declare module "next-auth/jwt" {
    interface JWT extends PermisosUsuario {
        id: string;
        nombre: string;
        email: string;
        rol: RolSistema;
    }
}