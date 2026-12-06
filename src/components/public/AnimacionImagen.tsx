"use client";

import { motion } from "framer-motion";
import type { TipoAnimacion } from "@prisma/client";

interface AnimacionImagenProps {
    src: string;
    alt: string;
    animacion: TipoAnimacion;
    className?: string;
}

export default function AnimacionImagen({
    src,
    alt,
    animacion,
    className = "h-full w-full object-contain",
}: AnimacionImagenProps) {
    if (animacion === "NINGUNA") {
        return <img src={src} alt={alt} className={className} />;
    }

    if (animacion === "BRILLO") {
        return (
            <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
                <motion.img
                    src={src}
                    alt={alt}
                    className={className}
                    animate={{ filter: ["brightness(1)", "brightness(1.16)", "brightness(1)"] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                />
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="animate-sheen h-full w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                </div>
            </div>
        );
    }

    const configuraciones = {
        FLOTAR: {
            animate: { y: [0, -12, 0] },
            transition: { duration: 3.4, repeat: Infinity, ease: "easeInOut" as const },
        },
        PULSO: {
            animate: { scale: [1, 1.05, 1] },
            transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" as const },
        },
        REBOTE: {
            animate: { y: [0, -16, 0, -6, 0] },
            transition: { duration: 2.2, repeat: Infinity, ease: "easeInOut" as const },
        },
        ZOOM: {
            animate: { scale: [0.96, 1.07, 0.96], rotate: [-1.5, 1.5, -1.5] },
            transition: { duration: 4, repeat: Infinity, ease: "easeInOut" as const },
        },
    };

    const configAnim = configuraciones[animacion];

    return (
        <motion.img
            src={src}
            alt={alt}
            className={className}
            animate={configAnim.animate}
            transition={configAnim.transition}
        />
    );
}