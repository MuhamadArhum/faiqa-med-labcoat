import { Maximize2 } from "lucide-react";
import type {
  EmbroideryFontStyle,
  EmbroideryThreadColor,
  GarmentColor,
} from "../types";
import { parseEmbroideryLines } from "../utils/storeLogic";

export const THREAD_OPTIONS: {
  name: EmbroideryThreadColor;
  swatchClass: string;
  textClass: string;
  crestStroke: string;
}[] = [
  {
    name: "Burgundy",
    swatchClass: "bg-[#5A1628] border-[#3F0F1C]",
    textClass: "text-[#5A1628] drop-shadow-[0_1px_0_rgba(255,255,255,0.45)]",
    crestStroke: "#5A1628",
  },
  {
    name: "Gold",
    swatchClass: "bg-[#C5963A] border-[#8E6920]",
    textClass: "text-[#C5963A] drop-shadow-[0_1px_0_rgba(0,0,0,0.22)]",
    crestStroke: "#C5963A",
  },
  {
    name: "Navy",
    swatchClass: "bg-[#1B2A4A] border-[#111B30]",
    textClass: "text-[#1B2A4A] drop-shadow-[0_1px_0_rgba(255,255,255,0.35)]",
    crestStroke: "#1B2A4A",
  },
  {
    name: "White",
    swatchClass: "bg-[#FAF6F7] border-[#D8CFD2]",
    textClass: "text-[#FAF6F7] drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
    crestStroke: "#FAF6F7",
  },
];

export const COAT_FABRIC_CLASSES: Record<
  GarmentColor,
  {
    outerBg: string;
    pocketBg: string;
    stitchBorder: string;
    seamLine: string;
    metaText: string;
  }
> = {
  White: {
    outerBg: "bg-[#F4EFF0]",
    pocketBg: "bg-white",
    stitchBorder: "border-[#5A1628]/25",
    seamLine: "border-[#5A1628]/15",
    metaText: "text-[#1E191B]/65",
  },
  Burgundy: {
    outerBg: "bg-[#4B1120]",
    pocketBg: "bg-[#5A1628]",
    stitchBorder: "border-[#F3DCE2]/40",
    seamLine: "border-[#F3DCE2]/25",
    metaText: "text-[#F3DCE2]/85",
  },
  Blush: {
    outerBg: "bg-[#EDD2D9]",
    pocketBg: "bg-[#F6E2E7]",
    stitchBorder: "border-[#5A1628]/30",
    seamLine: "border-[#5A1628]/20",
    metaText: "text-[#5A1628]/80",
  },
  Navy: {
    outerBg: "bg-[#142038]",
    pocketBg: "bg-[#1B2A4A]",
    stitchBorder: "border-[#F3DCE2]/35",
    seamLine: "border-[#F3DCE2]/20",
    metaText: "text-[#F3DCE2]/85",
  },
};

interface EmbroideryPreviewProps {
  coatColor: GarmentColor;
  embroideryText: string;
  threadColor: EmbroideryThreadColor;
  fontStyle: EmbroideryFontStyle;
  onChangeThreadColor: (color: EmbroideryThreadColor) => void;
  onChangeFontStyle: (style: EmbroideryFontStyle) => void;
  onOpenStudio?: () => void;
}

export function EmbroideryPreview({
  coatColor,
  embroideryText,
  threadColor,
  fontStyle,
  onChangeThreadColor,
  onChangeFontStyle,
  onOpenStudio,
}: EmbroideryPreviewProps) {
  const fabric = COAT_FABRIC_CLASSES[coatColor];
  const thread =
    THREAD_OPTIONS.find((t) => t.name === threadColor) ?? THREAD_OPTIONS[0];
  const displaySource = embroideryText.trim() || "Dr. Ayesha / Pharm-D";
  const isSample = !embroideryText.trim();
  const { primary, secondary } = parseEmbroideryLines(displaySource);

  return (
    <div
      data-testid="live-embroidery-preview"
      className="mt-2.5 overflow-hidden rounded-xl border border-[#5A1628]/15 bg-[#FAF6F7]"
    >
      {/* Coat Fabric + Chest Pocket Visual */}
      <div className={`relative px-4 pt-3.5 pb-4 transition-colors duration-200 ${fabric.outerBg}`}>
        {/* Top bar */}
        <div className={`mb-2.5 flex items-center justify-between text-[10px] font-medium ${fabric.metaText}`}>
          <span className="tracking-wider uppercase">
            Live Pocket Preview · {coatColor}
          </span>
          {onOpenStudio && (
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold underline-offset-2 hover:underline"
            >
              <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" />
              <span>Full Coat View</span>
            </button>
          )}
        </div>

        {/* Tailored Chest Pocket Silhouette */}
        <div className="mx-auto max-w-[230px]">
          {/* Stitched Nameplate Above Pocket */}
          <div className="mb-1.5 flex flex-col items-center text-center">
            {/* Embroidered Clinical Crest Accent */}
            <svg
              viewBox="0 0 36 16"
              className="mb-0.5 h-3.5 w-8"
              aria-hidden="true"
            >
              <path
                d="M18 3V11M14 7H22"
                stroke={thread.crestStroke}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M6 8C9 8 10.5 6 12 8M24 8C25.5 6 27 8 30 8"
                stroke={thread.crestStroke}
                strokeOpacity="0.65"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>

            <p
              className={`max-w-full truncate px-1 leading-tight transition-colors ${
                thread.textClass
              } ${isSample ? "opacity-70" : ""} ${
                fontStyle === "Serif"
                  ? "font-display text-[17px] font-semibold italic tracking-normal"
                  : "text-[12px] font-bold tracking-[0.14em] uppercase"
              }`}
            >
              {primary}
            </p>
            {secondary && (
              <p
                className={`mt-0.5 max-w-full truncate px-1 text-[9.5px] font-semibold tracking-[0.18em] uppercase ${
                  thread.textClass
                } ${isSample ? "opacity-65" : "opacity-90"}`}
              >
                {secondary}
              </p>
            )}
          </div>

          {/* Double-stitched Pocket Flap + Pen Slot */}
          <div
            className={`relative h-14 rounded-b-lg border-x border-b border-t-2 transition-colors duration-200 ${fabric.pocketBg} ${fabric.stitchBorder}`}
          >
            {/* Top Pocket Hem Topstitching */}
            <div
              className={`mx-1 mt-1 border-t border-dashed ${fabric.seamLine}`}
              aria-hidden="true"
            />
            {/* Pen-slot Vertical Seam */}
            <div
              className={`absolute inset-y-1 right-6 border-l border-dashed ${fabric.seamLine}`}
              aria-hidden="true"
            />
            {/* Subtle Pocket Corner Bar-tacks */}
            <span
              className={`absolute bottom-1.5 left-2 text-[8.5px] font-semibold tracking-[0.18em] uppercase ${fabric.metaText} opacity-65`}
            >
              FAIQORA ATELIER
            </span>
          </div>
        </div>
      </div>

      {/* Thread Color & Font Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#5A1628]/10 bg-white px-3 py-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold text-[#1E191B]/65">
            Thread:
          </span>
          {THREAD_OPTIONS.map((opt) => {
            const active = threadColor === opt.name;
            return (
              <button
                key={opt.name}
                type="button"
                onClick={() => onChangeThreadColor(opt.name)}
                aria-label={`Select ${opt.name} embroidery thread`}
                aria-pressed={active}
                title={`${opt.name} thread`}
                className={`h-4 w-4 rounded-full border transition-transform ${opt.swatchClass} ${
                  active
                    ? "ring-2 ring-[#5A1628] ring-offset-1 scale-110"
                    : "hover:scale-105"
                }`}
              />
            );
          })}
          <span className="ml-0.5 text-[10px] font-medium text-[#5A1628]">
            {threadColor}
          </span>
        </div>

        <div
          className="inline-flex rounded-md border border-[#5A1628]/15 bg-[#FAF6F7] p-0.5"
          role="group"
          aria-label="Embroidery font style"
        >
          {(["Serif", "Block"] as EmbroideryFontStyle[]).map((style) => {
            const active = fontStyle === style;
            return (
              <button
                key={style}
                type="button"
                onClick={() => onChangeFontStyle(style)}
                aria-pressed={active}
                className={`rounded px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? "bg-[#5A1628] text-white"
                    : "text-[#5A1628]/75 hover:text-[#5A1628]"
                }`}
              >
                {style}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
