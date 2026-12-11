/**
 * Performance targets. One place, read by tools/check-vitals.mjs (and by the asset audit in the next step).
 * Core Web Vitals "good" limits are Google's published thresholds, judged at the 75th percentile.
 */
export const VITALS = {
  lcp: { label: 'LCP', unit: 'ms', good: 2500, poor: 4000 },
  inp: { label: 'INP', unit: 'ms', good: 200, poor: 500 },
  cls: { label: 'CLS', unit: '', good: 0.1, poor: 0.25 },
};

export const PERCENTILE = 75;

/** Lighthouse is a lab tool: it has no INP in a page-load run. Total Blocking Time is the usual stand-in. */
export const LAB_PROXY = { inp: { audit: 'total-blocking-time', label: 'TBT (lab stand-in for INP)' } };

export function rate(metric, value) {
  const v = VITALS[metric];
  if (!v || typeof value !== 'number' || Number.isNaN(value)) return 'unknown';
  return value <= v.good ? 'good' : value <= v.poor ? 'needs-improvement' : 'poor';
}

/** limits used by tools/audit-assets.mjs (raw bytes on disk, before compression) */
export const ASSETS = {
  jsFileKb: 150,
  cssFileKb: 60,
  imageKb: 100,
  /* a file with more lines than this and a shorter average line than this was not minified */
  minify: { minLines: 40, maxAvgLine: 60, minBytes: 2048 },
};
