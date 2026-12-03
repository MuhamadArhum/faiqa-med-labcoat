interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  subtitleText?: string;
}

export function BrandEmblem({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#5A1628" />
      {/* Inner Atelier Arch */}
      <path
        d="M11 49V27.5C11 16.178 20.402 7 32 7C43.598 7 53 16.178 53 27.5V49C53 52.866 49.866 56 46 56H18C14.134 56 11 52.866 11 49Z"
        stroke="#F3DCE2"
        strokeOpacity="0.38"
        strokeWidth="1.5"
      />
      {/* Clinical Cross Crest */}
      <path
        d="M32 13.5V21.5M28 17.5H36"
        stroke="#F3DCE2"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {/* Tailored Labcoat Notched Lapels */}
      <path
        d="M20 20L32 41L44 20"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 26L25 32.5L22 47M46.5 26L39 32.5L42 47"
        stroke="#F3DCE2"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Couture Stitch Placket */}
      <line
        x1="32"
        y1="41"
        x2="32"
        y2="51"
        stroke="#F3DCE2"
        strokeOpacity="0.6"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="46.5" r="2" fill="#FFFFFF" />
    </svg>
  );
}

export function BrandLogo({
  size = "md",
  showSubtitle = false,
  subtitleText = "DESIGNER LABCOATS",
}: BrandLogoProps) {
  const iconSize =
    size === "sm"
      ? "h-7 w-7 sm:h-9 sm:w-9"
      : size === "lg"
      ? "h-11 w-11"
      : "h-9 w-9";

  const titleSize =
    size === "sm"
      ? "text-[15px] sm:text-xl"
      : size === "lg"
      ? "text-2xl sm:text-3xl"
      : "text-xl sm:text-2xl";

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5">
      <BrandEmblem className={`${iconSize} shrink-0 shadow-xs`} />
      <span className="flex flex-col text-left leading-none">
        <span
          className={`font-display ${titleSize} font-bold tracking-tight text-[#5A1628] whitespace-nowrap`}
        >
          FAIQORA MED™
        </span>
        {showSubtitle && (
          <span className="mt-0.5 text-[9px] font-semibold tracking-[0.22em] text-[#7A1C32] uppercase whitespace-nowrap">
            {subtitleText}
          </span>
        )}
      </span>
    </span>
  );
}
