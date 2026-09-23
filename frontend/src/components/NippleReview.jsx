import { useRef, useState, useCallback } from "react";

/**
 * Clickable image with a repositionable nipple marker.
 * Shows the auto-detected position; clicking anywhere on the image
 * moves the marker to the click location (in original image coordinates).
 */
function ClickableImage({ label, hint, previewBase64, nipple, imageSize, onNippleChange }) {
  const containerRef = useRef(null);
  const [isHovering, setIsHovering] = useState(false);

  const handleClick = useCallback(
    (e) => {
      if (!containerRef.current || !imageSize) return;
      const rect = containerRef.current.getBoundingClientRect();
      const img = containerRef.current.querySelector("img");
      if (!img) return;

      // Calculate click position relative to the displayed image
      const imgRect = img.getBoundingClientRect();
      const clickX = e.clientX - imgRect.left;
      const clickY = e.clientY - imgRect.top;

      // Scale to original image coordinates
      const scaleX = imageSize.width / imgRect.width;
      const scaleY = imageSize.height / imgRect.height;

      const origX = clickX * scaleX;
      const origY = clickY * scaleY;

      // Clamp to image bounds
      const x = Math.max(0, Math.min(imageSize.width, origX));
      const y = Math.max(0, Math.min(imageSize.height, origY));

      onNippleChange({ x, y });
    },
    [imageSize, onNippleChange]
  );

  // Calculate marker position as percentage for CSS overlay
  const markerStyle = nipple && imageSize
    ? {
        left: `${(nipple.x / imageSize.width) * 100}%`,
        top: `${(nipple.y / imageSize.height) * 100}%`,
      }
    : null;

  return (
    <div className="nipple-review__view">
      <div className="nipple-review__label-row">
        <span className="nipple-review__view-label">{label}</span>
        <span className="nipple-review__view-hint mono">{hint}</span>
      </div>
      <div
        ref={containerRef}
        className={`nipple-review__image-container ${isHovering ? "nipple-review__image-container--hovering" : ""}`}
        onClick={handleClick}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        {previewBase64 ? (
          <img
            src={`data:image/png;base64,${previewBase64}`}
            alt={`${label} mammogram preview`}
            draggable={false}
          />
        ) : (
          <div className="nipple-review__no-image">No preview available</div>
        )}
        {markerStyle && (
          <div className="nipple-review__marker" style={markerStyle}>
            <div className="nipple-review__marker-ring" />
            <div className="nipple-review__marker-crosshair" />
          </div>
        )}
        {!nipple && (
          <div className="nipple-review__no-nipple">
            <span>Nipple not auto-detected</span>
            <span className="mono">Click to place manually</span>
          </div>
        )}
        <div className="nipple-review__click-hint">
          Click to reposition nipple
        </div>
      </div>
    </div>
  );
}

export default function NippleReview({
  detectResult,
  onAccept,
  onBack,
  isAnalyzing,
  stepNumber = 3,
  totalSteps = 4,
}) {
  const [mloNipple, setMloNipple] = useState(detectResult.mlo_nipple);
  const [ccNipple, setCcNipple] = useState(detectResult.cc_nipple);
  const [mloModified, setMloModified] = useState(false);
  const [ccModified, setCcModified] = useState(false);

  const handleMloChange = useCallback((pos) => {
    setMloNipple(pos);
    setMloModified(true);
  }, []);

  const handleCcChange = useCallback((pos) => {
    setCcNipple(pos);
    setCcModified(true);
  }, []);

  const handleReset = useCallback(() => {
    setMloNipple(detectResult.mlo_nipple);
    setCcNipple(detectResult.cc_nipple);
    setMloModified(false);
    setCcModified(false);
  }, [detectResult]);

  const handleAccept = useCallback(() => {
    onAccept({
      mloNipple: mloModified ? mloNipple : null,
      ccNipple: ccModified ? ccNipple : null,
    });
  }, [onAccept, mloNipple, ccNipple, mloModified, ccModified]);

  const anyModified = mloModified || ccModified;

  return (
    <section className="nipple-review">
      <div className="nipple-review__header">
        <span className="upload-stage__eyebrow mono">Step {stepNumber} of {totalSteps} · Review nipple positions</span>
        <h2>Verify detected nipple positions</h2>
        <p className="nipple-review__guidance">
          The pipeline auto-detected the nipple positions shown below. If a position looks
          incorrect, <strong>click on the image</strong> to reposition it. The quadrant division
          and clock position will be calculated from these points.
        </p>
      </div>

      <div className="nipple-review__grid">
        <ClickableImage
          label="CC view"
          hint="Craniocaudal"
          previewBase64={detectResult.cc_preview}
          nipple={ccNipple}
          imageSize={detectResult.cc_image_size}
          onNippleChange={handleCcChange}
        />
        <ClickableImage
          label="MLO view"
          hint="Mediolateral oblique"
          previewBase64={detectResult.mlo_preview}
          nipple={mloNipple}
          imageSize={detectResult.mlo_image_size}
          onNippleChange={handleMloChange}
        />
      </div>

      <div className="nipple-review__status mono" aria-live="polite">
        {anyModified ? (
          <span className="nipple-review__status--modified">
            ✎ Nipple position{mloModified && ccModified ? "s" : ""} manually adjusted
          </span>
        ) : (
          <span>Using auto-detected positions</span>
        )}
        {detectResult.mlo_chest_wall_detected ? (
          <span className="nipple-review__status--ok">✓ MLO chest wall located</span>
        ) : (
          <span className="nipple-review__status--warn">⚠ MLO chest wall not located</span>
        )}
      </div>

      <div className="nipple-review__actions">
        <button
          type="button"
          className={`button button--primary ${isAnalyzing ? "button--loading" : ""}`}
          disabled={isAnalyzing}
          onClick={handleAccept}
        >
          {isAnalyzing ? (
            <span className="button__loading-label">
              <span className="button__spinner" aria-hidden="true" />
              Running full analysis
              <span className="button__pulse-dots" aria-hidden="true">
                <span /><span /><span />
              </span>
            </span>
          ) : (
            "Accept & Continue Analysis"
          )}
        </button>
        {anyModified && !isAnalyzing && (
          <button type="button" className="button button--ghost" onClick={handleReset}>
            Reset to auto-detected
          </button>
        )}
        {!isAnalyzing && (
          <button type="button" className="button button--ghost" onClick={onBack}>
            ← Back to upload
          </button>
        )}
      </div>
    </section>
  );
}
