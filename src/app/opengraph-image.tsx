import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const photo = await readFile(join(process.cwd(), "public/hero-skyline.jpg"));
  const src = `data:image/jpeg;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#fbf9f5" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={src} width={1200} height={630} style={{ objectFit: "cover" }} />
        <div
          style={{
            position: "absolute",
            left: 0,
            bottom: 0,
            display: "flex",
            flexDirection: "column",
            width: "100%",
            padding: "36px 70px",
            background: "#1c5038",
            color: "#fbf9f5",
          }}
        >
          <div style={{ display: "flex", fontSize: 64, fontWeight: 700 }}>Schedule.az</div>
          <div style={{ display: "flex", fontSize: 30, opacity: 0.85 }}>Make time for what matters. Baku.</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
