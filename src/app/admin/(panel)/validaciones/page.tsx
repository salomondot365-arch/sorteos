import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import { obtenerInscripcionesValidacion } from "@/lib/validaciones-admin";
import ValidacionesPanel from "@/components/admin/ValidacionesPanel";

export const dynamic = "force-dynamic";

export default async function AdminValidacionesPage() {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
        redirect("/admin/login");
    }

    if (!tienePermiso(usuario, "permValidarPagos")) {
        redirect("/admin");
    }

    const [{ inscripciones, conteos }, premios, config] = await Promise.all([
        obtenerInscripcionesValidacion({ estado: "PENDIENTE" }),
        prisma.premio.findMany({
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            select: {
                id: true,
                titulo: true,
                serieTicket: true,
            },
        }),
        prisma.configuracionEmpresa.upsert({
            where: { id: 1 },
            update: {},
            create: { id: 1 },
        }),
    ]);

    return (
        <ValidacionesPanel
            inscripcionesIniciales={inscripciones}
            conteosIniciales={conteos}
            premios={premios}
            empresa={{
                nombreComercial:
                    config.nombreComercial || config.razonSocial || "Sorteos",
                razonSocial: config.razonSocial,
                ruc: config.ruc,
                logoUrl: config.logoTicketUrl || config.logoPrincipalUrl || null,
                colorPrimario: config.colorPrimario,
                colorSecundario: config.colorSecundario,
            }}
            plantillas={{
                aprobado: config.plantillaMsgAprobado,
                noValido: config.plantillaMsgNoValido,
            }}
        />
    );
}