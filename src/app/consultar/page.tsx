import { obtenerConfigPublicaExtendida } from "@/lib/inscripciones-service";
import NavbarPublico from "@/components/public/NavbarPublico";
import FooterPublico from "@/components/public/FooterPublico";
import ConsultaDniPanel from "@/components/public/ConsultaDniPanel";

export const dynamic = "force-dynamic";

export default async function ConsultarPage({
    searchParams,
}: {
    searchParams: { dni?: string };
}) {
    const { config } = await obtenerConfigPublicaExtendida();
    const dniInicial =
        typeof searchParams.dni === "string" ? searchParams.dni : "";

    return (
        <div className="flex min-h-screen flex-col bg-[#090d16] text-slate-100">
            <NavbarPublico config={config} />

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
                <ConsultaDniPanel
                    colorPrimario={config.colorPrimario}
                    dniInicial={dniInicial}
                />
            </main>

            <FooterPublico config={config} />
        </div>
    );
}