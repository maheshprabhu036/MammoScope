import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A single upload slot for one mammogram view (CC or MLO).
 * Accepts drag-and-drop or click-to-browse; shows a preview once a file is set.
 */
export default function ImageDropzone({ label, hint, file, onChange }) {
  const inputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [rejectMessage, setRejectMessage] = useState("");
  const [previewUrl, setPreviewUrl] = useState(null);

  // Object URLs must be revoked or they leak for the life of the tab —
  // recreate/revoke in lockstep with the file prop instead of generating a
  // fresh URL on every render.
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFiles = useCallback(
    (fileList) => {
      const picked = fileList && fileList[0];
      if (!picked) return;
      if (picked.type.startsWith("image/")) {
        setRejectMessage("");
        onChange(picked);
      } else {
        setRejectMessage("That file isn't an image — try a JPG or PNG.");
      }
    },
    [onChange]
  );

  return (
    <div
      className={`dropzone ${isDragOver ? "dropzone--drag" : ""} ${file ? "dropzone--filled" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      aria-label={file ? `${label}, ${file.name} selected. Activate to replace.` : `${label}. ${hint}. Drop image or click to browse.`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />

      {previewUrl ? (
        <div className="dropzone__preview">
          <img src={previewUrl} alt={`${label} preview`} />
          <div className="dropzone__preview-meta">
            <span className="dropzone__label">
              <svg
                className="dropzone__check"
                width="14"
                height="14"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="10" fill="var(--success)" />
                <path
                  d="M6 10.2l2.4 2.4L14 7"
                  stroke="#fff"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {label}
            </span>
            <span className="dropzone__filename">{file.name}</span>
          </div>
          <button
            type="button"
            className="dropzone__clear"
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
            }}
            aria-label={`Remove ${label} image`}
          >
            Replace
          </button>
        </div>
      ) : (
        <div className="dropzone__empty">
          <span className="dropzone__icon-badge">
            <svg
              className="dropzone__icon"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 16V4M12 4L7.5 8.5M12 4l4.5 4.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="dropzone__label">{label}</span>
          <span className="dropzone__hint">{hint}</span>
          <span className="dropzone__cta">Drop image or click to browse</span>
          {rejectMessage && (
            <span className="dropzone__reject" role="alert">
              {rejectMessage}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
