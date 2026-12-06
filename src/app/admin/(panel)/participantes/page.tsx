import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { obtenerUsuarioActual, tienePermiso } from "@/lib/permisos";
import ParticipantesPanel from "@/components/admin/ParticipantesPanel";

export const dynamic = "force-dynamic";

export default async function AdminParticipantesPage() {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
        redirect("/admin/login");
    }

    if (!tienePermiso(usuario, "permVerReportes")) {
        redirect("/admin");
    }

    const [participantesDb, progresosDb, config] = await Promise.all([
        prisma.participante.findMany({
            take: 250,
            orderBy: { createdAt: "desc" },
            include: {
                _count: {
                    select: {
                        tickets: { where: { anulado: false } },
                        inscripciones: true,
                        inscripcionesReferidas: { where: { estado: "APROBADO" } },
                    },
                },
            },
        }),
        prisma.progresoReferido.findMany({
            where: { premio: { usaReferidos: true } },
            take: 250,
            orderBy: [
                { metaAlcanzada: "desc" },
                { cantidadReferidos: "desc" },
                { updatedAt: "desc" },
            ],
            include: {
                participante: {
                    select: {
                        id: true,
                        dni: true,
                        nombres: true,
                        apellidos: true,
                        whatsapp: true,
                        codigoPersonal: true,
                    },
                },
                premio: {
                    select: {
                        id: true,
                        titulo: true,
                        metaReferidos: true,
                        incluyePropioEnMeta: true,
                        premioAutomaticoReferido: true,
                    },
                },
            },
        }),
        prisma.configuracionEmpresa.upsert({
            where: { id: 1 },
            update: {},
            create: { id: 1 },
        }),
    ]);

    return (
        <ParticipantesPanel
            participantesIniciales={participantesDb.map((p) => ({
                id: p.id,
                dni: p.dni,
                nombres: p.nombres,
                apellidos: p.apellidos,
                whatsapp: p.whatsapp,
                codigoPersonal: p.codigoPersonal,
                bloqueado: p.bloqueado,
                notas: p.notas,
                ticketsCount: p._count.tickets,
                inscripcionesCount: p._count.inscripciones,
                referidosAprobadosCount: p._count.inscripcionesReferidas,
                createdAt: p.createdAt.toISOString(),
            }))}
            progresosIniciales={progresosDb.map((pr) => ({
                id: pr.id,
                cantidadReferidos: pr.cantidadReferidos,
                metasCompletadas: pr.metasCompletadas,
                metaAlcanzada: pr.metaAlcanzada,
                fechaMetaAlcanzada: pr.fechaMetaAlcanzada
                    ? pr.fechaMetaAlcanzada.toISOString()
                    : null,
                premioEntregado: pr.premioEntregado,
                premiosEntregados: pr.premiosEntregados,
                fechaPremioEntregado: pr.fechaPremioEntregado
                    ? pr.fechaPremioEntregado.toISOString()
                    : null,
                notas: pr.notas,
                participante: pr.participante,
                premio: pr.premio,
            }))}
            colorPrimario={config.colorPrimario}
            plantillaMsgReferidoMeta={config.plantillaMsgReferidoMeta}
        />
    );
}