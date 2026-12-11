/**
 * Feature entry for the Me page. Sheets and sub-pages are separate
 * components; this file only composes them.
 */
export function meBody({ state, sections }) {
  return [
    sections.profile(state.user),
    sections.subscription(state.sub),
    sections.app(state),
  ].join('');
}
