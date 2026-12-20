import * as React from 'react';

/**
 * Original procedural SVG poster illustration used while the lazy-loaded
 * React Three Fiber hero scene initializes, or as the fallback for
 * no-WebGL and prefers-reduced-motion environments.
 * Zero stock photography.
 */
export function YarnBallPoster({
  className,
  label = 'Procedural coiled yarn ball illustration',
}: {
  className?: string;
  label?: string;
}): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 400 320"
      role="img"
      aria-label={label}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="yarnGlow" cx="42%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#FFF9F2" />
          <stop offset="55%" stopColor="#EBC6CC" />
          <stop offset="100%" stopColor="#D99BA6" />
        </radialGradient>
      </defs>
      <rect width="400" height="320" rx="28" fill="#F7EFE5" />
      <ellipse cx="200" cy="264" rx="92" ry="18" fill="#343239" fillOpacity="0.1" />
      <circle cx="200" cy="156" r="94" fill="url(#yarnGlow)" />
      {/* Layered coiled yarn strands */}
      <path
        d="M116 146 C140 82, 260 80, 286 146"
        fill="none"
        stroke="#FFF9F2"
        strokeOpacity="0.85"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M112 168 C148 112, 256 108, 290 166"
        fill="none"
        stroke="#DCD4EF"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M122 194 C156 138, 248 134, 278 192"
        fill="none"
        stroke="#C7D4C0"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M138 220 C172 174, 232 170, 262 218"
        fill="none"
        stroke="#343239"
        strokeOpacity="0.25"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M140 96 C198 136, 224 198, 206 248"
        fill="none"
        stroke="#FFF9F2"
        strokeOpacity="0.65"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Trailing yarn tail */}
      <path
        d="M274 206 C308 226, 326 248, 356 240 C372 236, 378 248, 366 258"
        fill="none"
        stroke="#D99BA6"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}
