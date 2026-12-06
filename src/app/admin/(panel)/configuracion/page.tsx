import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import ConfiguracionPanel from "@/components/admin/ConfiguracionPanel";
import type {
    ConfiguracionFormData,
    MetodoPagoItem,
    RedSocialConfigItem,
} from "@/components/admin/ConfigEmpresaForm";
import type { UsuarioItem } from "@/components/admin/UsuariosCrud";
import type { RolSistema } from "@/types/next-auth";

export const dynamic = "force-dynamic";

function normalizarMetodosPago(raw: unknown): MetodoPagoItem[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter(
            (item): item is Record<string, unknown> =>
                typeof item === "object" && item !== null
        )
        .map((item, idx) => ({
            id: typeof item.id === "string" ? item.id : `mp-${idx}`,
            nombre: typeof item.nombre === "string" ? item.nombre : "",
            titular: typeof item.titular === "string" ? item.titular : "",
            numero: typeof item.numero === "string" ? item.numero : "",
            instrucciones:
                typeof item.instrucciones === "string" ? item.instrucciones : "",
            qrUrl: typeof item.qrUrl === "string" ? item.qrUrl : null,
            qrPath: typeof item.qrPath === "string" ? item.qrPath : null,
            activo: typeof item.activo === "boolean" ? item.activo : true,
        }));
}

function normalizarRedes(raw: unknown): RedSocialConfigItem[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter(
            (item): item is Record<string, unknown> =>
                typeof item === "object" && item !== null
        )
        .map((item, idx) => ({
            id: typeof item.id === "string" ? item.id : `rs-${idx}`,
            nombre: typeof item.nombre === "string" ? item.nombre : "",
            url: typeof item.url === "string" ? item.url : "",
        }));
}

export default async function AdminConfiguracionPage() {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
        redirect("/admin/login");
    }

    const puedeEditarConfig = tienePermiso(usuario, "permEditarConfig");
    const puedeGestionarUsuarios = tienePermiso(usuario, "permGestionarUsuarios");

    if (!puedeEditarConfig && !puedeGestionarUsuarios) {
        redirect("/admin");
    }

    const [configDb, usuariosDb] = await Promise.all([
        prisma.configuracionEmpresa.upsert({
            where: { id: 1 },
            update: {},
            create: { id: 1 },
        }),
        puedeGestionarUsuarios
            ? prisma.usuario.findMany({
                orderBy: [{ rol: "asc" }, { createdAt: "desc" }],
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
                    createdAt: true,
                },
            })
            : Promise.resolve([]),
    ]);

    const configuracion: ConfiguracionFormData = {
        ruc: configDb.ruc,
        razonSocial: configDb.razonSocial,
        nombreComercial: configDb.nombreComercial || "",
        slogan: configDb.slogan || "",
        logoPrincipalUrl: configDb.logoPrincipalUrl,
        logoPrincipalPath: configDb.logoPrincipalPath,
        logoTicketUrl: configDb.logoTicketUrl,
        logoTicketPath: configDb.logoTicketPath,
        faviconUrl: configDb.faviconUrl,
        faviconPath: configDb.faviconPath,
        whatsappNumero: configDb.whatsappNumero,
        colorPrimario: configDb.colorPrimario,
        colorSecundario: configDb.colorSecundario,
        terminosGenerales: configDb.terminosGenerales,
        textoPiePagina: configDb.textoPiePagina || "",
        moduloSorteoActivo: configDb.moduloSorteoActivo,
        escaneoFintaActivo: configDb.escaneoFintaActivo,
        escaneoFintaProbabilidad: configDb.escaneoFintaProbabilidad,
        plantillaMsgAprobado: configDb.plantillaMsgAprobado,
        plantillaMsgGratis: configDb.plantillaMsgGratis,
        plantillaMsgNoValido: configDb.plantillaMsgNoValido,
        plantillaMsgReferidoMeta: configDb.plantillaMsgReferidoMeta,
        metodosPago: normalizarMetodosPago(configDb.metodosPago),
        redesSociales: normalizarRedes(configDb.redesSociales),
    };

    const usuarios: UsuarioItem[] = usuariosDb.map((u) => ({
        ...u,
        rol: u.rol as RolSistema,
        createdAt: u.createdAt.toISOString(),
    }));

    return (
        <ConfiguracionPanel
            configuracion={configuracion}
            usuarios={usuarios}
            usuarioActualId={usuario.id}
            puedeEditarConfig={puedeEditarConfig}
            puedeGestionarUsuarios={puedeGestionarUsuarios}
        />
    );
}