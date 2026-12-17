"use client";

import React from "react";

interface WoodFinialProps {
  side: "left" | "right";
  onClick?: () => void;
  ariaLabel?: string;
  ariaExpanded?: boolean;
}

/**
 * Crisp scalable SVG of a lathe-turned dark walnut scroll finial with an
 * aged brass ferrule collar — shared across both ends of top & bottom rods.
 */
function WoodFinial({ side, onClick, ariaLabel, ariaExpanded }: WoodFinialProps) {
  const isRight = side === "right";
  const gradId = `walnut-grad-${side}`;
  const brassId = `brass-grad-${side}`;

  const svg = (
    <svg
      viewBox="0 0 88 76"
      className={`h-12 w-14 shrink-0 sm:h-14 sm:w-16 ${isRight ? "-scale-x-100" : ""}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c0d05" />
          <stop offset="18%" stopColor="#4c2610" />
          <stop offset="36%" stopColor="#7a421e" />
          <stop offset="52%" stopColor="#582b12" />
          <stop offset="78%" stopColor="#301507" />
          <stop offset="100%" stopColor="#160903" />
        </linearGradient>
        <linearGradient id={brassId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4e3812" />
          <stop offset="28%" stopColor="#b88e3d" />
          <stop offset="48%" stopColor="#e3c06e" />
          <stop offset="75%" stopColor="#8a6522" />
          <stop offset="100%" stopColor="#3a280a" />
        </linearGradient>
      </defs>

      {/* Drop shadow under turned wood */}
      <ellipse cx="44" cy="68" rx="34" ry="5" fill="rgba(0,0,0,0.45)" />

      {/* Outer rounded end tip */}
      <circle cx="13" cy="38" r="8.5" fill={`url(#${gradId})`} stroke="#140803" strokeWidth="1" />

      {/* Bulbous main turned walnut knob */}
      <ellipse cx="29" cy="38" rx="14" ry="18" fill={`url(#${gradId})`} stroke="#160903" strokeWidth="1.2" />
      <path d="M22 25 Q29 22 36 25" stroke="rgba(255,215,160,0.28)" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* Carved neck & collar ridge */}
      <rect x="41" y="27" width="8" height="22" rx="2" fill={`url(#${gradId})`} stroke="#160903" strokeWidth="1" />
      <rect x="49" y="18" width="10" height="40" rx="4" fill={`url(#${gradId})`} stroke="#160903" strokeWidth="1.2" />

      {/* Aged brass ferrule ring seated against the parchment roll */}
      <rect x="59" y="20" width="11" height="36" rx="3" fill={`url(#${brassId})`} stroke="#2b1e06" strokeWidth="1" />
      <line x1="63" y1="22" x2="63" y2="54" stroke="rgba(255,240,185,0.45)" strokeWidth="1" />

      {/* Inner wooden core entering the coiled parchment */}
      <rect x="70" y="23" width="18" height="30" fill={`url(#${gradId})`} />
    </svg>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        aria-expanded={ariaExpanded}
        className={`relative z-10 flex items-center transition-transform duration-150 hover:scale-105 focus:outline-none ${
          isRight ? "-ml-3" : "-mr-3"
        }`}
      >
        {svg}
      </button>
    );
  }

  return (
    <div className={`relative z-10 flex items-center pointer-events-none ${isRight ? "-ml-3" : "-mr-3"}`}>
      {svg}
    </div>
  );
}

interface ScrollRollerProps {
  position: "top" | "bottom";
  onFinialClick?: () => void;
  ariaExpanded?: boolean;
  children?: React.ReactNode;
}

/**
 * Physical wooden scroll roller matching the antique reference:
 * carved dark walnut finials & brass collars at both ends, with the thick
 * coiled parchment cylinder visibly wrapped across the middle.
 */
export default function ScrollRoller({
  position,
  onFinialClick,
  ariaExpanded,
  children,
}: ScrollRollerProps) {
  return (
    <div
      className={`scroll-roller-assembly ${
        position === "top" ? "scroll-roller-top" : "scroll-roller-bottom"
      }`}
    >
      <WoodFinial
        side="left"
        onClick={onFinialClick}
        ariaLabel={onFinialClick ? "Toggle scroll index" : undefined}
        ariaExpanded={ariaExpanded}
      />

      {/* Coiled parchment cylinder wrapped in front of the wooden dowel */}
      <div className="scroll-parchment-roll">
        <div className="scroll-parchment-roll-edge scroll-parchment-roll-edge-left" aria-hidden="true" />
        <div className="scroll-parchment-roll-edge scroll-parchment-roll-edge-right" aria-hidden="true" />
        {children}
      </div>

      <WoodFinial
        side="right"
        onClick={onFinialClick}
        ariaLabel={onFinialClick ? "Toggle scroll index" : undefined}
        ariaExpanded={ariaExpanded}
      />
    </div>
  );
}
