import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import usePrefersReducedMotion from "../hooks/usePrefersReducedMotion";

const STEPS = [
  { id: "chest-wall", label: "Chest Wall" },
  { id: "nipple", label: "Nipple" },
  { id: "quadrant", label: "Quadrant" },
  { id: "mass", label: "Mass" },
  { id: "clock", label: "Clock Position" },
];

function CheckIcon({ pathRef }) {
  return (
    <svg width="13" height="13" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        ref={pathRef}
        d="M4.5 10.5l3.5 3.5L15.5 6"
        stroke="var(--accent)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DotIcon({ dotRef }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
      <circle ref={dotRef} cx="5" cy="5" r="4" fill="var(--coral-strong)" />
    </svg>
  );
}

/**
 * Horizontal reveal choreography over the five conceptual pipeline stages.
 * The backend returns one JSON payload per request (no per-step images), so
 * "reached" here is derived from which real fields the payload actually
 * carries for that stage — this is a presentation/reveal device over the
 * single response, not a claim that steps ran independently.
 *
 * GSAP drives an instrument-like sequential "boot" of each card: card
 * settles in, then (if confirmed) the checkmark stroke draws itself in,
 * then the connector to the next card extends — evoking a status line
 * confirming itself step by step rather than a decorative entrance.
 */
export default function StepTracker({ stepStates }) {
  const itemRefs = useRef([]);
  const checkRefs = useRef([]);
  const dotRefs = useRef([]);
  const connectorRefs = useRef([]);
  const reducedMotion = usePrefersReducedMotion();

  itemRefs.current = [];
  checkRefs.current = [];
  dotRefs.current = [];
  connectorRefs.current = [];

  useLayoutEffect(() => {
    const items = itemRefs.current;
    const checks = checkRefs.current;
    const dots = dotRefs.current;
    const connectors = connectorRefs.current;
    if (!items.length) return;

    const ctx = gsap.context(() => {
      const dur = reducedMotion ? 0.01 : undefined;
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      gsap.set(items, { opacity: 0, y: 10 });
      gsap.set(connectors, { scaleX: 0, transformOrigin: "left center" });
      checks.forEach((path) => {
        if (!path) return;
        const len = path.getTotalLength();
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      });
      gsap.set(dots, { scale: 0 });

      items.forEach((item, i) => {
        if (!item) return;
        const state = stepStates[i];
        const label = { opacity: state.status === "pending" ? 0.45 : state.status === "attention" ? 0.85 : 1 };

        tl.to(
          item,
          { opacity: label.opacity, y: 0, duration: dur ?? 0.42 },
          i === 0 ? 0 : `-=${dur ? 0.009 : 0.24}`
        );

        if (state.status === "confirmed" && checks[i]) {
          tl.to(checks[i], { strokeDashoffset: 0, duration: dur ?? 0.32, ease: "power1.inOut" }, "<+=0.05");
        } else if (state.status === "attention" && dots[i]) {
          tl.to(dots[i], { scale: 1, duration: dur ?? 0.28, ease: "back.out(1.4)" }, "<+=0.05");
        }

        if (connectors[i]) {
          tl.to(connectors[i], { scaleX: 1, duration: dur ?? 0.2 }, "<+=0.04");
        }
      });
    });

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepStates, reducedMotion]);

  return (
    <ol className="step-tracker" aria-label="Pipeline stages">
      {STEPS.map((step, i) => {
        const state = stepStates[i];
        return (
          <li
            key={step.id}
            ref={(el) => (itemRefs.current[i] = el)}
            className={`step-tracker__item step-tracker__item--${state.status}`}
          >
            <div className="step-tracker__node">
              <span className="step-tracker__index mono">{String(i + 1).padStart(2, "0")}</span>
              {state.status === "confirmed" ? (
                <CheckIcon pathRef={(el) => (checkRefs.current[i] = el)} />
              ) : state.status === "attention" ? (
                <DotIcon dotRef={(el) => (dotRefs.current[i] = el)} />
              ) : null}
            </div>
            <span className="step-tracker__label">{step.label}</span>
            <span className="step-tracker__caption">{state.caption}</span>
            {i < STEPS.length - 1 && (
              <span
                className="step-tracker__connector"
                ref={(el) => (connectorRefs.current[i] = el)}
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
