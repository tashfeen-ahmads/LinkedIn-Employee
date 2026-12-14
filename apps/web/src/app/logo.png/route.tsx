import { ImageResponse } from "next/og";
import { BRAND } from "@le/shared";
import { MARK } from "@/components/logo";

/*
 * The square logo the Organization structured data points at.
 *
 * Google asks for a logo that is square-ish and at least 112px; the schema
 * used to name /og, a 1200x630 text card, which is a social preview and not a
 * logo. This is the header's mark (the same drawing as app/icon.tsx) at 512px,
 * built once at deploy time.
 */
export const dynamic = "force-static";

const SIZE = 512;

export function GET() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex" }}>
      <svg width={SIZE} height={SIZE} viewBox="0 0 32 32" fill="none">
        <rect width="32" height="32" rx={MARK.plateRadius} fill={BRAND.color.accent} />
        <path
          d={MARK.letter}
          stroke="#FFFFFF"
          strokeWidth={MARK.stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={MARK.start.cx} cy={MARK.start.cy} r={MARK.start.r} stroke="#FFFFFF" strokeWidth={MARK.start.stroke} />
        <circle cx={MARK.goal.cx} cy={MARK.goal.cy} r={MARK.goal.r} fill={BRAND.color.goal} />
      </svg>
    </div>,
    { width: SIZE, height: SIZE },
  );
}
