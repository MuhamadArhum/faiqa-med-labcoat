import { useEffect, useState } from "react";
import aureliaImg from "../assets/images/product_aurelia_labcoat_1796294701868.jpg";
import blushScrubImg from "../assets/images/product_blush_scrub_1796294701523.jpg";
import burgundyLabcoatImg from "../assets/images/product_burgundy_labcoat_1796305218419.jpg";
import burgundyScrubImg from "../assets/images/product_burgundy_scrub_1796294701620.jpg";
import ivoryPharmdImg from "../assets/images/product_ivory_pharmd_coat_1796305218519.jpg";
import longWardCoatImg from "../assets/images/product_long_ward_coat_1796305236360.jpg";
import navyBlazerImg from "../assets/images/product_navy_blazer_coat_1796294702255.jpg";
import navyScrubImg from "../assets/images/product_navy_scrub_set_1796305219145.jpg";
import pharmdCoatImg from "../assets/images/product_pharmd_coat_1796294701283.jpg";
import whiteScrubImg from "../assets/images/product_white_scrub_set_1796305236467.jpg";
import type { GarmentColor } from "../types";

const BUNDLED_IMAGE_MAP: Record<string, string> = {
  "/src/assets/images/product_aurelia_labcoat_1796294701868.jpg": aureliaImg,
  "/src/assets/images/product_blush_scrub_1796294701523.jpg": blushScrubImg,
  "/src/assets/images/product_burgundy_labcoat_1796305218419.jpg":
    burgundyLabcoatImg,
  "/src/assets/images/product_burgundy_scrub_1796294701620.jpg":
    burgundyScrubImg,
  "/src/assets/images/product_ivory_pharmd_coat_1796305218519.jpg":
    ivoryPharmdImg,
  "/src/assets/images/product_long_ward_coat_1796305236360.jpg":
    longWardCoatImg,
  "/src/assets/images/product_navy_blazer_coat_1796294702255.jpg":
    navyBlazerImg,
  "/src/assets/images/product_navy_scrub_set_1796305219145.jpg": navyScrubImg,
  "/src/assets/images/product_pharmd_coat_1796294701283.jpg": pharmdCoatImg,
  "/src/assets/images/product_white_scrub_set_1796305236467.jpg":
    whiteScrubImg,
};

interface ProductVisualProps {
  src: string;
  alt: string;
  selectedColor?: GarmentColor;
  className?: string;
}

const COLOR_FILL: Record<
  GarmentColor,
  { coat: string; trim: string; bg: string }
> = {
  White: { coat: "#FFFFFF", trim: "#5A1628", bg: "#F8ECEF" },
  Burgundy: { coat: "#5A1628", trim: "#F3DCE2", bg: "#FAF4F6" },
  Blush: { coat: "#F3DCE2", trim: "#5A1628", bg: "#FCF7F8" },
  Navy: { coat: "#1B2A4A", trim: "#F3DCE2", bg: "#F5F3F5" },
};

function AtelierGarmentSvg({
  color = "White",
  label,
}: {
  color?: GarmentColor;
  label: string;
}) {
  const palette = COLOR_FILL[color];
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden p-4"
      style={{ backgroundColor: palette.bg }}
    >
      <div
        className="pointer-events-none absolute inset-x-6 bottom-0 top-4 rounded-t-[140px] border border-[#5A1628]/12 bg-white/55"
        aria-hidden="true"
      />
      <svg
        viewBox="0 0 240 200"
        className="relative z-10 h-full w-full max-h-[190px]"
        role="img"
        aria-label={label}
      >
        <path
          d="M84 30 L102 24 L120 42 L138 24 L156 30 L182 54 L172 108 L158 106 L154 74 L158 172 L82 172 L86 74 L82 106 L68 108 L58 54 Z"
          fill={palette.coat}
          stroke="#5A1628"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M102 24 L120 66 L104 64 L96 42 Z"
          fill={palette.coat}
          stroke={palette.trim}
          strokeWidth="1.4"
        />
        <path
          d="M138 24 L120 66 L136 64 L144 42 Z"
          fill={palette.coat}
          stroke={palette.trim}
          strokeWidth="1.4"
        />
        <line
          x1="120"
          y1="66"
          x2="120"
          y2="172"
          stroke="#5A1628"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
        <circle cx="120" cy="88" r="2.6" fill={palette.trim} />
        <circle cx="120" cy="114" r="2.6" fill={palette.trim} />
        <circle cx="120" cy="140" r="2.6" fill={palette.trim} />
        <rect
          x="131"
          y="74"
          width="18"
          height="20"
          rx="2"
          fill="none"
          stroke={palette.trim}
          strokeWidth="1.2"
        />
        <path
          d="M137 82 C137 80, 140 80, 140 82 C140 80, 143 80, 143 82 C143 84.5, 140 86.5, 140 86.5 C140 86.5, 137 84.5, 137 82 Z"
          fill={palette.trim}
        />
        <rect
          x="90"
          y="124"
          width="20"
          height="24"
          rx="2"
          fill="none"
          stroke="#5A1628"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <rect
          x="130"
          y="124"
          width="20"
          height="24"
          rx="2"
          fill="none"
          stroke="#5A1628"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <text
          x="120"
          y="190"
          textAnchor="middle"
          fontSize="8.5"
          letterSpacing="2.2"
          fill="#5A1628"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontWeight="600"
        >
          FAIQORA ATELIER SKETCH
        </text>
      </svg>
    </div>
  );
}

export function ProductVisual({
  src,
  alt,
  selectedColor = "White",
  className = "",
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const resolvedSrc = BUNDLED_IMAGE_MAP[src] ?? src;

  if (!resolvedSrc || resolvedSrc.startsWith("svg:") || failed) {
    return (
      <div className={`h-full w-full ${className}`}>
        <AtelierGarmentSvg color={selectedColor} label={alt} />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${className}`}
    />
  );
}
