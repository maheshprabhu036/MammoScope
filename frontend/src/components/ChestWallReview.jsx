import { useRef, useState, useCallback, useEffect } from "react";

function PolylineDrawImage({ previewBase64, points, imageSize, onPointsChange }) {
  const containerRef = useRef(null);
  
  const handlePointerDown = useCallback((e) => {
    if (!containerRef.current || !imageSize) return;
    
    // If the user clicks on an existing point to drag it, we could handle it, 
    // but a simple "clear and redraw" UX is much easier for a polyline.
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const scaleX = imageSize.width / rect.width;
    const scaleY = imageSize.height / rect.height;

    const origX = Math.max(0, Math.min(imageSize.width, clickX * scaleX));
    const origY = Math.max(0, Math.min(imageSize.height, clickY * scaleY));

    const newPt = { x: origX, y: origY };
    onPointsChange(prev => [...(prev || []), newPt]);
  }, [imageSize, onPointsChange]);

  const getPercent = (val, max) => (val / max) * 100;
  
  const pointsStr = (points || []).map(p => `${getPercent(p.x, imageSize.width)},${getPercent(p.y, imageSize.height)}`).join(" ");

  return (
    <div
      ref={containerRef}
      className="nipple-review__image-container"
      style={{ cursor: "crosshair" }}
      onPointerDown={handlePointerDown}
    >
      {previewBase64 ? (
        <img
          src={`data:image/png;base64,${previewBase64}`}
          alt="MLO mammogram preview"
          draggable={false}
        />
      ) : (
        <div className="nipple-review__no-image">No preview available</div>
      )}
      
      {points && points.length > 0 && imageSize && (
        <svg
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            overflow: "visible",
          }}
        >
          {points.length > 1 && (
            <polyline
              points={pointsStr}
              fill="none"
              stroke="#00BFFF"
              strokeWidth="2.5"
              strokeDasharray="4 2"
            />
          )}
          {points.map((pt, i) => (
            <circle
              key={i}
              cx={`${getPercent(pt.x, imageSize.width)}%`}
              cy={`${getPercent(pt.y, imageSize.height)}%`}
              r="4"
              fill="#00BFFF"
              stroke="white"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      )}
      
      {(!points || points.length === 0) && (
        <div className="nipple-review__no-nipple" style={{ pointerEvents: "none" }}>
          <span>Click to plot chest wall</span>
          <span className="mono">Add points along the edge</span>
        </div>
      )}
    </div>
  );
}

export default function ChestWallReview({
  anatomyResult,
  onAccept,
  onBack,
  isDetectingNipple,
}) {
  const [mloCwPolyline, setMloCwPolyline] = useState(anatomyResult.mlo_cw_polygon);
  const [isModified, setIsModified] = useState(false);

  const handleClear = useCallback(() => {
    setMloCwPolyline([]);
    setIsModified(true);
  }, []);

  const handleReset = useCallback(() => {
    setMloCwPolyline(anatomyResult.mlo_cw_polygon);
    setIsModified(false);
  }, [anatomyResult]);

  const handlePointsChange = useCallback((updater) => {
    setMloCwPolyline(updater);
    setIsModified(true);
  }, []);

  const handleAccept = useCallback(() => {
    onAccept({
      mloCwPolyline: isModified ? mloCwPolyline : null,
    });
  }, [onAccept, mloCwPolyline, isModified]);

  const isValid = mloCwPolyline && mloCwPolyline.length >= 2;

  return (
    <section className="nipple-review">
      <div className="nipple-review__header">
        <span className="upload-stage__eyebrow mono">Step 2 of 4 · Review MLO chest wall</span>
        <h2>Verify detected chest wall</h2>
        <p className="nipple-review__guidance">
          The pipeline auto-detected the chest wall contour shown below. If it looks incorrect, 
          click <strong>Clear & Redraw</strong>, then click along the chest wall edge to plot 
          a new polyline. The pipeline will compute the chest wall line using these points.
        </p>
      </div>

      <div className="nipple-review__grid" style={{ gridTemplateColumns: "1fr", maxWidth: "600px", margin: "0 auto 20px" }}>
        <div className="nipple-review__view">
          <div className="nipple-review__label-row">
            <span className="nipple-review__view-label">MLO view</span>
            <span className="nipple-review__view-hint mono">Mediolateral oblique</span>
          </div>
          
          <PolylineDrawImage
            previewBase64={anatomyResult.mlo_preview}
            points={mloCwPolyline}
            imageSize={anatomyResult.mlo_image_size}
            onPointsChange={handlePointsChange}
          />
          
          <div style={{ display: "flex", gap: "10px", marginTop: "10px", justifyContent: "center" }}>
            <button type="button" className="button button--ghost button--small" onClick={handleClear}>
              Clear & Redraw
            </button>
            {isModified && (
              <button type="button" className="button button--ghost button--small" onClick={handleReset}>
                Reset to Auto
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="nipple-review__status mono" aria-live="polite">
        {isModified ? (
          <span className="nipple-review__status--modified">
            ✎ Chest wall contour manually adjusted ({mloCwPolyline?.length || 0} points)
          </span>
        ) : (
          <span>Using auto-detected contour</span>
        )}
      </div>

      <div className="nipple-review__actions">
        <button
          type="button"
          className={`button button--primary ${isDetectingNipple ? "button--loading" : ""}`}
          disabled={isDetectingNipple || !isValid}
          onClick={handleAccept}
        >
          {isDetectingNipple ? (
            <span className="button__loading-label">
              <span className="button__spinner" aria-hidden="true" />
              Locating nipple
              <span className="button__pulse-dots" aria-hidden="true">
                <span /><span /><span />
              </span>
            </span>
          ) : (
            "Accept & Locate Nipple"
          )}
        </button>
        {!isDetectingNipple && (
          <button type="button" className="button button--ghost" onClick={onBack}>
            ← Back to upload
          </button>
        )}
      </div>
    </section>
  );
}
