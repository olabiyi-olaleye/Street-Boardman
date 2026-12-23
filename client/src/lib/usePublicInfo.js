import { useEffect, useState } from 'react';
import { api } from '../api/client';

// GET /public/info, read once per page load and shared (FEAT-102/103).
// Until it arrives, and if it fails, nothing optional is shown: no consent
// box, no business details.
let cached = null;
let pending = null;

function load() {
  if (!pending) {
    pending = Promise.resolve()
      .then(() => api.get('/public/info'))
      .then((d) => { cached = d; return d; })
      .catch(() => { pending = null; return null; });
  }
  return pending;
}

export function usePublicInfo() {
  const [info, setInfo] = useState(cached);
  useEffect(() => {
    if (cached) return undefined;
    let live = true;
    load().then((d) => { if (live && d) setInfo(d); });
    return () => { live = false; };
  }, []);
  return info;
}

export function clearPublicInfoCache() {
  cached = null;
  pending = null;
}
