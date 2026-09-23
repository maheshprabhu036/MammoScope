import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import ImageDropzone from "../components/ImageDropzone";
import ChestWallReview from "../components/ChestWallReview";
import NippleReview from "../components/NippleReview";
import ResultsView from "../components/ResultsView";
import { detectAnatomy, detectNipple, analyzePair } from "../api";
import STEPS from "../pipelineSteps";
import "./Demo.css";

const STAGE = {
  UPLOAD: "upload",
  DETECTING_ANATOMY: "detecting_anatomy",
  CHEST_WALL_REVIEW: "chest_wall_review",
  DETECTING_NIPPLE: "detecting_nipple",
  NIPPLE_REVIEW: "nipple_review",
  ANALYZING: "analyzing",
  RESULTS: "results",
  ERROR: "error",
};

const DETECTION_ANATOMY_STAGES = [
  "Detecting anatomy",
  "Locating chest wall",
];

const DETECTION_NIPPLE_STAGES = [
  "Estimating nipple position",
];

const ANALYSIS_STAGES = [
  "Detecting mass regions",
  "Refining contours",
  "Computing quadrant & clock position",
  "Applying MULD correction",
];

function Demo() {
  const [ccFile, setCcFile] = useState(null);
  const [mloFile, setMloFile] = useState(null);
  const [stage, setStage] = useState(STAGE.UPLOAD);
  
  const [anatomyResult, setAnatomyResult] = useState(null);
  const [nippleResult, setNippleResult] = useState(null);
  const [result, setResult] = useState(null);
  
  const [errorMessage, setErrorMessage] = useState("");
  const [stageIndex, setStageIndex] = useState(0);

  const canAnalyze = ccFile && mloFile && stage === STAGE.UPLOAD;
  const canAnalyzeRef = useRef(canAnalyze);
  canAnalyzeRef.current = canAnalyze;
  const handleDetectAnatomyRef = useRef(() => {});

  // Phase 1: detect anatomy + chest wall
  async function handleDetectAnatomy() {
    setStage(STAGE.DETECTING_ANATOMY);
    setErrorMessage("");
    setStageIndex(0);
    try {
      const data = await detectAnatomy(ccFile, mloFile);
      setAnatomyResult(data);
      setStage(STAGE.CHEST_WALL_REVIEW);
    } catch (err) {
      setErrorMessage(err.message || "Something went wrong during anatomy detection.");
      setStage(STAGE.ERROR);
    }
  }
  handleDetectAnatomyRef.current = handleDetectAnatomy;

  // Phase 2: detect nipple (with optional chest wall polyline correction)
  async function handleDetectNipple({ mloCwPolyline }) {
    setStage(STAGE.DETECTING_NIPPLE);
    setStageIndex(0);
    try {
      const data = await detectNipple(anatomyResult.session_id, mloCwPolyline);
      // We merge the preview data from anatomyResult so NippleReview can show images
      setNippleResult({
        ...data,
        cc_preview: anatomyResult.cc_preview,
        mlo_preview: anatomyResult.mlo_preview,
        cc_image_size: anatomyResult.cc_image_size,
        mlo_image_size: anatomyResult.mlo_image_size,
        mlo_chest_wall_detected: mloCwPolyline !== null || anatomyResult.mlo_cw_polygon !== null,
      });
      setStage(STAGE.NIPPLE_REVIEW);
    } catch (err) {
      setErrorMessage(err.message || "Something went wrong during nipple localisation.");
      setStage(STAGE.ERROR);
    }
  }

  // Phase 3: full analysis (with optional nipple corrections)
  async function handleAnalyze({ mloNipple, ccNipple }) {
    setStage(STAGE.ANALYZING);
    setStageIndex(0);
    try {
      const data = await analyzePair(anatomyResult.session_id, mloNipple, ccNipple);
      setResult(data);
      setStage(STAGE.RESULTS);
    } catch (err) {
      setErrorMessage(err.message || "Something went wrong during analysis.");
      setStage(STAGE.ERROR);
    }
  }

  function handleReset() {
    setCcFile(null);
    setMloFile(null);
    setAnatomyResult(null);
    setNippleResult(null);
    setResult(null);
    setErrorMessage("");
    setStage(STAGE.UPLOAD);
  }

  function handleBackToUpload() {
    setAnatomyResult(null);
    setStage(STAGE.UPLOAD);
  }
  
  function handleBackToChestWall() {
    setNippleResult(null);
    setStage(STAGE.CHEST_WALL_REVIEW);
  }

  // Advance progress hints during processing stages
  useEffect(() => {
    let stages = [];
    if (stage === STAGE.DETECTING_ANATOMY) stages = DETECTION_ANATOMY_STAGES;
    else if (stage === STAGE.DETECTING_NIPPLE) stages = DETECTION_NIPPLE_STAGES;
    else if (stage === STAGE.ANALYZING) stages = ANALYSIS_STAGES;
    else return;

    const id = setInterval(() => {
      setStageIndex((i) => Math.min(i + 1, stages.length - 1));
    }, 1500);
    return () => clearInterval(id);
  }, [stage]);

  // Global Enter-to-submit
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key !== "Enter") return;
      const target = e.target;
      if (target instanceof HTMLElement && target.closest(".dropzone")) return;
      if (target instanceof HTMLButtonElement) return;
      if (!canAnalyzeRef.current) return;
      e.preventDefault();
      handleDetectAnatomyRef.current();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <Link to="/" className="app-header__brand" aria-label="MammoScope home">
          <span className="app-header__mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M12 6.5V12l3.4 2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <h1>MammoScope</h1>
            <p className="app-header__subtitle">
              Quadrant &amp; clock-position localization for paired CC / MLO mammograms
            </p>
          </div>
        </Link>
        <span className="app-header__badge mono">MULD-corrected</span>
      </header>

      <main className="app-main">
        {(stage === STAGE.UPLOAD || stage === STAGE.DETECTING_ANATOMY || stage === STAGE.ERROR) && (
          <section className="upload-stage">
            <div className="upload-stage__header">
              <span className="upload-stage__eyebrow mono">Step 1 of 4 &middot; Upload</span>
              <h2>Add both mammogram views</h2>
              <p className="upload-stage__guidance">
                Upload a <strong>CC</strong> and <strong>MLO</strong> view from the{" "}
                <strong>same patient, same breast</strong>. The pipeline cross-references both to
                resolve a single quadrant and clock position — mismatched pairs will produce
                meaningless results.
              </p>
            </div>

            <div className="upload-grid">
              <ImageDropzone
                label="CC view"
                hint="Craniocaudal — determines outer / inner"
                file={ccFile}
                onChange={setCcFile}
              />
              <ImageDropzone
                label="MLO view"
                hint="Mediolateral oblique — determines upper / lower"
                file={mloFile}
                onChange={setMloFile}
              />
            </div>

            {stage === STAGE.ERROR && (
              <div className="notice notice--critical">
                <strong>Couldn't process this pair</strong>
                <p>{errorMessage}</p>
              </div>
            )}

            <div className="upload-stage__actions">
              <button
                type="button"
                className={`button button--primary ${stage === STAGE.DETECTING_ANATOMY ? "button--loading" : ""}`}
                disabled={!canAnalyze}
                onClick={handleDetectAnatomy}
              >
                {stage === STAGE.DETECTING_ANATOMY ? (
                  <span className="button__loading-label">
                    <span className="button__spinner" aria-hidden="true" />
                    {DETECTION_ANATOMY_STAGES[stageIndex]}
                    <span className="button__pulse-dots" aria-hidden="true">
                      <span /><span /><span />
                    </span>
                  </span>
                ) : (
                  "Analyze pair"
                )}
              </button>
              {stage !== STAGE.DETECTING_ANATOMY && (ccFile || mloFile) && (
                <button type="button" className="button button--ghost" onClick={handleReset}>
                  Clear
                </button>
              )}
              {stage !== STAGE.DETECTING_ANATOMY && (
                <span className="upload-stage__readiness mono" aria-live="polite">
                  {ccFile && mloFile
                    ? "Both views loaded — ready to analyze"
                    : ccFile
                    ? "MLO view still needed"
                    : mloFile
                    ? "CC view still needed"
                    : "0 of 2 views added"}
                </span>
              )}
            </div>

            {stage === STAGE.DETECTING_ANATOMY && (
              <ol className="analysis-progress mono" aria-live="polite">
                {DETECTION_ANATOMY_STAGES.map((label, i) => (
                  <li
                    key={label}
                    className={`analysis-progress__item ${
                      i < stageIndex
                        ? "analysis-progress__item--done"
                        : i === stageIndex
                        ? "analysis-progress__item--active"
                        : ""
                    }`}
                  >
                    {label}
                  </li>
                ))}
              </ol>
            )}

            {stage !== STAGE.DETECTING_ANATOMY && (
              <div className="pipeline-preview">
                <span className="pipeline-preview__label">What happens after you upload</span>
                <ol className="pipeline-preview__row">
                  {STEPS.map((step) => (
                    <li key={step.n} className="pipeline-preview__item">
                      <span className="pipeline-preview__icon">{step.icon}</span>
                      <span className="pipeline-preview__title">{step.title}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}

        {(stage === STAGE.CHEST_WALL_REVIEW || stage === STAGE.DETECTING_NIPPLE) && anatomyResult && (
          <ChestWallReview
            anatomyResult={anatomyResult}
            onAccept={handleDetectNipple}
            onBack={handleBackToUpload}
            isDetectingNipple={stage === STAGE.DETECTING_NIPPLE}
          />
        )}

        {(stage === STAGE.NIPPLE_REVIEW || stage === STAGE.ANALYZING) && nippleResult && (
          <NippleReview
            detectResult={nippleResult}
            onAccept={handleAnalyze}
            onBack={handleBackToChestWall}
            isAnalyzing={stage === STAGE.ANALYZING}
            stepNumber={3}
            totalSteps={4}
          />
        )}

        {stage === STAGE.RESULTS && result && (
          <ResultsView result={result} onReset={handleReset} />
        )}
      </main>
    </div>
  );
}

export default Demo;
