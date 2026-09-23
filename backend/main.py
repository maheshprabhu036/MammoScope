"""
FastAPI backend for the breast mass quadrant / clock-position pipeline.

Three-phase API:
  POST /api/detect_anatomy — anatomy detection + chest wall line (returns preview and line endpoints)
  POST /api/detect_nipple  — accepts chest wall line overrides, calculates nipple positions
  POST /api/analyze        — full analysis (accepts optional nipple corrections)

Run with:
    python3 -m uvicorn main:app --reload --port 8001
"""
import os
import shutil
import tempfile
import traceback
import uuid

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import json

import pipeline

app = FastAPI(title="Breast Quadrant/Clock Pipeline API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for session temp files (survive between phases)
_sessions = {}


@app.on_event("startup")
def startup():
    pipeline.load_models()


@app.get("/api/health")
def health():
    return {"status": "ok", "device": pipeline.device}


@app.post("/api/detect_anatomy")
async def detect_anatomy(cc_image: UploadFile = File(...), mlo_image: UploadFile = File(...)):
    """Phase 1: detect anatomy + chest wall lines. Returns preview data."""
    if not cc_image.filename or not mlo_image.filename:
        raise HTTPException(status_code=400, detail="Both cc_image and mlo_image files are required.")

    session_id = str(uuid.uuid4())
    tmp_dir = tempfile.mkdtemp(prefix=f"pipeline_{session_id}_")

    try:
        cc_ext = os.path.splitext(cc_image.filename)[1] or ".jpg"
        mlo_ext = os.path.splitext(mlo_image.filename)[1] or ".jpg"
        cc_path = os.path.join(tmp_dir, f"cc{cc_ext}")
        mlo_path = os.path.join(tmp_dir, f"mlo{mlo_ext}")

        with open(cc_path, "wb") as f:
            shutil.copyfileobj(cc_image.file, f)
        with open(mlo_path, "wb") as f:
            shutil.copyfileobj(mlo_image.file, f)

        _sessions[session_id] = {"cc_path": cc_path, "mlo_path": mlo_path, "tmp_dir": tmp_dir}

        try:
            result = pipeline.detect_anatomy_phase(cc_path, mlo_path)
        except Exception as exc:
            traceback.print_exc()
            shutil.rmtree(tmp_dir, ignore_errors=True)
            del _sessions[session_id]
            raise HTTPException(status_code=500, detail=f"Detection error: {exc}")

        result["session_id"] = session_id
        return result

    except HTTPException:
        raise
    except Exception as exc:
        traceback.print_exc()
        shutil.rmtree(tmp_dir, ignore_errors=True)
        if session_id in _sessions:
            del _sessions[session_id]
        raise HTTPException(status_code=500, detail=f"Detection error: {exc}")


@app.post("/api/detect_nipple")
async def detect_nipple(
    session_id: str = Form(...),
    mlo_cw_polyline: Optional[str] = Form(None),
):
    """Phase 2: accepts optional chest wall polyline override for MLO and computes nipple positions."""
    if session_id not in _sessions:
        raise HTTPException(status_code=400, detail="Invalid or expired session. Please re-upload images.")

    session = _sessions[session_id]
    cc_path = session["cc_path"]
    mlo_path = session["mlo_path"]

    mlo_cw_polyline_parsed = None
    if mlo_cw_polyline:
        try:
            mlo_cw_polyline_parsed = json.loads(mlo_cw_polyline)
        except json.JSONDecodeError:
            pass

    try:
        result = pipeline.detect_nipple_phase(cc_path, mlo_path, mlo_cw_polyline_parsed)
        # Store computed m, b, and auto-detected nipples in session for Phase 3
        session["_mlo_m"] = result.get("_mlo_m")
        session["_mlo_b"] = result.get("_mlo_b")
        session["_cc_m"] = result.get("_cc_m")
        session["_cc_b"] = result.get("_cc_b")
        session["_auto_mlo_nipple"] = result.get("mlo_nipple")
        session["_auto_cc_nipple"] = result.get("cc_nipple")
        
        # Clean up the underscore keys before returning to frontend
        result.pop("_mlo_m", None)
        result.pop("_mlo_b", None)
        result.pop("_cc_m", None)
        result.pop("_cc_b", None)
    except Exception as exc:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Nipple detection error: {exc}")

    return result


@app.post("/api/analyze")
async def analyze(
    session_id: str = Form(...),
    mlo_nipple: Optional[str] = Form(None),
    cc_nipple: Optional[str] = Form(None),
):
    """Phase 3: full analysis with optional nipple position overrides."""
    if session_id not in _sessions:
        raise HTTPException(status_code=400, detail="Invalid or expired session. Please re-upload images.")

    session = _sessions[session_id]
    cc_path = session["cc_path"]
    mlo_path = session["mlo_path"]
    tmp_dir = session["tmp_dir"]

    # Parse nipple overrides
    mlo_nipple_override = None
    cc_nipple_override = None
    if mlo_nipple:
        try:
            mlo_nipple_override = json.loads(mlo_nipple)
        except json.JSONDecodeError:
            pass
    if cc_nipple:
        try:
            cc_nipple_override = json.loads(cc_nipple)
        except json.JSONDecodeError:
            pass

    try:
        # Use override if provided, otherwise fallback to the auto-detected one from session
        final_mlo_nipple = mlo_nipple_override if mlo_nipple_override else session.get("_auto_mlo_nipple")
        final_cc_nipple = cc_nipple_override if cc_nipple_override else session.get("_auto_cc_nipple")
        
        result = pipeline.analyze_phase(
            cc_path, mlo_path, 
            session.get("_mlo_m"), session.get("_mlo_b"), 
            session.get("_cc_m"), session.get("_cc_b"), 
            final_mlo_nipple, final_cc_nipple
        )
    except Exception as exc:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Analysis error: {exc}")
    finally:
        # Cleanup
        shutil.rmtree(tmp_dir, ignore_errors=True)
        if session_id in _sessions:
            del _sessions[session_id]

    return result
