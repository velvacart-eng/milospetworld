import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const OG_SIZE = { width: 1200, height: 630 };

const COLORS = {
  forest: "#245C46",
  forestDeep: "#1B4434",
  honey: "#E7A936",
  cream: "#FFF8EC",
  charcoal: "#26332E",
};

/**
 * Shared branded OG card renderer (SPEC-07 §2). Original editorial graphic —
 * brand colors, wordmark and optional eyebrow/title. No fabricated claims.
 */
export function ogImage({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: `linear-gradient(135deg, ${COLORS.forest} 0%, ${COLORS.forestDeep} 100%)`,
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: COLORS.honey,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 36,
              fontWeight: 800,
              color: COLORS.forestDeep,
            }}
          >
            M
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, color: COLORS.cream }}>
            {siteConfig.name}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {eyebrow && (
            <div
              style={{
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: 4,
                textTransform: "uppercase",
                color: COLORS.honey,
              }}
            >
              {eyebrow}
            </div>
          )}
          <div
            style={{
              fontSize: title.length > 60 ? 52 : 64,
              fontWeight: 800,
              lineHeight: 1.1,
              color: COLORS.cream,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div style={{ fontSize: 28, color: "#DCE8E0", lineHeight: 1.3 }}>{subtitle}</div>
          )}
        </div>
        <div style={{ fontSize: 22, color: "#B9CFC2" }}>{siteConfig.tagline}</div>
      </div>
    ),
    OG_SIZE,
  );
}
