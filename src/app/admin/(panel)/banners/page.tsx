import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import BannersCrud, {
    type BannerAdminItem,
    type PremioSelectorItem,
} from "@/components/admin/BannersCrud";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
        redirect("/admin/login");
    }

    if (!tienePermiso(usuario, "permGestionarBanners")) {
        redirect("/admin");
    }

    const [bannersDb, premiosDb, config] = await Promise.all([
        prisma.bannerPromocion.findMany({
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            include: {
                premio: {
                    select: { id: true, titulo: true, slug: true, estado: true },
                },
            },
        }),
        prisma.premio.findMany({
            orderBy: [{ orden: "asc" }, { createdAt: "desc" }],
            select: { id: true, titulo: true, slug: true, estado: true },
        }),
        prisma.configuracionEmpresa.findUnique({
            where: { id: 1 },
            select: { colorPrimario: true },
        }),
    ]);

    return (
        <BannersCrud
            bannersIniciales={bannersDb as BannerAdminItem[]}
            premiosDisponibles={premiosDb as PremioSelectorItem[]}
            colorPrimario={config?.colorPrimario || "#F59E0B"}
        />
    );
}