import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
    children,
}: {
    children: ReactNode;
}) {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
        redirect("/admin/login");
    }

    const config = await prisma.configuracionEmpresa.findUnique({
        where: { id: 1 },
        select: {
            nombreComercial: true,
            razonSocial: true,
            logoPrincipalUrl: true,
            colorPrimario: true,
            moduloSorteoActivo: true,
        },
    });

    const empresa = {
        nombreComercial:
            config?.nombreComercial || config?.razonSocial || "Panel de Sorteos",
        logoPrincipalUrl: config?.logoPrincipalUrl || null,
        colorPrimario: config?.colorPrimario || "#F59E0B",
        moduloSorteoActivo: config?.moduloSorteoActivo ?? true,
    };

    return (
        <AdminShell usuario={session.user} empresa={empresa}>
            {children}
        </AdminShell>
    );
}