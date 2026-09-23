import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import usePrefersReducedMotion from "../hooks/usePrefersReducedMotion";

// Illustrative — not a real scan. Dramatizes the pipeline's actual
// differentiator: it doesn't read the MLO clock position in isolation, it
// cross-references the CC quadrant against it (MULD correction) to land on
// one final answer. Two abstract views, a cross-reference pulse between
// them, and a readout that assembles itself the same way the real result
// panel does.
const CC_CENTER = { x: 90, y: 95 };
const CC_NIPPLE = { x: 142, y: 95 };
const CC_MASS = { x: 101, y: 71 };

const MLO_ORIGIN = { x: 250, y: 95 };
const MLO_NIPPLE = { x: 298, y: 95 };
const MLO_MASS = { x: 273, y: 67 };

export default function DualViewVisual() {
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef(null);
  const ccShapeRef = useRef(null);
  const mloShapeRef = useRef(null);
  const chestWallRef = useRef(null);
  const ccAxisRef = useRef(null);
  const ccNippleRef = useRef(null);
  const mloNippleRef = useRef(null);
  const ccMassRef = useRef(null);
  const mloMassRef = useRef(null);
  const mloMassGlowRef = useRef(null);
  const handRef = useRef(null);
  const pulseRef = useRef(null);
  const readoutRefs = useRef([]);

  readoutRefs.current = [];
  function registerReadout(el) {
    if (el && !readoutRefs.current.includes(el)) readoutRefs.current.push(el);
  }

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const dur = reducedMotion ? 0.01 : undefined;

      [ccShapeRef.current, mloShapeRef.current, chestWallRef.current, ccAxisRef.current].forEach((el) => {
        if (!el) return;
        const len = el.getTotalLength();
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
      });
      // GSAP's px-based transformOrigin resolves against the element's
      // rendered CSS box, not the SVG's viewBox user-space — on a scaled,
      // responsive SVG that silently rotates around the wrong point. Drive
      // the hand with SVG's own rotate(angle, cx, cy) transform instead,
      // which is unambiguous regardless of render size.
      const handAngle = { value: -55 };
      const setHandAngle = () =>
        handRef.current?.setAttribute("transform", `rotate(${handAngle.value} ${MLO_ORIGIN.x} ${MLO_ORIGIN.y})`);
      setHandAngle();

      gsap.set([ccNippleRef.current, mloNippleRef.current, ccMassRef.current, mloMassRef.current], {
        scale: 0,
        transformOrigin: "center",
      });
      const readouts = readoutRefs.current;
      gsap.set(readouts, { opacity: 0, y: 6 });

      const tl = gsap.timeline({ defaults: { ease: "power2.out" }, delay: 0.1 });
      tl.to(ccShapeRef.current, { strokeDashoffset: 0, duration: dur ?? 0.65 })
        .to(mloShapeRef.current, { strokeDashoffset: 0, duration: dur ?? 0.65 }, dur ? "<" : "-=0.45")
        .to(chestWallRef.current, { strokeDashoffset: 0, duration: dur ?? 0.4 }, dur ? "<" : "-=0.1")
        .to(ccAxisRef.current, { strokeDashoffset: 0, duration: dur ?? 0.4 }, dur ? "<" : "<")
        .to([ccNippleRef.current, mloNippleRef.current], { scale: 1, duration: dur ?? 0.25 }, dur ? "<" : "-=0.1")
        .to([ccMassRef.current, mloMassRef.current], { scale: 1, duration: dur ?? 0.3, ease: "back.out(2)" }, dur ? "<" : "-=0.05")
        .to(handAngle, { value: 39, duration: dur ?? 0.9, ease: "power3.out", onUpdate: setHandAngle }, dur ? "<" : "-=0.1");

      readouts.forEach((el, i) => {
        tl.to(el, { opacity: 1, y: 0, duration: dur ?? 0.32 }, i === 0 ? (dur ? "<" : "-=0.1") : dur ? "<" : "-=0.16");
      });

      if (!reducedMotion) {
        gsap.to([ccMassRef.current, mloMassRef.current], {
          scale: 1.18,
          duration: 1.6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          transformOrigin: "center",
          delay: 1.6,
        });
        gsap.to(mloMassGlowRef.current, {
          opacity: 0.55,
          scale: 1.3,
          duration: 1.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          transformOrigin: "center",
          delay: 1.8,
        });

        if (pulseRef.current) {
          gsap.set(pulseRef.current, { x: CC_MASS.x, y: CC_MASS.y, opacity: 0 });
          gsap.to(pulseRef.current, {
            keyframes: [
              { x: CC_MASS.x, y: CC_MASS.y, opacity: 0, duration: 0.01 },
              { opacity: 1, duration: 0.15 },
              { x: MLO_ORIGIN.x, y: MLO_ORIGIN.y, opacity: 1, duration: 1.1, ease: "power1.inOut" },
              { opacity: 0, duration: 0.2 },
            ],
            repeat: -1,
            repeatDelay: 0.9,
            delay: 2.2,
          });
        }
      }
    }, rootRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div className="dual-view" ref={rootRef}>
      <svg viewBox="0 0 360 190" className="dual-view__svg" role="img" aria-label="Illustrative diagram of CC and MLO cross-referencing">
        <line
          x1={CC_MASS.x}
          y1={CC_MASS.y}
          x2={MLO_ORIGIN.x}
          y2={MLO_ORIGIN.y}
          stroke="var(--accent)"
          strokeWidth="1.2"
          strokeDasharray="1 5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <circle ref={pulseRef} r="3.2" fill="var(--accent-strong)" opacity="0" />

        <path
          ref={ccShapeRef}
          d="M38 95 C58 55 122 55 142 95 C122 135 58 135 38 95 Z"
          stroke="var(--slate)"
          strokeWidth="1.6"
          fill="none"
        />
        <path
          ref={ccAxisRef}
          d={`M30 ${CC_CENTER.y}H156`}
          stroke="var(--accent)"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          opacity="0.5"
        />
        <circle ref={ccNippleRef} cx={CC_NIPPLE.x} cy={CC_NIPPLE.y} r="3.4" fill="var(--coral-strong)" />
        <circle ref={ccMassRef} cx={CC_MASS.x} cy={CC_MASS.y} r="9" fill="var(--coral-wash)" stroke="var(--coral-strong)" strokeWidth="1.3" />
        <text x="26" y="40" fontFamily="'JetBrains Mono', monospace" fontSize="10.5" fill="var(--text-faint)">CC</text>

        <path
          ref={mloShapeRef}
          d="M260 40c28 17 42 39 42 55s-14 38-42 55c-28-17-42-39-42-55s14-38 42-55Z"
          stroke="var(--slate)"
          strokeWidth="1.6"
          fill="none"
        />
        <path
          ref={chestWallRef}
          d="M232 42L268 148"
          stroke="var(--slate)"
          strokeWidth="1.2"
          opacity="0.55"
        />
        <circle cx={MLO_ORIGIN.x} cy={MLO_ORIGIN.y} r="2.2" fill="var(--slate)" />
        <circle ref={mloNippleRef} cx={MLO_NIPPLE.x} cy={MLO_NIPPLE.y} r="3.4" fill="var(--coral-strong)" />
        <circle ref={mloMassGlowRef} cx={MLO_MASS.x} cy={MLO_MASS.y} r="15" fill="var(--coral)" opacity="0.28" />
        <circle ref={mloMassRef} cx={MLO_MASS.x} cy={MLO_MASS.y} r="9" fill="var(--coral-wash)" stroke="var(--coral-strong)" strokeWidth="1.3" />
        <line
          ref={handRef}
          x1={MLO_ORIGIN.x}
          y1={MLO_ORIGIN.y}
          x2={MLO_ORIGIN.x}
          y2={MLO_ORIGIN.y - 42}
          stroke="var(--accent-strong)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <text x="288" y="40" fontFamily="'JetBrains Mono', monospace" fontSize="10.5" fill="var(--text-faint)">MLO</text>
      </svg>

      <div className="dual-view__readout mono">
        <span ref={registerReadout} className="dual-view__chip dual-view__chip--slate">
          CC &middot; Outer
        </span>
        <span ref={registerReadout} className="dual-view__arrow">
          +
        </span>
        <span ref={registerReadout} className="dual-view__chip dual-view__chip--slate">
          MLO raw &middot; 2:56
        </span>
        <span ref={registerReadout} className="dual-view__arrow">
          &rarr;
        </span>
        <span ref={registerReadout} className="dual-view__chip dual-view__chip--final">
          Upper Outer &middot; 3:04
        </span>
      </div>
    </div>
  );
}
