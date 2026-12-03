export const BUSINESS_WHATSAPP = "923456772217";

export const BRAND_INFO = {
  name: "FAIQORA MED™",
  subLabel: "DESIGNER LABCOATS",
  tagline: "Wear Your Profession",
  pillars: [
    "Premium Quality",
    "Trendy Designs",
    "For Every Pharm-D Girl",
  ],
  freeDeliveryThresholdPKR: 8000,
  standardDeliveryFeePKR: 250,
} as const;

export const HERO_IMAGE_PATH = "/src/assets/images/hero_arch_labcoat_1796294701570.jpg";

export const COLOR_PALETTE = [
  { name: "White" as const, hex: "#FFFFFF", border: "#D6CCD0" },
  { name: "Burgundy" as const, hex: "#5A1628", border: "#5A1628" },
  { name: "Blush" as const, hex: "#E6B8C4", border: "#D49AA9" },
  { name: "Navy" as const, hex: "#1B2A4A", border: "#1B2A4A" },
];

export const PROMO_CODES: Record<
  string,
  { code: string; type: "percent" | "fixed"; value: number; label: string }
> = {
  PHARMD10: {
    code: "PHARMD10",
    type: "percent",
    value: 10,
    label: "10% Pharm-D Student Privilege",
  },
  WELCOME15: {
    code: "WELCOME15",
    type: "percent",
    value: 15,
    label: "15% First Order Welcome",
  },
  FAIQORA500: {
    code: "FAIQORA500",
    type: "fixed",
    value: 500,
    label: "Rs. 500 Atelier Credit",
  },
};
