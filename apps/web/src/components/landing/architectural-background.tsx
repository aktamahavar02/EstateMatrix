"use client";

import { cn } from "@niveshghar/ui/lib/utils";

/**
 * ArchitecturalBackground:
 * Renders the exact luxury real-estate atmosphere from the reference:
 * - Warm Ivory base (#F8F1E9)
 * - Fine golden architectural skyline along the bottom horizon
 * - Elegant curved Deep Forest Green (#124638) wave with Champagne Gold (#C99532) trim in the bottom right
 * - Modern luxury apartment building facade on the far right
 * - Soft organic botanical leaves framing the bottom-left corner
 */
export default function ArchitecturalBackground({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none",
        className,
      )}
    >
      {/* 1. Subtle Architectural Skyline Illustration along the bottom horizon */}
      <svg
        className="absolute bottom-0 left-0 right-0 w-full h-[180px] sm:h-[220px] opacity-40"
        viewBox="0 0 1600 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <g stroke="#C99532" strokeWidth="1" strokeOpacity="0.45" strokeLinejoin="round">
          {/* Skyline outlines */}
          <path d="M 0 240 L 0 210 L 40 210 L 40 180 L 70 180 L 70 200 L 110 200 L 110 160 L 140 160 L 140 240" />
          <path d="M 140 240 L 140 190 L 170 190 L 170 150 L 210 150 L 210 170 L 250 170 L 250 130 L 290 130 L 290 240" />
          <path d="M 290 240 L 290 175 L 340 175 L 340 140 L 370 140 L 370 110 L 410 110 L 410 240" />
          <path d="M 410 240 L 410 180 L 460 180 L 460 120 L 510 120 L 510 160 L 550 160 L 550 240" />
          <path d="M 550 240 L 550 190 L 590 190 L 590 135 L 640 135 L 640 90 L 680 90 L 680 240" />
          <path d="M 680 240 L 680 160 L 730 160 L 730 100 L 780 100 L 780 170 L 820 170 L 820 240" />
          <path d="M 820 240 L 820 180 L 870 180 L 870 130 L 910 130 L 910 80 L 950 80 L 950 240" />
          <path d="M 950 240 L 950 170 L 1000 170 L 1000 115 L 1050 115 L 1050 150 L 1100 150 L 1100 240" />
          <path d="M 1100 240 L 1100 190 L 1160 190 L 1160 140 L 1220 140 L 1220 240" />
        </g>
        {/* Subtle grid window markings */}
        <g stroke="#C99532" strokeWidth="0.7" strokeOpacity="0.3" strokeDasharray="2 3">
          <line x1="370" y1="125" x2="410" y2="125" />
          <line x1="370" y1="140" x2="410" y2="140" />
          <line x1="370" y1="155" x2="410" y2="155" />
          <line x1="640" y1="105" x2="680" y2="105" />
          <line x1="640" y1="120" x2="680" y2="120" />
          <line x1="910" y1="100" x2="950" y2="100" />
          <line x1="910" y1="115" x2="950" y2="115" />
        </g>
      </svg>

      {/* 2. Far-Right Modern Residential Building Facade */}
      <div className="absolute -top-12 -right-8 h-[780px] w-[340px] xl:w-[420px] pointer-events-none opacity-85 max-lg:hidden">
        <svg
          viewBox="0 0 450 800"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Building corner column structure */}
          <path d="M 120 0 L 450 0 L 450 800 L 90 800 Z" fill="#EFE8DF" />
          <path d="M 90 0 L 120 0 L 90 800 Z" fill="#E4DCD2" />

          {/* Balcony 1 */}
          <path d="M 110 120 L 450 70 L 450 260 L 110 260 Z" fill="#243A32" opacity="0.9" />
          {/* Glass Railing */}
          <rect x="120" y="200" width="320" height="50" fill="#A5C6BD" opacity="0.4" stroke="#C99532" strokeWidth="1.5" />
          <rect x="140" y="140" width="120" height="60" fill="#F8F1E9" opacity="0.95" />
          {/* Window warm light */}
          <rect x="150" y="145" width="40" height="50" fill="#F3DFB8" opacity="0.8" />
          <rect x="200" y="145" width="40" height="50" fill="#F3DFB8" opacity="0.8" />
          <line x1="110" y1="260" x2="450" y2="260" stroke="#C99532" strokeWidth="3" />

          {/* Balcony 2 */}
          <path d="M 100 290 L 450 240 L 450 430 L 100 430 Z" fill="#243A32" opacity="0.9" />
          <rect x="110" y="370" width="330" height="50" fill="#A5C6BD" opacity="0.4" stroke="#C99532" strokeWidth="1.5" />
          <rect x="135" y="310" width="130" height="60" fill="#F8F1E9" opacity="0.95" />
          <rect x="145" y="315" width="45" height="50" fill="#F3DFB8" opacity="0.8" />
          <rect x="200" y="315" width="45" height="50" fill="#F3DFB8" opacity="0.8" />
          <line x1="100" y1="430" x2="450" y2="430" stroke="#C99532" strokeWidth="3" />

          {/* Balcony 3 */}
          <path d="M 90 460 L 450 410 L 450 600 L 90 600 Z" fill="#243A32" opacity="0.9" />
          <rect x="100" y="540" width="340" height="50" fill="#A5C6BD" opacity="0.4" stroke="#C99532" strokeWidth="1.5" />
          <rect x="130" y="480" width="140" height="60" fill="#F8F1E9" opacity="0.95" />
          <rect x="140" y="485" width="50" height="50" fill="#F3DFB8" opacity="0.8" />
          <rect x="200" y="485" width="50" height="50" fill="#F3DFB8" opacity="0.8" />
          <line x1="90" y1="600" x2="450" y2="600" stroke="#C99532" strokeWidth="3" />

          {/* Balcony 4 */}
          <path d="M 80 630 L 450 580 L 450 780 L 80 780 Z" fill="#243A32" opacity="0.9" />
          <rect x="90" y="710" width="350" height="50" fill="#A5C6BD" opacity="0.4" stroke="#C99532" strokeWidth="1.5" />
          <line x1="80" y1="780" x2="450" y2="780" stroke="#C99532" strokeWidth="3" />

          {/* Architectural corner pillars */}
          <line x1="110" y1="0" x2="80" y2="800" stroke="#C99532" strokeWidth="2" strokeOpacity="0.8" />
          <line x1="120" y1="0" x2="90" y2="800" stroke="#E8E2D8" strokeWidth="1.5" />
        </svg>
      </div>

      {/* 3. Bottom-Right Elegant Curved Wave Shape in Deep Forest Green with Champagne Gold Trim */}
      <div className="absolute -bottom-10 right-0 w-[550px] sm:w-[750px] lg:w-[920px] h-[220px] sm:h-[300px] pointer-events-none">
        <svg
          viewBox="0 0 920 300"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
          preserveAspectRatio="none"
        >
          {/* Main deep green wave body */}
          <path
            d="M 120 300 C 350 280, 520 180, 920 60 L 920 300 Z"
            fill="#124638"
          />
          {/* Secondary dark green depth gradient layer */}
          <path
            d="M 280 300 C 480 290, 640 210, 920 110 L 920 300 Z"
            fill="#0D352B"
            opacity="0.6"
          />
          {/* Champagne Gold Accent Trim Line */}
          <path
            d="M 120 300 C 350 280, 520 180, 920 60"
            stroke="#C99532"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Secondary delicate gold hairline */}
          <path
            d="M 180 300 C 390 285, 550 195, 920 75"
            stroke="#C99532"
            strokeWidth="1"
            strokeOpacity="0.4"
            strokeDasharray="4 6"
          />
        </svg>
      </div>

      {/* 4. Bottom-Left Soft Natural Green Botanical Leaves */}
      <div className="absolute -bottom-10 -left-10 w-[300px] sm:w-[380px] h-[340px] pointer-events-none opacity-85 blur-[0.4px]">
        <svg
          viewBox="0 0 380 340"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Stem 1 */}
          <path d="M 0 340 Q 90 260 140 160" stroke="#124638" strokeWidth="4" strokeLinecap="round" />
          {/* Leaves */}
          <path d="M 60 280 Q 90 240 130 255 Q 90 295 60 280 Z" fill="#245B4D" />
          <path d="M 90 240 Q 140 200 170 220 Q 120 260 90 240 Z" fill="#1B473A" />
          <path d="M 120 190 Q 170 140 210 170 Q 160 210 120 190 Z" fill="#2E6B5B" />
          <path d="M 140 160 Q 180 90 220 120 Q 170 170 140 160 Z" fill="#3D7E6D" />
          <path d="M 110 210 Q 60 170 40 190 Q 75 225 110 210 Z" fill="#2E6B5B" />
          <path d="M 80 260 Q 30 220 10 240 Q 45 275 80 260 Z" fill="#245B4D" />

          {/* Stem 2 */}
          <path d="M 0 300 Q 120 240 220 190" stroke="#124638" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 160 220 Q 230 180 270 210 Q 210 250 160 220 Z" fill="#2E6B5B" />
          <path d="M 220 190 Q 290 140 330 180 Q 260 220 220 190 Z" fill="#3D7E6D" />
          <path d="M 190 205 Q 240 150 280 170 Q 240 220 190 205 Z" fill="#245B4D" />
        </svg>
      </div>
    </div>
  );
}
