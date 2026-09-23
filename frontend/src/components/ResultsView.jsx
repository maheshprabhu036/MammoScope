import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import StatusPill from "./StatusPill";
import StepTracker from "./StepTracker";
import usePrefersReducedMotion from "../hooks/usePrefersReducedMotion";
import STEPS from "../pipelineSteps";

function PanelIcon({ step }) {
  return (
    <span className="pipeline-panel__icon" aria-hidden="true">
      {step.icon}
    </span>
  );
}

function parseMuldReason(reason) {
  if (!reason) return null;
  const match = reason.match(/CC View is (.+?)\.\s*MULD shift:\s*(UP|DOWN),\s*toward (\d+) o'clock\.?/i);
  if (!match) return { applied: false, text: reason };
  const [, basis, direction, targetHour] = match;
  return { applied: true, basis, direction: direction.toUpperCase(), targetHour };
}

function MuldReasoning({ reason }) {
  const parsed = parseMuldReason(reason);
  if (!parsed) return null;

  if (!parsed.applied) {
    return <p className="muld-reason muld-reason--none">{parsed.text}</p>;
  }

  const isUp = parsed.direction === "UP";
  return (
    <div className="muld-reason">
      <span className="muld-reason__basis">{parsed.basis} CC view</span>
      <span className={`muld-reason__shift ${isUp ? "muld-reason__shift--up" : "muld-reason__shift--down"}`}>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path
            d={isUp ? "M6 10V2M6 2L2.5 5.5M6 2l3.5 3.5" : "M6 2v8M6 10l-3.5-3.5M6 10l3.5-3.5"}
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        shifted {parsed.direction.toLowerCase()}
      </span>
      <span className="muld-reason__target mono">toward {parsed.targetHour}:00</span>
    </div>
  );
}

function DetectionRow({ label, detected, conf, massClass, numPasses }) {
  const pct = Math.max(0, Math.min(1, conf ?? 0)) * 100;
  const tone = detected ? (conf >= 0.5 ? "success" : "warning") : "neutral";
  return (
    <div className="detection-row">
      <div className="detection-row__main">
        <span className="detection-row__label">{label}</span>
        {detected ? (
          <>
            <span className="detection-row__mass-dot" aria-hidden="true" />
            <StatusPill tone={tone}>Detected</StatusPill>
            <span className="mono detection-row__prob">{(conf * 100).toFixed(1)}%</span>
            {numPasses > 1 && (
              <span className="detection-row__variant">
                Confirmed by {numPasses} passes
              </span>
            )}
          </>
        ) : (
          <StatusPill tone="neutral">No mass detected</StatusPill>
        )}
      </div>
      {detected && (
        <span className={`confidence-bar confidence-bar--${tone}`} aria-hidden="true">
          <span className="confidence-bar__fill" style={{ width: `${pct}%` }} />
        </span>
      )}
    </div>
  );
}

function statusMessage(status) {
  switch (status) {
    case "no_mass":
      return {
        tone: "neutral",
        title: "No mass detected",
        body:
          "The detection model found no suspicious mass in either view. This may be a genuine negative, or the model may be missing a subtle finding — consider manual review.",
      };
    case "no_tumor_mlo":
      return {
        tone: "neutral",
        title: "No mass detected in the MLO view",
        body:
          "No mass signal was found in the MLO image, so no clock position can be computed. Check the CC-view result below and consider manual review.",
      };
    case "no_chest_wall_mlo":
      return {
        tone: "warning",
        title: "Chest wall could not be located in the MLO view",
        body:
          "A mass was found, but the chest-wall reference line could not be fit, so a clock position can't be derived without it.",
      };
    default:
      return {
        tone: "warning",
        title: "Clock position unavailable",
        body: "The pipeline could not produce a final clock position for this pair.",
      };
  }
}

function buildStepStates(result) {
  const chestWallOk = !!result.mlo_chest_wall_detected;
  const nippleOk = !!result.breast_side;
  const quadrantOk = !!result.cc_quad_str;
  const massOk = !!(result.mlo_tumor_detected || result.cc_tumor_detected);
  const clockOk = result.status === "ok" && !!result.clock_image;

  return [
    {
      status: chestWallOk ? "confirmed" : "attention",
      caption: chestWallOk ? "Located" : "Not located",
    },
    {
      status: nippleOk ? "confirmed" : "attention",
      caption: nippleOk ? result.breast_side : "Unresolved",
    },
    {
      status: quadrantOk ? "confirmed" : "attention",
      caption: quadrantOk ? "Mapped" : "Unresolved",
    },
    {
      status: massOk ? "confirmed" : "pending",
      caption: massOk ? "Signal found" : "No signal",
    },
    {
      status: clockOk ? "confirmed" : "attention",
      caption: clockOk ? "Resolved" : "Unavailable",
    },
  ];
}

export default function ResultsView({ result, onReset }) {
  const isOk = result.status === "ok";
  const notice = !isOk ? statusMessage(result.status) : null;
  const stepStates = buildStepStates(result);
  const reducedMotion = usePrefersReducedMotion();

  const rootRef = useRef(null);
  const panelRefs = useRef([]);
  const finaleImgRef = useRef(null);
  const finaleReadoutRef = useRef(null);
  const finaleRowsRef = useRef([]);

  panelRefs.current = [];
  finaleRowsRef.current = [];

  useLayoutEffect(() => {
    const panels = panelRefs.current.filter(Boolean);
    if (!panels.length) return;

    const ctx = gsap.context(() => {
      const dur = reducedMotion ? 0.01 : undefined;
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      gsap.set(panels, { opacity: 0, y: 16 });
      tl.to(panels, {
        opacity: 1,
        y: 0,
        duration: dur ?? 0.5,
        stagger: dur ?? 0.09,
      });

      if (finaleImgRef.current) {
        gsap.set(finaleImgRef.current, { opacity: 0, scale: 0.92 });
        tl.to(
          finaleImgRef.current,
          { opacity: 1, scale: 1, duration: dur ?? 0.6, ease: "power3.out" },
          dur ? "-=0.005" : "-=0.15"
        );
        if (!reducedMotion) {
          tl.fromTo(
            finaleImgRef.current,
            { boxShadow: "0 0 0 0 rgba(74, 124, 124, 0.35)" },
            {
              boxShadow: "0 0 0 14px rgba(74, 124, 124, 0)",
              duration: 0.9,
              ease: "power2.out",
            },
            "<"
          );
        }
      }

      if (finaleReadoutRef.current) {
        gsap.set(finaleReadoutRef.current, { opacity: 0, y: 8 });
        tl.to(
          finaleReadoutRef.current,
          { opacity: 1, y: 0, duration: dur ?? 0.45 },
          dur ? "-=0.005" : "-=0.25"
        );
      }

      const rows = finaleRowsRef.current.filter(Boolean);
      if (rows.length) {
        gsap.set(rows, { opacity: 0, y: 6 });
        tl.to(rows, { opacity: 1, y: 0, duration: dur ?? 0.32, stagger: dur ?? 0.06 }, dur ? "-=0.005" : "-=0.15");
      }
    }, rootRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, reducedMotion]);

  return (
    <div className="results" ref={rootRef}>
      <div className="results__header">
        <h2>Analysis result</h2>
        <button type="button" className="button button--ghost" onClick={onReset}>
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M12.5 5L7 10l5.5 5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Analyze another pair
        </button>
      </div>

      {notice && (
        <div className={`notice notice--${notice.tone}`}>
          <strong>{notice.title}</strong>
          <p>{notice.body}</p>
        </div>
      )}

      {result.retroareolar && (
        <div className="notice notice--info">
          <strong>Retroareolar mass</strong>
          <p>The detected mass is directly behind the nipple. MULD correction was not applied.</p>
        </div>
      )}

      <StepTracker stepStates={stepStates} />

      <div className="pipeline-panels">
        <section
          ref={(el) => (panelRefs.current[0] = el)}
          className="pipeline-panel pipeline-panel--chestwall paper-grain"
        >
          <h3>
            <PanelIcon step={STEPS[0]} />
            01 &middot; Chest wall
          </h3>
          <div className="pipeline-panel__row">
            <span className="pipeline-panel__field">
              <span className="pipeline-panel__field-label">MLO view</span>
              <StatusPill tone={result.mlo_chest_wall_detected ? "success" : "warning"}>
                {result.mlo_chest_wall_detected ? "Located" : "Not located"}
              </StatusPill>
            </span>
            <span className="pipeline-panel__field">
              <span className="pipeline-panel__field-label">CC view</span>
              <StatusPill tone={result.cc_chest_wall_detected ? "success" : "neutral"}>
                {result.cc_chest_wall_detected ? "Located" : "Not used"}
              </StatusPill>
            </span>
          </div>
        </section>

        <section
          ref={(el) => (panelRefs.current[1] = el)}
          className="pipeline-panel pipeline-panel--nipple paper-grain"
        >
          <h3>
            <PanelIcon step={STEPS[1]} />
            02 &middot; Nipple &amp; side
          </h3>
          <div className="pipeline-panel__row">
            <span className="pipeline-panel__field">
              <span className="pipeline-panel__field-label">Breast side</span>
              <span className="pipeline-panel__value">{result.breast_side ?? "Unresolved"}</span>
            </span>
          </div>
        </section>

        {result.quadrant_image && (
          <figure
            ref={(el) => (panelRefs.current[2] = el)}
            className="results__image-card"
          >
            <div className="results__image-scroll">
              <img
                src={`data:image/png;base64,${result.quadrant_image}`}
                alt="Quadrant overlay, CC and MLO views"
                loading="lazy"
              />
            </div>
            <figcaption>
              <span className="results__image-card__caption">
                <PanelIcon step={STEPS[2]} />
                03 &middot; Quadrant overlay — MLO (left) &amp; CC (right)
              </span>
              {result.cc_quad_str && (
                <span className="mono results__image-card__tag">{result.cc_quad_str}</span>
              )}
            </figcaption>
          </figure>
        )}

        <section
          ref={(el) => (panelRefs.current[3] = el)}
          className="pipeline-panel pipeline-panel--mass paper-grain"
        >
          <h3>
            <PanelIcon step={STEPS[3]} />
            04 &middot; Mass detection
          </h3>
          <div className="detection-rows">
            <DetectionRow
              label="MLO"
              detected={result.mlo_tumor_detected}
              conf={result.mlo_mass_conf}
              massClass={result.mlo_mass_class}
              numPasses={result.mlo_num_confirming_passes}
            />
            <DetectionRow
              label="CC"
              detected={result.cc_tumor_detected}
              conf={result.cc_mass_conf}
              massClass={result.cc_mass_class}
              numPasses={result.cc_num_confirming_passes}
            />
          </div>
        </section>

        <section
          ref={(el) => (panelRefs.current[4] = el)}
          className="pipeline-panel pipeline-panel--finale"
        >
          <h3>
            <PanelIcon step={STEPS[4]} />
            05 &middot; Clock position
          </h3>
          {result.clock_image ? (
            <figure className="results__image-card results__image-card--clock" ref={finaleImgRef}>
              <img src={`data:image/png;base64,${result.clock_image}`} alt="Clock-face position overlay" loading="lazy" />
            </figure>
          ) : (
            <div className="pipeline-panel__empty-clock" aria-hidden="false">
              <span>No clock-face diagram — position could not be computed for this pair.</span>
            </div>
          )}

          <p className="pipeline-panel__final-readout" ref={finaleReadoutRef}>
            {isOk ? result.final_spanning : (result.is_negative ? "No suspicious mass identified" : result.clock_str)}
          </p>

          {isOk && (
            <dl className="readout">
              <div className="readout__row" ref={(el) => (finaleRowsRef.current[0] = el)}>
                <dt>CC quadrant</dt>
                <dd>{result.cc_quad_str}</dd>
              </div>
              <div className="readout__row" ref={(el) => (finaleRowsRef.current[1] = el)}>
                <dt>Raw MLO position</dt>
                <dd className="mono">{result.raw_spanning}</dd>
              </div>
              <div className="readout__row" ref={(el) => (finaleRowsRef.current[2] = el)}>
                <dt>MULD reasoning</dt>
                <dd>
                  <MuldReasoning reason={result.muld_reason} />
                </dd>
              </div>
              <div
                className="readout__row readout__row--final"
                ref={(el) => (finaleRowsRef.current[3] = el)}
              >
                <dt>Final clock position</dt>
                <dd className="mono readout__final-value">{result.final_spanning}</dd>
              </div>
              {result.combined_quadrant && (
                <div
                  className="readout__row readout__row--quadrant"
                  ref={(el) => (finaleRowsRef.current[4] = el)}
                >
                  <dt>Combined quadrant</dt>
                  <dd>
                    <span className="quadrant-badge">
                      <span className="quadrant-badge__abbr">{result.combined_quadrant}</span>
                      <span className="quadrant-badge__full">{result.combined_quadrant_full}</span>
                    </span>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </section>
      </div>
    </div>
  );
}
