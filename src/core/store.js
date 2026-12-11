/**
 * Minimal state container. One source of state, read-only from views,
 * changed only through named actions. No framework, no globals.
 *
 *   const store = createStore({ favs: [] }, {
 *     addFav: (state, id) => ({ ...state, favs: [...state.favs, id] }),
 *   });
 *   store.subscribe(s => render(s));
 *   store.dispatch('addFav', 'w-123');
 */
export function createStore(initial, actions = {}) {
  let state = Object.freeze({ ...initial });
  const listeners = new Set();
  let scheduled = false;

  const notify = () => {
    scheduled = false;
    for (const fn of listeners) fn(state);
  };

  return {
    get state() {
      return state;
    },
    select(fn) {
      return fn(state);
    },
    dispatch(name, payload) {
      const reducer = actions[name];
      if (!reducer) throw new Error(`Unknown action: ${name}`);
      const next = reducer(state, payload);
      if (next === state) return state;
      state = Object.freeze({ ...next });
      // Batch notifications within one tick so several dispatches cause one render.
      if (!scheduled) {
        scheduled = true;
        queueMicrotask(notify);
      }
      return state;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
