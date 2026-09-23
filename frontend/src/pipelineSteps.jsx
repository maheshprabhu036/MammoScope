// Shared pipeline-stage metadata (icon, title, body) — used by the landing
// page's "how it works" walkthrough and the demo page's pre-analysis preview,
// so both surfaces describe the same five stages with the same iconography.
const STEPS = [
  {
    n: "01",
    title: "Chest Wall Detection",
    body:
      "A YOLO segmentation pass locates the chest-wall edge in the MLO view, then a regression line is fit to it — the anatomical reference every downstream measurement is taken from.",
    icon: (
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <circle cx="9" cy="7" r="2" fill="var(--slate)" />
        <circle cx="25" cy="27" r="2" fill="var(--slate)" />
        <path d="M9 7L25 27" stroke="var(--slate)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    n: "02",
    title: "Nipple Position",
    body:
      "The nipple point is estimated from breast-contour geometry and paired against the chest-wall line to resolve left/right breast side automatically — no manual flag required.",
    icon: (
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <circle cx="17" cy="17" r="10" stroke="var(--coral)" strokeWidth="1.2" opacity="0.35" />
        <circle cx="17" cy="17" r="3.2" fill="var(--coral-strong)" />
      </svg>
    ),
  },
  {
    n: "03",
    title: "Quadrant Division",
    body:
      "Perpendicular and horizontal lines through the nipple split the breast into quadrants — perpendicular to the chest wall on MLO, horizontal on CC — the coordinate frame for localization.",
    icon: (
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <circle cx="17" cy="17" r="11" stroke="var(--accent)" strokeWidth="1.2" opacity="0.3" />
        <path d="M17 6.5V27.5M6.5 17H27.5" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    n: "04",
    title: "Mass Detection",
    body:
      "An ensemble U-Net (CLAHE variants + horizontal-flip TTA) segments candidate mass regions on both views, falling back to a secondary model when the primary finds no signal.",
    icon: (
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <circle cx="17" cy="17" r="11" fill="var(--coral-wash)" />
        <path
          d="M17 7.5c3.6 2.2 7.5 4.9 7.5 9.5s-3.9 7.3-7.5 9.5c-3.6-2.2-7.5-4.9-7.5-9.5S13.4 9.7 17 7.5Z"
          stroke="var(--coral-strong)"
          strokeWidth="1.4"
          strokeDasharray="2.6 2.4"
        />
      </svg>
    ),
  },
  {
    n: "05",
    title: "Clock Position",
    body:
      "The mass centroid's angular deviation from 12 o'clock is measured along the chest wall, then MULD-corrected (Medial Up, Lateral Down) against the CC quadrant for a single resolved position.",
    icon: (
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <circle cx="17" cy="17" r="11" stroke="var(--accent)" strokeWidth="1.4" />
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
          const r1 = 8.4;
          const r2 = 9.5;
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={17 + r1 * Math.sin(rad)}
              y1={17 - r1 * Math.cos(rad)}
              x2={17 + r2 * Math.sin(rad)}
              y2={17 - r2 * Math.cos(rad)}
              stroke="var(--accent)"
              strokeWidth="0.9"
              opacity="0.45"
            />
          );
        })}
        <path d="M17 17L21.5 10.5" stroke="var(--coral-strong)" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="17" cy="17" r="1.6" fill="var(--accent)" />
      </svg>
    ),
  },
];

export default STEPS;
