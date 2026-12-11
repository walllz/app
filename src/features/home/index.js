/**
 * Feature entry for Home. Owns its own slice of state and its components.
 * Step 1 scope: the action shapes and the composition only.
 * TODO(step 2+): move the real ordering rules (content preferences, 4:1 mix)
 * out of app.js into this feature; they are not reproduced here yet.
 */
export const homeActions = {
  setTab: (state, tab) => ({ ...state, ui: { ...state.ui, htab: tab } }),
  setQuery: (state, q) => ({ ...state, ui: { ...state.ui, q } }),
};

export function homeBody({ state, grid, walls, matches }) {
  const list = walls.filter((w) => matches(w, state.ui));
  return grid.html({ list, placement: 'home' });
}
