# Quadrant & Clock Position — Web UI

A React front end + FastAPI backend around the breast mass quadrant/clock-position
pipeline (the same logic as `test_data3.ipynb`, extracted into a reusable module).

## Structure

```
webapp/
  backend/
    pipeline.py     # the extracted, API-friendly pipeline (no plt.show()/print, returns dicts + base64 PNGs)
    main.py          # FastAPI app: POST /api/process (cc_image, mlo_image) -> results JSON
    requirements.txt
  frontend/          # React (Vite) app
```

## Running it

**Backend** (loads YOLO + both U-Net models once at startup — takes a few seconds):

```bash
cd webapp/backend
python3 -m uvicorn main:app --reload --port 8000
```

**Frontend:**

```bash
cd webapp/frontend
npm install   # first time only
npm run dev
```

Then open **http://localhost:5173**.

## What it does

1. Upload a CC image and an MLO image (same patient/breast).
2. Click "Analyze pair" — this posts both files to the backend, which runs the
   full pipeline (CLAHE → YOLO breast/chest-wall detection → nipple/quadrant
   geometry → dual-model U-Net tumor segmentation with a contrast-variant
   fallback chain → clock position → MULD correction).
3. Results view shows:
   - The annotated CC/MLO quadrant overlay and a clock-face diagram (both
     rendered server-side by matplotlib, returned as base64 PNGs)
   - Detection confidence pills for each view (flags low-confidence /
     fallback-rescued detections instead of presenting them as solid)
   - The full localization readout: breast side, CC quadrant, raw MLO
     position, MULD reasoning, final clock position
   - Explicit, worded explanations (not a blank state) when the chest wall
     or tumor can't be found — distinguishes "no tumor detected" from "tumor
     found but chest wall reference missing"

## Notes

- The backend needs the three model files already in the parent `anti/`
  folder: `breast_detection_best1 (1).pt`, `unet_v2_best.pt`, `final_best_dice.pt`.
- CORS is currently locked to `localhost:5173` (the Vite dev server) in `main.py`.
