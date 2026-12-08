import type { CSSProperties } from "react";
import { obtenerDatosInicioPublico } from "@/lib/config-publica";
import NavbarPublico from "@/components/public/NavbarPublico";
import AbanicoPremios from "@/components/public/AbanicoPremios";
import GrillaPremios from "@/components/public/GrillaPremios";
import HeroBanners from "@/components/public/HeroBanners";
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
        {/* 1. Abanico interactivo de cartas justo debajo del header */}
        <AbanicoPremios
          premios={premios}
          colorPrimario={config.colorPrimario}
        />

        {/* 2. Grilla completa de premios */}
        <GrillaPremios premios={premios} colorPrimario={config.colorPrimario} />

        {/* 3. Banners combinados con el fondo + "Participa fácil, transparente y al instante" */}
        <HeroBanners
          config={config}
          banners={banners}
          proximoPremio={proximoPremio}
          premios={premios}
        />
      </main>

      <FooterPublico config={config} />
    </div>
  );
}