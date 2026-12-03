import React from "react";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  className = "",
}) => {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Monograma HR inclinado */}
      <svg
        width={compact ? 38 : 44}
        height={compact ? 26 : 30}
        viewBox="0 0 64 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* H */}
        <path
          d="M11 4H18.5L15.6 16.5H25.2L28.1 4H35.6L28.6 35H21.1L24 22.2H14.4L11.5 35H4L11 4Z"
          fill="#F2F6FB"
        />
        {/* R azul eléctrico */}
        <path
          d="M36.5 4H51.5C57.2 4 60.6 7.4 59.4 13C58.4 17.4 55.2 20.1 50.4 21.1L56 35H47.6L42.8 22.1H39.8L37 35H29.6L36.5 4ZM41.1 16.4H48.2C50.7 16.4 52.1 15.3 52.5 13.4C52.9 11.4 51.8 10.3 49.4 10.3H42.4L41.1 16.4Z"
          fill="#0A7CFF"
        />
      </svg>

      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display italic font-black tracking-[0.06em] text-[15px] sm:text-[17px] text-[#F2F6FB] leading-[0.95] uppercase">
            HURIOS
          </span>
          <span className="inline-flex items-center gap-1.5 leading-[0.95]">
            <span className="font-display italic font-black tracking-[0.08em] text-[13px] sm:text-[15px] text-[#0A7CFF] uppercase">
              RALLY
            </span>
            {/* Banderín ajedrezado en perspectiva */}
            <svg
              width="24"
              height="12"
              viewBox="0 0 24 12"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <g transform="skewX(-18)">
                <rect x="4" y="1" width="4" height="4" fill="#F2F6FB" />
                <rect x="12" y="1" width="4" height="4" fill="#F2F6FB" />
                <rect x="20" y="1" width="4" height="4" fill="#F2F6FB" />
                <rect x="8" y="5" width="4" height="4" fill="#F2F6FB" />
                <rect x="16" y="5" width="4" height="4" fill="#F2F6FB" />
              </g>
            </svg>
          </span>
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
