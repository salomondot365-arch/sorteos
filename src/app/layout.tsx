import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import AuthProvider from "@/components/providers/AuthProvider";
import { prisma } from "@/lib/prisma";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const config = await prisma.configuracionEmpresa.findUnique({
      where: { id: 1 },
      select: {
        nombreComercial: true,
        razonSocial: true,
        slogan: true,
        faviconUrl: true,
      },
    });

    const titulo =
      config?.nombreComercial || config?.razonSocial || "Sistema de Sorteos";
    const descripcion =
      config?.slogan || "Participa en nuestros sorteos y promociones vigentes.";

    return {
      title: titulo,
      description: descripcion,
      icons: config?.faviconUrl ? { icon: config.faviconUrl } : undefined,
    };
  } catch {
    return {
      title: "Sistema de Sorteos",
      description: "Participa en nuestros sorteos y promociones vigentes.",
    };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#090d16] text-slate-100`}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}