/**
 * Grid: a list of WallCards with a feed ad every N cards.
 * Replaces grid() in app.js. Pure: list in, markup out.
 */
export function createGrid({ card, adAfterCount, adAtIndex, adSlot }) {
  return {
    name: 'WallGrid',
    html({ list, rank = false, noEnd = false, placement = '' }) {
      const cards = list
        .map((wall, index) =>
          card.html({
            wall,
            index,
            rank,
            placement,
            showAd: adAtIndex(index),
          })
        )
        .join('');
      const endAd =
        !noEnd && list.length >= 6 && list.length < adAfterCount()
          ? adSlot(0, placement)
          : '';
      return `<div class="grid">${cards}${endAd}</div>`;
    },
  };
}
