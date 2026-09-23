import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import usePrefersReducedMotion from "../hooks/usePrefersReducedMotion";
import DualViewVisual from "../components/DualViewVisual";
import STEPS from "../pipelineSteps";
import "./Landing.css";

const PRINCIPLES = [
  {
    title: "Two views, one answer",
    body:
      "CC and MLO are cross-referenced rather than read in isolation — the CC quadrant corrects the MLO clock position (MULD), so left/right and medial/lateral ambiguity is resolved geometrically, not guessed.",
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <rect x="4" y="6" width="9" height="18" rx="2" stroke="var(--accent)" strokeWidth="1.4" />
        <rect x="17" y="6" width="9" height="18" rx="2" stroke="var(--accent)" strokeWidth="1.4" opacity="0.5" />
        <path d="M13.5 15h3" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Anatomy-anchored, not pixel-anchored",
    body:
      "Every measurement traces back to the chest wall and nipple — real anatomical landmarks — rather than raw image coordinates, so results stay meaningful across scanners, crops, and orientations.",
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <path
          d="M15 5c5 3 8 6.5 8 11.5S18.5 25 15 25c-3.5 0-8-4-8-8.5S10 8 15 5Z"
          stroke="var(--slate)"
          strokeWidth="1.4"
        />
        <circle cx="15" cy="15" r="1.6" fill="var(--coral-strong)" />
        <path d="M15 6.5V15" stroke="var(--slate)" strokeWidth="1.2" opacity="0.6" />
      </svg>
    ),
  },
  {
    title: "Built to be checked, not trusted blindly",
    body:
      "Every stage — chest wall, nipple, quadrant, mass, clock — is surfaced individually with its own confidence, so a reviewer can see exactly where the pipeline is certain and where it isn't.",
    icon: (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
        <path
          d="M6 15c2.5-5 5.5-7.5 9-7.5s6.5 2.5 9 7.5c-2.5 5-5.5 7.5-9 7.5S8.5 20 6 15Z"
          stroke="var(--accent)"
          strokeWidth="1.4"
        />
        <circle cx="15" cy="15" r="3.2" stroke="var(--accent)" strokeWidth="1.4" />
      </svg>
    ),
  },
];

export default function Landing() {
  const reducedMotion = usePrefersReducedMotion();
  const revealRefs = useRef([]);
  revealRefs.current = [];

  useEffect(() => {
    if (reducedMotion) return;
    const els = revealRefs.current;
    if (!("IntersectionObserver" in window) || !els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.18 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reducedMotion]);

  function register(el) {
    if (el && !revealRefs.current.includes(el)) revealRefs.current.push(el);
  }

  function scrollToHowItWorks(e) {
    e.preventDefault();
    document.getElementById("how-it-works")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  }

  return (
    <div className={`landing ${reducedMotion ? "no-motion" : ""}`}>
      <nav className="landing-nav">
        <div className="landing-nav__inner">
          <Link to="/" className="landing-nav__brand">
            <span className="landing-nav__mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="M12 6.5V12l3.4 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            MammoScope
          </Link>
          <div className="landing-nav__links">
            <a href="#how-it-works" onClick={scrollToHowItWorks}>How it works</a>
            <a href="#principles">Approach</a>
            <Link to="/demo">Try it</Link>
          </div>
          <Link to="/demo" className="button button--primary landing-nav__cta">
            Launch Demo
          </Link>
        </div>
      </nav>

      <main>
        <header className="hero">
          <div className="hero__inner">
            <span className="hero__eyebrow mono">CC + MLO &middot; quadrant &amp; clock-position localization</span>
            <h1 className="hero__title">
              Precise, automated
              <br />
              breast mass localization.
            </h1>
            <p className="hero__subtitle">
              MammoScope resolves a detected mass to an exact quadrant and clock position by
              cross-referencing paired CC and MLO views against real chest-wall and nipple
              geometry — not a raw pixel guess.
            </p>
            <div className="hero__actions">
              <Link to="/demo" className="button button--primary button--lg">
                Try the Demo
              </Link>
              <a href="#how-it-works" className="button button--ghost button--lg" onClick={scrollToHowItWorks}>
                See How It Works
              </a>
            </div>
          </div>
          <div className="hero__figure">
            <DualViewVisual />
          </div>
        </header>

        <section className="how-it-works" id="how-it-works">
          <div className="section-heading">
            <span className="section-heading__eyebrow mono">The pipeline</span>
            <h2>Five stages, one resolved position</h2>
            <p>Each stage mirrors an actual step in the detection pipeline — anatomy first, mass second.</p>
          </div>

          <ol className="steps-row">
            {STEPS.map((step, i) => (
              <li
                key={step.n}
                className="step-card paper-grain reveal"
                ref={register}
                style={{ transitionDelay: reducedMotion ? "0ms" : `${i * 70}ms` }}
              >
                <div className="step-card__top">
                  <span className="step-card__icon">{step.icon}</span>
                  <span className="step-card__n mono">{step.n}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="principles" id="principles">
          <div className="section-heading">
            <span className="section-heading__eyebrow mono">Why it's built this way</span>
            <h2>Geometry over guesswork</h2>
          </div>

          <div className="principles-grid">
            {PRINCIPLES.map((p, i) => (
              <div
                key={p.title}
                className="principle-card paper-grain reveal"
                ref={register}
                style={{ transitionDelay: reducedMotion ? "0ms" : `${i * 90}ms` }}
              >
                <span className="principle-card__icon">{p.icon}</span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="cta-band reveal" ref={register}>
          <div className="cta-band__inner">
            <h2>Upload a CC/MLO pair and watch the pipeline resolve a position.</h2>
            <Link to="/demo" className="button button--primary button--lg">
              Launch Demo
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span className="landing-footer__brand">MammoScope</span>
        <span className="landing-footer__credit">
          Research prototype for breast mass quadrant &amp; clock-position localization — not a diagnostic device.
        </span>
      </footer>
    </div>
  );
}
