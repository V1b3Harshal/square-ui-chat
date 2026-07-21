import { getSvgPath } from "figma-squircle";

export default function GlobalSquircles() {
  // 0.6 matches Figma's standard corner smoothing (Apple iOS standard)
  const squircleSm = getSvgPath({ width: 100, height: 100, cornerRadius: 8, cornerSmoothing: 0.6 });
  const squircleMd = getSvgPath({ width: 100, height: 100, cornerRadius: 16, cornerSmoothing: 0.6 });
  const squircleLg = getSvgPath({ width: 100, height: 100, cornerRadius: 24, cornerSmoothing: 0.6 });
  const squircleXl = getSvgPath({ width: 100, height: 100, cornerRadius: 32, cornerSmoothing: 0.6 });

  return (
    <svg className="absolute pointer-events-none opacity-0 h-0 w-0" aria-hidden="true">
      <defs>
        {/* objectBoundingBox makes the mask responsive, scaling dynamically to any layout size */}
        {/* transform="scale(0.01)" normalizes the 100x100 path coordinates to 0-1 scale */}
        <clipPath id="squircle-sm" clipPathUnits="objectBoundingBox">
          <path d={squircleSm} transform="scale(0.01)" />
        </clipPath>
        <clipPath id="squircle-md" clipPathUnits="objectBoundingBox">
          <path d={squircleMd} transform="scale(0.01)" />
        </clipPath>
        <clipPath id="squircle-lg" clipPathUnits="objectBoundingBox">
          <path d={squircleLg} transform="scale(0.01)" />
        </clipPath>
        <clipPath id="squircle-xl" clipPathUnits="objectBoundingBox">
          <path d={squircleXl} transform="scale(0.01)" />
        </clipPath>
      </defs>
    </svg>
  );
}
