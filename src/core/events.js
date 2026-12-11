/**
 * Event delegation helpers. Components declare intent with data-act="name"
 * and data-* payloads; one listener per root handles everything.
 */
export function actionFrom(target, root) {
  const el = target && target.closest ? target.closest('[data-act]') : null;
  if (!el || !root.contains(el)) return null;
  return { act: el.dataset.act, el, data: { ...el.dataset } };
}

export function delegate(root, handlers) {
  const onClick = (e) => {
    const hit = actionFrom(e.target, root);
    if (!hit) return;
    const fn = handlers[hit.act];
    if (fn) fn(hit, e);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
