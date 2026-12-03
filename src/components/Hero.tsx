import { ArrowRight, Heart, MessageCircle } from "lucide-react";
import { BRAND_INFO, HERO_IMAGE_PATH } from "../config";
import { buildGeneralWhatsAppUrl, formatPKR } from "../utils/whatsapp";

interface HeroProps {
  whatsappNumber?: string;
  freeDeliveryThresholdPKR?: number;
}

export function Hero({
  whatsappNumber,
  freeDeliveryThresholdPKR = BRAND_INFO.freeDeliveryThresholdPKR,
}: HeroProps) {
  const scrollToCatalog = () => {
    const el = document.getElementById("catalog");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="relative overflow-hidden border-b border-[#5A1628]/10 bg-white">
      {/* Subtle architectural blush arch accent in background */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 z-0 h-[420px] w-[420px] rounded-full bg-[#F8ECEF]/60 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl items-stretch gap-10 px-4 py-10 sm:px-6 md:py-14 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
        {/* Left Editorial Column */}
        <div className="flex flex-col justify-center lg:col-span-7">
          <div className="mb-4 flex items-center gap-2.5 text-xs font-semibold tracking-[0.22em] text-[#5A1628]">
            <span>{BRAND_INFO.subLabel}</span>
            <span aria-hidden="true" className="text-[#5A1628]/35">
              ·
            </span>
            <span className="inline-flex items-center gap-1 tracking-normal font-medium text-[#7A1C32]">
              <Heart className="h-3.5 w-3.5 fill-[#F3DCE2] text-[#5A1628]" aria-hidden="true" />
              Tailored Clinical Atelier
            </span>
          </div>

          <h1
            className="font-display text-[clamp(2.65rem,4.8vw,4.5rem)] font-semibold leading-[1.03] tracking-tight text-[#1E191B]"
            style={{ textWrap: "balance" }}
          >
            Wear Your{" "}
            <span className="italic text-[#5A1628]">Profession</span>
            <svg
              viewBox="0 0 36 28"
              className="ml-2.5 inline-block h-7 w-8 -translate-y-1 text-[#7A1C32]"
              aria-hidden="true"
            >
              <path
                d="M18 24.5C18 24.5 4 15.6 4 8.2C4 4.8 6.8 2 10.2 2C12.7 2 14.9 3.4 16 5.4L18 8.8L20 5.4C21.1 3.4 23.3 2 25.8 2C29.2 2 32 4.8 32 8.2C32 15.6 18 24.5 18 24.5Z"
                fill="#F3DCE2"
                stroke="#5A1628"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#1E191B]/75 sm:text-[17px]">
            Architectural tailoring meets breathable clinical comfort. Crafted for
            physicians, pharmacists, and Pharm-D scholars who carry clinical grace
            from morning ward rounds to evening dispensing labs.
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5A1628] px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap transition-all duration-200 hover:bg-[#7A1C32] active:scale-[0.99]"
            >
              <span>Shop Collection</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <a
              href={buildGeneralWhatsAppUrl(whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-[#5A1628]/25 bg-[#F8ECEF] px-6 py-3.5 text-sm font-semibold text-[#5A1628] whitespace-nowrap transition-colors duration-200 hover:bg-[#F3DCE2]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Order on WhatsApp</span>
            </a>
          </div>

          {/* Three Brand Pillars */}
          <div className="mt-9 flex flex-wrap items-center gap-2.5">
            {BRAND_INFO.pillars.map((pillar) => (
              <span
                key={pillar}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#5A1628]/15 bg-[#F8ECEF] px-4 py-1.5 text-xs font-semibold text-[#5A1628]"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#7A1C32]"
                  aria-hidden="true"
                />
                {pillar}
              </span>
            ))}
          </div>

          {/* Subtle Nationwide Assurance Line */}
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#5A1628]/10 pt-5 text-xs text-[#1E191B]/65">
            <span>Custom Pocket Embroidery Available</span>
            <span aria-hidden="true">·</span>
            <span>Nationwide Cash on Delivery</span>
            <span aria-hidden="true">·</span>
            <span>Free Delivery Over {formatPKR(freeDeliveryThresholdPKR)}</span>
          </div>
        </div>

        {/* Right Architectural Arch Frame */}
        <div className="flex items-stretch lg:col-span-5">
          <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-t-[200px] rounded-b-2xl border border-[#5A1628]/15 bg-[#F8ECEF] lg:max-w-none">
            <img
              src={HERO_IMAGE_PATH}
              alt="FAIQORA MED designer white lab coat with subtle burgundy lapel stitching worn in an arched studio"
              referrerPolicy="no-referrer"
              className="h-[400px] w-full object-cover object-top sm:h-[460px] lg:h-full lg:min-h-[470px]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E191B]/80 via-[#1E191B]/35 to-transparent p-5 text-white">
              <p className="text-[11px] font-medium tracking-[0.18em] text-[#F3DCE2]">
                PHARM-D & CLINICAL ATELIER
              </p>
              <p className="font-display mt-0.5 text-xl font-semibold">
                Tailored Silhouette · Bespoke Monogramming
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
