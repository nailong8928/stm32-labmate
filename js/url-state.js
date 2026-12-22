// URL query-parameter state persistence for sharing calculator presets

export function readUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const obj = {};
  for (const [k, v] of params.entries()) {
    obj[k] = v;
  }
  return obj;
}

export function buildShareUrl(stateObj) {
  const url = new URL(window.location.href);
  url.search = '';
  for (const [k, v] of Object.entries(stateObj)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export function replaceUrlState(stateObj) {
  try {
    const nextUrl = buildShareUrl(stateObj);
    window.history.replaceState(null, '', nextUrl);
  } catch (_) {
    // Ignore history API restrictions under restricted file:// contexts
  }
}
