import { useState } from "react";
import { Check, Eye, Heart, MessageCircle, ShoppingBag } from "lucide-react";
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
  getDefaultThreadForCoatColor,
} from "../utils/storeLogic";
import { buildProductWhatsAppUrl, formatPKR } from "../utils/whatsapp";
import { EmbroideryPreview } from "./EmbroideryPreview";
import { EmbroideryStudioModal } from "./EmbroideryStudioModal";
import { ProductVisual } from "./ProductVisual";

interface ProductCardProps {
  product: Product;
  isWishlisted?: boolean;
  wishlistBusy?: boolean;
  whatsappNumber?: string;
  onToggleWishlist?: (
    product: Product,
    preferredColor: GarmentColor,
    preferredSize: GarmentSize
  ) => void;
  onAddToCart: (selection: {
    product: Product;
    color: GarmentColor;
    size: GarmentSize;
    embroidery: string;
  }) => void;
}

export function ProductCard({
  product,
  isWishlisted = false,
  wishlistBusy = false,
  whatsappNumber,
  onToggleWishlist,
  onAddToCart,
}: ProductCardProps) {
  const initialColor = product.colors[0] ?? "White";
  const [selectedColor, setSelectedColor] = useState<GarmentColor>(initialColor);
  const [selectedSize, setSelectedSize] = useState<GarmentSize>(
    product.sizes.includes("M") ? "M" : product.sizes[0] ?? "M"
  );
  const [embroidery, setEmbroidery] = useState("");
  const [threadColor, setThreadColor] = useState<EmbroideryThreadColor>(() =>
    getDefaultThreadForCoatColor(initialColor)
  );
  const [threadOverridden, setThreadOverridden] = useState(false);
  const [fontStyle, setFontStyle] = useState<EmbroideryFontStyle>("Serif");
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const handleSelectColor = (colorName: GarmentColor) => {
    setSelectedColor(colorName);
    if (!threadOverridden) {
      setThreadColor(getDefaultThreadForCoatColor(colorName));
    }
  };

  const formattedEmbroidery = formatEmbroiderySpec(
    embroidery,
    threadColor,
    fontStyle
  );

  const handleAdd = () => {
    if (!product.inStock) return;
    onAddToCart({
      product,
      color: selectedColor,
      size: selectedSize,
      embroidery: formattedEmbroidery,
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const whatsappUrl = buildProductWhatsAppUrl({
    productName: product.name,
    size: selectedSize,
    color: selectedColor,
    embroidery: formattedEmbroidery,
    pricePKR: product.pricePKR,
    whatsappNumber,
  });

  const showLivePreview = previewExpanded || embroidery.trim().length > 0;

  return (
    <>
      <article className="group flex flex-col overflow-hidden rounded-xl border border-[#5A1628]/12 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5A1628]/25 hover:shadow-md">
        {/* Product Image Stage */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF6F7]">
          <ProductVisual
            src={product.image}
            alt={`${product.name} in ${selectedColor}`}
            selectedColor={selectedColor}
          />

          {onToggleWishlist && (
            <button
              type="button"
              disabled={wishlistBusy}
              onClick={() =>
                onToggleWishlist(product, selectedColor, selectedSize)
              }
              aria-label={
                isWishlisted
                  ? `Remove ${product.name} from favorites`
                  : `Save ${product.name} to favorites`
              }
              aria-pressed={isWishlisted}
              title={isWishlisted ? "Saved in Favorites" : "Save to Favorites"}
              className={`absolute top-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-xs transition-all ${
                isWishlisted
                  ? "border-[#5A1628]/25 bg-white text-[#5A1628] scale-105"
                  : "border-[#5A1628]/15 bg-white/90 text-[#1E191B]/70 hover:scale-105 hover:bg-white hover:text-[#5A1628]"
              } disabled:opacity-60`}
            >
              <Heart
                className={`h-4 w-4 transition-colors ${
                  isWishlisted ? "fill-[#5A1628] text-[#5A1628]" : ""
                }`}
                aria-hidden="true"
              />
            </button>
          )}

          {!product.inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-[2px]">
              <span className="rounded-md border border-[#5A1628]/25 bg-white px-3 py-1 text-xs font-semibold tracking-wide text-[#5A1628]">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* Product Body */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#1E191B]/55">
            <span className="font-medium tracking-wide text-[#7A1C32]">
              {product.category}
            </span>
            {product.badge && (
              <span className="font-medium text-[#1E191B]/65">
                · {product.badge}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-baseline justify-between gap-3">
            <h3 className="font-display text-xl font-semibold leading-snug text-[#1E191B]">
              {product.name}
            </h3>
            <span className="font-mono-num text-[15px] font-semibold text-[#5A1628] whitespace-nowrap shrink-0">
              {formatPKR(product.pricePKR)}
            </span>
          </div>

          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#1E191B]/70">
            {product.description}
          </p>

          {/* Customization Controls */}
          <div className="mt-4 space-y-3 border-t border-[#5A1628]/10 pt-3.5">
            {/* Color Swatches */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#1E191B]/75">
                Color: <strong className="text-[#1E191B]">{selectedColor}</strong>
              </span>
              <div
                className="flex items-center gap-2"
                role="group"
                aria-label={`Color options for ${product.name}`}
              >
                {product.colors.map((colorName) => {
                  const swatch =
                    COLOR_PALETTE.find((c) => c.name === colorName) ??
                    COLOR_PALETTE[0];
                  const active = selectedColor === colorName;
                  return (
                    <button
                      key={colorName}
                      type="button"
                      onClick={() => handleSelectColor(colorName)}
                      aria-label={`Select color ${colorName} for ${product.name}`}
                      aria-pressed={active}
                      className={`h-6 w-6 rounded-full transition-transform ${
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

            {/* Size Selector */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#1E191B]/75">
                Size
              </span>
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label={`Size options for ${product.name}`}
              >
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      aria-label={`Select size ${size} for ${product.name}`}
                      aria-pressed={active}
                      className={`min-w-[34px] rounded-md border px-2 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#5A1628] bg-[#5A1628] text-white"
                          : "border-[#5A1628]/15 bg-white text-[#1E191B]/80 hover:border-[#5A1628]/40 hover:bg-[#F8ECEF]"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Custom Pocket Embroidery + Live Pocket Visual Preview */}
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor={`embroidery-${product.id}`}
                  className="block text-xs font-medium text-[#1E191B]/75"
                >
                  Custom Pocket Embroidery{" "}
                  <span className="font-normal text-[#1E191B]/45">
                    (Optional)
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setPreviewExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A1C32] hover:text-[#5A1628]"
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {showLivePreview && !embroidery.trim()
                      ? "Hide Preview"
                      : "Pocket Preview"}
                  </span>
                </button>
              </div>
              <input
                id={`embroidery-${product.id}`}
                type="text"
                maxLength={40}
                value={embroidery}
                onChange={(e) => setEmbroidery(e.target.value)}
                placeholder="e.g. Dr. Ayesha / Pharm-D"
                className="w-full rounded-lg border border-[#5A1628]/15 bg-[#F8ECEF]/35 px-3 py-2 text-xs text-[#1E191B] placeholder:text-[#1E191B]/40 focus:border-[#5A1628] focus:bg-white focus:outline-none"
              />

              {showLivePreview && (
                <EmbroideryPreview
                  coatColor={selectedColor}
                  embroideryText={embroidery}
                  threadColor={threadColor}
                  fontStyle={fontStyle}
                  onChangeThreadColor={(nextThread) => {
                    setThreadOverridden(true);
                    setThreadColor(nextThread);
                  }}
                  onChangeFontStyle={setFontStyle}
                  onOpenStudio={() => setStudioOpen(true)}
                />
              )}
            </div>
          </div>

          {/* Dual Action Buttons */}
          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-4">
            <button
              type="button"
              disabled={!product.inStock}
              onClick={handleAdd}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                !product.inStock
                  ? "cursor-not-allowed bg-[#1E191B]/10 text-[#1E191B]/40"
                  : justAdded
                  ? "bg-[#7A1C32] text-white"
                  : "bg-[#5A1628] text-white hover:bg-[#7A1C32]"
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{product.inStock ? "Add to Cart" : "Out of Stock"}</span>
                </>
              )}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Order ${product.name} on WhatsApp`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#5A1628]/25 bg-[#F8ECEF] px-3 py-2.5 text-xs font-semibold text-[#5A1628] whitespace-nowrap transition-colors hover:bg-[#F3DCE2]"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Order on WhatsApp</span>
            </a>
          </div>
        </div>
      </article>

      <EmbroideryStudioModal
        open={studioOpen}
        onClose={() => setStudioOpen(false)}
        product={product}
        selectedColor={selectedColor}
        onSelectColor={handleSelectColor}
        selectedSize={selectedSize}
        onSelectSize={setSelectedSize}
        embroidery={embroidery}
        onChangeEmbroidery={setEmbroidery}
        threadColor={threadColor}
        onChangeThreadColor={(nextThread) => {
          setThreadOverridden(true);
          setThreadColor(nextThread);
        }}
        fontStyle={fontStyle}
        onChangeFontStyle={setFontStyle}
        onAddToCart={handleAdd}
      />
    </>
  );
}
