import { Heart, MessageCircle } from "lucide-react";
import { BRAND_INFO, BUSINESS_WHATSAPP } from "../config";
import { buildGeneralWhatsAppUrl, formatPKR } from "../utils/whatsapp";
import { BrandLogo } from "./BrandLogo";

interface FooterProps {
  onOpenTracking: () => void;
  onOpenAdmin: () => void;
  whatsappNumber?: string;
  freeDeliveryThresholdPKR?: number;
}

export function Footer({
  onOpenTracking,
  onOpenAdmin,
  whatsappNumber,
  freeDeliveryThresholdPKR = BRAND_INFO.freeDeliveryThresholdPKR,
}: FooterProps) {
  const resolvedWhatsapp = (whatsappNumber ?? "").trim() || BUSINESS_WHATSAPP;

  return (
    <footer className="no-print border-t border-[#5A1628]/10 bg-[#FAF6F7]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <BrandLogo size="lg" showSubtitle />
            <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] text-[#7A1C32]">
              <Heart className="h-3 w-3 fill-[#F3DCE2] text-[#5A1628]" aria-hidden="true" />
              {BRAND_INFO.tagline.toUpperCase()}
            </p>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#1E191B]/70">
              Designer medical labcoats, tailored scrubs, and bespoke Pharm-D
              atelier editions crafted for clinical excellence across Pakistan.
            </p>
          </div>

          <div className="space-y-2 text-xs text-[#1E191B]/75">
            <p className="font-semibold text-[#5A1628]">Customer Care</p>
            <div className="flex flex-col items-start gap-1.5">
              <button
                type="button"
                onClick={onOpenTracking}
                className="hover:text-[#5A1628] hover:underline"
              >
                Track Your Order
              </button>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-[#5A1628] hover:underline"
              >
                Admin Order Portal
              </button>
              <a
                href={buildGeneralWhatsAppUrl(resolvedWhatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#5A1628] hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp Atelier (+{resolvedWhatsapp})
              </a>
            </div>
          </div>

          <div className="space-y-2 text-xs text-[#1E191B]/75">
            <p className="font-semibold text-[#5A1628]">Atelier Promise</p>
            <p>Custom Pocket Embroidery (Doctor / Pharm-D Nameplates)</p>
            <p>Cash on Delivery &amp; Bank Transfer Nationwide</p>
            <p>
              Complimentary Shipping on Orders Above{" "}
              {formatPKR(freeDeliveryThresholdPKR)}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[#5A1628]/10 pt-6 pb-14 text-xs text-[#1E191B]/55 sm:flex-row sm:pb-2 sm:pr-44">
          <p>© {new Date().getFullYear()} FAIQORA MED™. All rights reserved.</p>
          <p>Designer Labcoats · Wear Your Profession</p>
        </div>
      </div>
    </footer>
  );
}
