import { PrismaClient, RolUsuario } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
    const adminEmail = (
        process.env.SEED_ADMIN_EMAIL || "admin@bosque.com"
    )
        .trim()
        .toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin123";
    const adminNombre = process.env.SEED_ADMIN_NOMBRE || "Administrador Principal";

    // 1. Crear configuración base vacía lista para editar desde el panel
    await prisma.configuracionEmpresa.upsert({
        where: { id: 1 },
        update: {},
        create: {
            id: 1,
            ruc: "",
            razonSocial: "Mi Empresa S.A.C.",
            nombreComercial: "Sorteos y Promociones",
            slogan: "Participa fácil, transparente y al instante",
            whatsappNumero: "",
            colorPrimario: "#1572fcff",
            colorSecundario: "#0F172A",
            terminosGenerales:
                "Los términos y condiciones generales se administran desde el panel de configuración.",
            textoPiePagina: "Todos los derechos reservados.",
            moduloSorteoActivo: true,
            escaneoFintaActivo: true,
            escaneoFintaProbabilidad: 35,
            metodosPago: [],
            redesSociales: [],
        },
    });

    // 2. Crear primer usuario Administrador (no sobrescribe si ya existe)
    const passwordHash = await bcrypt.hash(adminPassword, 10);

    await prisma.usuario.upsert({
        where: { email: adminEmail },
        update: {},
        create: {
            nombre: adminNombre,
            email: adminEmail,
            passwordHash,
            rol: RolUsuario.ADMIN,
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

    console.log("Seed ejecutado correctamente:");
    console.log(`- ConfiguracionEmpresa (id: 1) verificada.`);
    console.log(`- Usuario ADMIN: ${adminEmail}`);
    console.log(`- Contraseña inicial: ${adminPassword}`);
}

main()
    .catch((error) => {
        console.error("Error al ejecutar seed:", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });