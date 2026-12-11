/**
 * Component contract used by every feature.
 *
 *   defineComponent({
 *     name: 'WallCard',
 *     render: (props) => htmlString,   // pure: props in, markup out
 *     handlers: { open: ({ data }) => ... }, // optional, keyed by data-act
 *   })
 *
 * - render() is pure, so it can be unit-tested in Node without a DOM.
 * - mount(el, props) writes markup and wires delegated handlers once.
 * - update(props) re-renders in place; no handler duplication.
 */
export function defineComponent({ name, render, handlers = {} }) {
  if (typeof render !== 'function') throw new Error(`${name}: render is required`);
  return {
    name,
    html: (props) => render(props),
    mount(el, props, delegateFn) {
      el.innerHTML = render(props);
      if (!el.__wzBound && delegateFn) {
        el.__wzBound = true;
        el.__wzOff = delegateFn(el, handlers);
      }
      el.__wzProps = props;
      return el;
    },
    update(el, props) {
      el.innerHTML = render(props);
      el.__wzProps = props;
      return el;
    },
    unmount(el) {
      if (el.__wzOff) el.__wzOff();
      el.__wzBound = false;
      el.innerHTML = '';
    },
  };
}
