import React from "react";

interface BrandMarkProps {
  size?: number;
  surface?: "solid" | "translucent";
  className?: string;
}

export function BrandMark({
  size = 36,
  surface = "solid",
  className = "",
}: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        width="40"
        height="40"
        rx="11"
        fill={
          surface === "translucent"
            ? "rgba(255, 255, 255, 0.14)"
            : "var(--bg-hero-solid)"
        }
      />
      <path
        d="M12 10H30L27.2 16H17.6V19.6H25.5L23 25H17.6V31H11.5L12 10Z"
        fill="#FFFFFF"
      />
      <path
        d="M25.5 25L30.5 31H24.2L21.5 25H25.5Z"
        fill="var(--accent)"
      />
    </svg>
  );
}
