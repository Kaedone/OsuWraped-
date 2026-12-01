import type { MetadataRoute } from "next";
import { getDictionary, DEFAULT_LOCALE } from "@/i18n";

const { meta } = getDictionary(DEFAULT_LOCALE);

// Background colour from the approved "soft sunset" slide palette.
const WINE = "#2b0d1a";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Reverse Arrow",
    short_name: "Reverse Arrow",
    description: meta.description,
    start_url: "/",
    display: "standalone",
    background_color: WINE,
    theme_color: WINE,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
