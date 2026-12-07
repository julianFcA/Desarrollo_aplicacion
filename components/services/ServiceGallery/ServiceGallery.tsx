"use client";

import { useState } from "react";
import Gallery, { type GalleryImage } from "@/components/ui/Gallery/Gallery";
import Badge from "@/components/ui/Badge";
import Heart from "@/components/icons/heart";
import ShieldCheck from "@/components/icons/shield-check";
import { cn } from "@/lib/cn";
import type { ServiceCatalogItem } from "@/lib/service-requests-api";

/* Assets locales de referencia (`public/images/`). El DTO del catálogo expone
   una única `imageUrl` por servicio: esa foto es la principal y las demás son
   imágenes de referencia compartidas, como ya ocurría en el detalle legacy. */
const GALLERY_SOURCES = [
  "/images/service.png",
  "/images/service-1.png",
  "/images/service-2.png",
  "/images/service-3.png",
] as const;

export interface ServiceGalleryProps {
  service: ServiceCatalogItem;
}

/**
 * Galería del detalle: delega la interacción en el `Gallery` reutilizable del
 * UI Kit y compone la píldora de confianza y el favorito sobre la foto
 * principal (estado local en cliente).
 */
export default function ServiceGallery({ service }: ServiceGalleryProps) {
  const [favorite, setFavorite] = useState(false);

  /* La foto principal es la real del catálogo (`imageUrl`); las de respaldo
     son las referencias locales, sin duplicar la principal. */
  const primarySource = service.imageUrl ?? GALLERY_SOURCES[0];
  const restSources = GALLERY_SOURCES.filter(
    (source) => source !== primarySource
  ).slice(0, 3);

  const images: GalleryImage[] = [primarySource, ...restSources].map(
    (src, index) => ({
      src,
      alt: `${service.name} (foto ${index + 1})`,
    })
  );

  return (
    <Gallery
      images={images}
      badge={
        <Badge>
          <ShieldCheck aria-hidden="true" className="size-3.5" />
          Cuidado de confianza
        </Badge>
      }
      action={
        <button
          type="button"
          aria-pressed={favorite}
          aria-label={
            favorite
              ? `Quitar ${service.name} de favoritos`
              : `Guardar ${service.name} en favoritos`
          }
          onClick={() => setFavorite((current) => !current)}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-secondary shadow-card transition-colors hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          <Heart
            aria-hidden="true"
            className={cn(
              "size-[18px]",
              favorite && "fill-accent text-accent"
            )}
          />
        </button>
      }
    />
  );
}
