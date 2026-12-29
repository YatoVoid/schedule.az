import type { MetadataRoute } from "next";

// Lets phones install Schedule.az to the home screen. No service worker:
// bookings must always be live, so there is nothing safe to cache offline.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Schedule.az",
    short_name: "Schedule",
    description: "Book appointments in Baku",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf9f5",
    theme_color: "#06402f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
