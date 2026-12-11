/**
 * Analytics, real-user timing and client error reports.
 * All three are fire-and-forget (keepalive) and must never block the UI.
 * Argument names match the SQL signatures in supabase/migrations/009 and 010,
 * and the client_errors table from 008.
 */
export function createTelemetryService({ http, dntOn = () => false }) {
  const off = () => !http.enabled || dntOn();
  return {
    trackEvent(ev, route = '', device = '') {
      if (off()) return;
      http.fireRpc('track_event', { p_ev: ev, p_route: route, p_device: device });
    },
    rumTrack(rows) {
      if (off() || !rows || !rows.length) return;
      http.fireRpc('rum_track', { p_rows: rows });
    },
    reportError(row) {
      if (off()) return;
      // a failing report must never become a new unhandled rejection (that would report again, forever)
      Promise.resolve(http.post('client_errors', row, { keepalive: true })).catch(() => {});
    },
  };
}
