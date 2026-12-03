import { Check, MessageCircle, ShoppingBag, Sparkles, X } from "lucide-react";
import { COLOR_PALETTE } from "../config";
import type {
  EmbroideryFontStyle,
  EmbroideryThreadColor,
  GarmentColor,
  GarmentSize,
  Product,
} from "../types";
import {
  formatEmbroiderySpec,
  parseEmbroideryLines,
} from "../utils/storeLogic";
import { buildProductWhatsAppUrl, formatPKR } from "../utils/whatsapp";
import { THREAD_OPTIONS } from "./EmbroideryPreview";

interface EmbroideryStudioModalProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  selectedColor: GarmentColor;
  onSelectColor: (color: GarmentColor) => void;
  selectedSize: GarmentSize;
  onSelectSize: (size: GarmentSize) => void;
  embroidery: string;
  onChangeEmbroidery: (value: string) => void;
  threadColor: EmbroideryThreadColor;
  onChangeThreadColor: (color: EmbroideryThreadColor) => void;
  fontStyle: EmbroideryFontStyle;
  onChangeFontStyle: (style: EmbroideryFontStyle) => void;
  onAddToCart: () => void;
}

const COAT_SVG_PALETTE: Record<
  GarmentColor,
  { fill: string; lapelStroke: string; bgClass: string }
> = {
  White: {
    fill: "#FFFFFF",
    lapelStroke: "#5A1628",
    bgClass: "bg-[#F6EEF0]",
  },
  Burgundy: {
    fill: "#5A1628",
    lapelStroke: "#F3DCE2",
    bgClass: "bg-[#FAF4F6]",
  },
  Blush: {
    fill: "#F3DCE2",
    lapelStroke: "#5A1628",
    bgClass: "bg-[#FCF7F8]",
  },
  Navy: {
    fill: "#1B2A4A",
    lapelStroke: "#F3DCE2",
    bgClass: "bg-[#F4F5F8]",
  },
};

const THREAD_HEX: Record<EmbroideryThreadColor, string> = {
  Burgundy: "#5A1628",
  Gold: "#C5963A",
  Navy: "#1B2A4A",
  White: "#FAF6F7",
};

const QUICK_SAMPLES = [
  "Dr. Ayesha / Pharm-D",
  "Hira Tariq, RPh",
  "Dr. Zara / MBBS",
  "Fatima Noor · Clinical",
];

export function EmbroideryStudioModal({
  open,
  onClose,
  product,
  selectedColor,
  onSelectColor,
  selectedSize,
  onSelectSize,
  embroidery,
  onChangeEmbroidery,
  threadColor,
  onChangeThreadColor,
  fontStyle,
  onChangeFontStyle,
  onAddToCart,
}: EmbroideryStudioModalProps) {
  if (!open) return null;

  const coatPalette = COAT_SVG_PALETTE[selectedColor];
  const threadHex = THREAD_HEX[threadColor];
  const previewText = embroidery.trim() || "Dr. Ayesha / Pharm-D";
  const { primary, secondary } = parseEmbroideryLines(previewText);
  const formattedSpec = formatEmbroiderySpec(embroidery, threadColor, fontStyle);

  const whatsappUrl = buildProductWhatsAppUrl({
    productName: product.name,
    size: selectedSize,
    color: selectedColor,
    embroidery: formattedSpec,
    pricePKR: product.pricePKR,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E191B]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Live Coat Pocket Embroidery Studio for ${product.name}`}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#5A1628]/15 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#5A1628]/10 bg-[#FAF6F7] px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A1C32]">
              BESPOKE EMBROIDERY STUDIO
            </p>
            <h2 className="font-display mt-0.5 text-2xl font-bold text-[#1E191B]">
              {product.name} · {formatPKR(product.pricePKR)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close embroidery studio"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1E191B]/60 hover:bg-[#F3DCE2] hover:text-[#5A1628]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-6 md:grid-cols-12">
          {/* Left: Full Tailored Coat + Chest Pocket Visual */}
          <div
            className={`flex flex-col items-center justify-between rounded-2xl border border-[#5A1628]/12 p-5 md:col-span-6 ${coatPalette.bgClass}`}
          >
            <div className="flex w-full items-center justify-between text-[11px] font-semibold text-[#5A1628]">
              <span>Coat: {selectedColor}</span>
              <span>Thread: {threadColor}</span>
            </div>

            <svg
              viewBox="0 0 320 300"
              className="my-2 w-full max-w-[290px]"
              role="img"
              aria-label={`Live coat mockup in ${selectedColor} with ${threadColor} embroidery`}
            >
              {/* Full Coat Silhouette */}
              <path
                d="M100 34 L130 22 L160 50 L190 22 L220 34 L268 74 L250 156 L226 152 L220 100 L226 280 L94 280 L100 100 L94 152 L70 156 L52 74 Z"
                fill={coatPalette.fill}
                stroke="#5A1628"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Notched Lapels */}
              <path
                d="M130 22 L160 94 L140 90 L124 52 Z"
                fill={coatPalette.fill}
                stroke={coatPalette.lapelStroke}
                strokeWidth="1.8"
              />
              <path
                d="M190 22 L160 94 L180 90 L196 52 Z"
                fill={coatPalette.fill}
                stroke={coatPalette.lapelStroke}
                strokeWidth="1.8"
              />
              {/* Center Placket & Buttons */}
              <line
                x1="160"
                y1="94"
                x2="160"
                y2="280"
                stroke={coatPalette.lapelStroke}
                strokeOpacity="0.4"
                strokeWidth="1.4"
              />
              <circle cx="160" cy="134" r="3.4" fill={coatPalette.lapelStroke} />
              <circle cx="160" cy="178" r="3.4" fill={coatPalette.lapelStroke} />
              <circle cx="160" cy="222" r="3.4" fill={coatPalette.lapelStroke} />

              {/* Lower Waist Pockets */}
              <rect
                x="108"
                y="202"
                width="36"
                height="44"
                rx="3"
                fill="none"
                stroke={coatPalette.lapelStroke}
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <rect
                x="178"
                y="202"
                width="36"
                height="44"
                rx="3"
                fill="none"
                stroke={coatPalette.lapelStroke}
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />

              {/* Left Chest Pocket (Viewer's Right) */}
              <rect
                x="180"
                y="122"
                width="42"
                height="46"
                rx="3"
                fill="none"
                stroke={coatPalette.lapelStroke}
                strokeOpacity="0.8"
                strokeWidth="1.5"
              />
              <line
                x1="180"
                y1="128"
                x2="222"
                y2="128"
                stroke={coatPalette.lapelStroke}
                strokeOpacity="0.4"
                strokeDasharray="2 2"
                strokeWidth="1.2"
              />
              {/* Pen Slot Seam */}
              <line
                x1="211"
                y1="128"
                x2="211"
                y2="168"
                stroke={coatPalette.lapelStroke}
                strokeOpacity="0.35"
                strokeDasharray="2 2"
                strokeWidth="1.1"
              />

              {/* Live Stitched Name & Crest Right Above Chest Pocket */}
              <path
                d="M201 97V102M198.5 99.5H203.5"
                stroke={threadHex}
                strokeWidth="1.7"
                strokeLinecap="round"
              />
              <text
                x="201"
                y="110.5"
                textAnchor="middle"
                fill={threadHex}
                fontSize={fontStyle === "Serif" ? "8.6" : "6.8"}
                fontFamily={
                  fontStyle === "Serif"
                    ? "Cormorant Garamond, Georgia, serif"
                    : "Plus Jakarta Sans, sans-serif"
                }
                fontStyle={fontStyle === "Serif" ? "italic" : "normal"}
                fontWeight="700"
                letterSpacing={fontStyle === "Serif" ? "0.15" : "0.75"}
              >
                {primary.slice(0, 18)}
              </text>
              {secondary && (
                <text
                  x="201"
                  y="118"
                  textAnchor="middle"
                  fill={threadHex}
                  fontSize="5.2"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="700"
                  letterSpacing="0.85"
                >
                  {secondary.slice(0, 16).toUpperCase()}
                </text>
              )}
            </svg>

            <p className="text-center text-[11px] text-[#1E191B]/65">
              Tip: Use <strong>/</strong> between name &amp; title (e.g.{" "}
              <em>Dr. Ayesha / Pharm-D</em>) for a two-line chest stitch.
            </p>
          </div>

          {/* Right: Customization Controls */}
          <div className="flex flex-col justify-between space-y-4 md:col-span-6">
            <div className="space-y-4">
              {/* Coat Color Swatches */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#1E191B]">
                  Coat Fabric Color:{" "}
                  <strong className="text-[#5A1628]">{selectedColor}</strong>
                </span>
                <div className="flex items-center gap-2.5">
                  {product.colors.map((colorName) => {
                    const swatch =
                      COLOR_PALETTE.find((c) => c.name === colorName) ??
                      COLOR_PALETTE[0];
                    const active = selectedColor === colorName;
                    return (
                      <button
                        key={colorName}
                        type="button"
                        onClick={() => onSelectColor(colorName)}
                        aria-label={`Coat color ${colorName}`}
                        aria-pressed={active}
                        className={`h-7 w-7 rounded-full transition-transform ${
                          active
                            ? "ring-2 ring-[#5A1628] ring-offset-2 scale-105"
                            : "hover:scale-105"
                        }`}
                        style={{
                          backgroundColor: swatch.hex,
                          border: `1px solid ${swatch.border}`,
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Size */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#1E191B]">
                  Size
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {product.sizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => onSelectSize(size)}
                        className={`min-w-[38px] rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#5A1628] bg-[#5A1628] text-white"
                            : "border-[#5A1628]/20 bg-white text-[#1E191B] hover:bg-[#F8ECEF]"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nameplate Text */}
              <div>
                <label
                  htmlFor="studio-embroidery-input"
                  className="mb-1 block text-xs font-semibold text-[#1E191B]"
                >
                  Pocket Embroidery Text
                </label>
                <input
                  id="studio-embroidery-input"
                  type="text"
                  maxLength={40}
                  value={embroidery}
                  onChange={(e) => onChangeEmbroidery(e.target.value)}
                  placeholder="e.g. Dr. Ayesha / Pharm-D"
                  className="w-full rounded-lg border border-[#5A1628]/20 bg-[#FAF6F7] px-3 py-2.5 text-sm text-[#1E191B] focus:border-[#5A1628] focus:bg-white focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_SAMPLES.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => onChangeEmbroidery(sample)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#5A1628]/15 bg-[#F8ECEF]/65 px-2 py-1 text-[10px] font-medium text-[#5A1628] hover:bg-[#F3DCE2]"
                    >
                      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>{sample}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Thread & Font */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#5A1628]/12 bg-[#FAF6F7] p-3">
                <div>
                  <span className="mb-1.5 block text-[11px] font-semibold text-[#1E191B]">
                    Thread Shade
                  </span>
                  <div className="flex items-center gap-2">
                    {THREAD_OPTIONS.map((opt) => {
                      const active = threadColor === opt.name;
                      return (
                        <button
                          key={opt.name}
                          type="button"
                          onClick={() => onChangeThreadColor(opt.name)}
                          aria-label={`Thread color ${opt.name}`}
                          aria-pressed={active}
                          className={`h-6 w-6 rounded-full border transition-transform ${opt.swatchClass} ${
                            active
                              ? "ring-2 ring-[#5A1628] ring-offset-1 scale-110"
                              : "hover:scale-105"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] font-semibold text-[#1E191B]">
                    Stitch Style
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#5A1628]/15 bg-white p-0.5">
                    {(["Serif", "Block"] as EmbroideryFontStyle[]).map(
                      (style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => onChangeFontStyle(style)}
                          className={`rounded py-1 text-[11px] font-semibold ${
                            fontStyle === style
                              ? "bg-[#5A1628] text-white"
                              : "text-[#5A1628]/75 hover:bg-[#F8ECEF]"
                          }`}
                        >
                          {style}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 gap-2.5 border-t border-[#5A1628]/10 pt-4 sm:grid-cols-2">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={() => {
                  onAddToCart();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5A1628] px-3 py-3 text-xs font-semibold whitespace-nowrap text-white hover:bg-[#7A1C32] disabled:opacity-50"
              >
                {product.inStock ? (
                  <>
                    <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Apply &amp; Add to Cart</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Out of Stock</span>
                  </>
                )}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#5A1628]/25 bg-[#F8ECEF] px-3 py-3 text-xs font-semibold whitespace-nowrap text-[#5A1628] hover:bg-[#F3DCE2]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Order on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
