import type { SilhouetteKind } from "@/lib/validation";

function Wheel({ cx, cy, r, accent }: { cx: number; cy: number; r: number; accent: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="var(--bg-canvas)" stroke="currentColor" strokeWidth="3.2" />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={r * 0.22} fill={accent} />
    </g>
  );
}

/**
 * Side-profile automotive silhouette rendered with CSS theme tokens.
 */
export function VehicleSilhouette({
  kind,
  variant = "active",
  className = "",
}: {
  kind: SilhouetteKind;
  variant?: "active" | "archived" | "hero";
  className?: string;
}) {
  const archived = variant === "archived";
  const bodyStroke = archived ? "var(--text-muted)" : "var(--text-primary)";
  const accent = archived ? "var(--text-muted)" : "var(--accent-primary)";
  const glassFill = archived ? "rgba(148, 163, 184, 0.08)" : "rgba(16, 185, 129, 0.12)";
  const bodyFill = archived ? "rgba(148, 163, 184, 0.09)" : "var(--bg-raised)";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 124"
      fill="none"
      className={className}
      style={{
        width: "100%",
        maxWidth: variant === "hero" ? "21rem" : "15.5rem",
        height: "auto",
        color: bodyStroke,
      }}
    >
      {/* Studio bay floor line and ground shadow */}
      <line x1="16" y1="104" x2="304" y2="104" stroke="var(--border-subtle)" strokeWidth="1.5" strokeLinecap="round" />
      <ellipse cx="160" cy="104" rx="108" ry="6" fill="var(--bg-canvas)" fillOpacity="0.65" />

      {kind === "car" && (
        <g>
          <path
            d="M42 86 L46 66 C52 60 66 57 88 55 L118 33 C130 27 148 25 184 26 C210 27 228 36 244 52 L274 58 C282 60 286 67 286 76 L284 86 L252 86 A22 22 0 0 0 208 86 L112 86 A22 22 0 0 0 68 86 Z"
            fill={bodyFill}
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M101 54 L124 36 C135 31 150 30 166 30 L166 54 Z M174 30 C196 30 214 36 232 54 L174 54 Z"
            fill={glassFill}
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M98 66 L236 65" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M266 64 L283 66" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <path d="M44 69 L53 69" stroke={accent} strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
          <Wheel cx={90} cy={86} r={17} accent={accent} />
          <Wheel cx={230} cy={86} r={17} accent={accent} />
        </g>
      )}

      {kind === "suv" && (
        <g>
          <path
            d="M44 86 L47 54 L54 32 C58 26 68 24 84 24 L182 24 C202 24 218 34 234 50 L271 56 C280 58 284 65 284 75 L282 86 L250 86 A22 22 0 0 0 206 86 L114 86 A22 22 0 0 0 70 86 Z"
            fill={bodyFill}
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M74 20 L182 20" stroke={accent} strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M60 50 L64 31 L110 31 L110 50 Z M118 31 L166 31 L166 50 L118 50 Z M174 31 C194 31 208 38 223 50 L174 50 Z"
            fill={glassFill}
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M264 62 L281 64" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <Wheel cx={92} cy={86} r={18} accent={accent} />
          <Wheel cx={228} cy={86} r={18} accent={accent} />
        </g>
      )}

      {kind === "truck" && (
        <g>
          <path
            d="M38 84 L38 56 L142 56 L146 28 C148 24 156 22 172 22 L208 22 C222 22 232 32 242 49 L274 55 C281 57 285 64 285 74 L283 84 L254 84 A22 22 0 0 0 210 84 L110 84 A22 22 0 0 0 66 84 Z"
            fill={bodyFill}
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M154 49 L157 28 L192 28 L192 49 Z M198 28 C210 28 220 35 231 49 L198 49 Z"
            fill={glassFill}
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="142" y1="56" x2="142" y2="83" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" />
          <path d="M267 61 L282 63" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <Wheel cx={88} cy={85} r={19} accent={accent} />
          <Wheel cx={232} cy={85} r={19} accent={accent} />
        </g>
      )}

      {kind === "motorcycle" && (
        <g>
          <path
            d="M90 84 L112 58 L142 56 C154 56 164 49 178 44 L204 44 L222 62 L236 84"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M78 52 L116 48 C126 48 134 54 148 54 C162 54 174 44 190 42 L208 42 L214 54 L182 68 L128 70 L94 60 Z"
            fill={bodyFill}
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M188 42 L182 26 L196 24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M204 46 L216 48" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <path d="M74 62 L114 76" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
          <Wheel cx={90} cy={84} r={19} accent={accent} />
          <Wheel cx={232} cy={84} r={19} accent={accent} />
        </g>
      )}
    </svg>
  );
}
