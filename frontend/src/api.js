const API_BASE = "http://127.0.0.1:8000";

export async function detectAnatomy(ccFile, mloFile) {
  const form = new FormData();
  form.append("cc_image", ccFile);
  form.append("mlo_image", mloFile);

  const res = await fetch(`${API_BASE}/api/detect_anatomy`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.detail) detail = body.detail;
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }

  return res.json();
}

export async function detectNipple(sessionId, mloCwPolyline) {
  const form = new FormData();
  form.append("session_id", sessionId);
  if (mloCwPolyline) form.append("mlo_cw_polyline", JSON.stringify(mloCwPolyline));

  const res = await fetch(`${API_BASE}/api/detect_nipple`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.detail) detail = body.detail;
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }

  return res.json();
}

export async function analyzePair(sessionId, mloNipple, ccNipple) {
  const form = new FormData();
  form.append("session_id", sessionId);
  if (mloNipple) form.append("mlo_nipple", JSON.stringify(mloNipple));
  if (ccNipple) form.append("cc_nipple", JSON.stringify(ccNipple));

  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.detail) detail = body.detail;
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }

  return res.json();
}

export async function checkHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error("Backend unreachable");
  return res.json();
}
