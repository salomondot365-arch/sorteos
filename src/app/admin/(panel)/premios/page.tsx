import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import PremiosCrud from "@/components/admin/PremiosCrud";
import { serializarPremioAdmin } from "@/lib/premios-admin";
import type { PremioAdminItem } from "@/components/admin/PremioModalForm";

export const dynamic = "force-dynamic";

export default async function AdminPremiosPage() {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
        redirect("/admin/login");
    }

    if (!tienePermiso(usuario, "permGestionarPremios")) {
        redirect("/admin");
    }

    const [premiosDb, config] = await Promise.all([
        prisma.premio.findMany({
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            include: {
                imagenes: { orderBy: { orden: "asc" } },
                _count: {
                    select: {
                        tickets: { where: { anulado: false } },
                        inscripciones: true,
                    },
                },
            },
        }),
        prisma.configuracionEmpresa.findUnique({
            where: { id: 1 },
            select: { colorPrimario: true },
        }),
    ]);

    const premios = premiosDb.map(serializarPremioAdmin) as PremioAdminItem[];

    return (
        <PremiosCrud
            premiosIniciales={premios}
            colorPrimario={config?.colorPrimario || "#F59E0B"}
        />
    );
}