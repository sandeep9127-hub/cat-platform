import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Transformation Hub, by the Consortium for Agroecological Transformations. A dashboard for sustainable food systems.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Link preview card. Uses the official CAT lockup (public/images/cat-logo.png),
 * not a redrawn mark. Everything is centred because WhatsApp, Slack and others
 * often crop the card to a centre square (x 285-915): the logo and headline
 * must still read there.
 */
export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/images/cat-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const LOGO_W = 540;
  const LOGO_H = Math.round((LOGO_W * 382) / 996);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#FBF8F2",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "56px 80px",
          fontFamily: "Georgia, serif",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={LOGO_W} height={LOGO_H} alt="" />

        <span
          style={{
            display: "flex",
            color: "#2E7573",
            fontSize: 20,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            fontFamily: "monospace",
            marginTop: 44,
          }}
        >
          Transformation Hub
        </span>

        {/* One element per line: Satori overlaps text when a heading mixes inline spans with <br />. */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            color: "#1A2625",
            fontSize: 50,
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
            marginTop: 18,
          }}
        >
          <span>A dashboard for</span>
          <span style={{ display: "flex" }}>
            <span style={{ color: "#2E7573" }}>sustainable</span>
            <span style={{ marginLeft: 16 }}>food systems</span>
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
