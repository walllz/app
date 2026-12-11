# Components

Each component is a factory that takes its dependencies and returns a
`defineComponent` object (see `src/core/component.js`).

Rules:
1. `render(props)` is pure. No reads from globals, no DOM queries, no timers.
2. Dependencies (icons, formatting, ad slots, language flag) are injected.
3. User intent goes out as `data-act` attributes. Handlers are registered by
   the owning feature, not by the component.
4. A component never mutates the store. It calls the action passed to it.
