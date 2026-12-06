import type { CSSProperties } from "react";
import { obtenerDatosInicioPublico } from "@/lib/config-publica";
import NavbarPublico from "@/components/public/NavbarPublico";
import HeroBanners from "@/components/public/HeroBanners";
import GrillaPremios from "@/components/public/GrillaPremios";
import FooterPublico from "@/components/public/FooterPublico";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { config, banners, premios } = await obtenerDatosInicioPublico();

  const proximoPremio =
    premios.find((p) => new Date(p.fechaSorteo).getTime() > Date.now()) ||
    premios[0] ||
    null;

  const estilosMarca = {
    "--brand-primary": config.colorPrimario,
    "--brand-secondary": config.colorSecundario,
  } as CSSProperties;

  return (
    <div
      style={estilosMarca}
      className="flex min-h-screen flex-col bg-[#090d16] text-slate-100"
    >
      <NavbarPublico config={config} />

      <main className="flex-1">
        <HeroBanners
          config={config}
          banners={banners}
          proximoPremio={proximoPremio}
        />

        <GrillaPremios premios={premios} colorPrimario={config.colorPrimario} />
      </main>

      <FooterPublico config={config} />
    </div>
  );
}