/**
 * WallCard: one wallpaper tile in any grid (home, popular, category, search).
 * Extracted from cardH() in app.js. Dependencies (face, icon, badges, number
 * formatting, ad slot) are passed in, so the component has no globals.
 */
import { defineComponent } from '../core/component.js';

export function createWallCard(deps) {
  const { face, icon, typeBadges, formatNumber, isRtl, adSlotAfter } = deps;

  const LABEL = {
    dual: 'صفحه‌ی قفل',
    img: 'والپیپر',
  };
  const SUB = 'صفحه‌ی اصلی';
  const seedDelay = (w) => -(w.seed % (w.type === 'dual' ? 8 : 11));

  const render = ({ wall, index, rank = false, placement = '', showAd = false }) => {
    const i = index;
    const badges = wall.type === 'dual' ? typeBadges(wall.type) : '';
    const playBadge =
      wall.type !== 'img' && !rank ? `<span class="vb">${icon('play')}</span>` : '';
    const splitLabel =
      wall.type === 'dual' && !rank
        ? `<span class="ls" style="--d:${seedDelay(wall)}s"><i>${LABEL[wall.type]}</i><i>${SUB}</i></span>`
        : '';
    const rankBadge =
      rank && i < 3
        ? `<span class="rk r${i + 1}">${isRtl() ? formatNumber(i + 1) + '#' : '#' + (i + 1)}</span>`
        : '';

    const card =
      `<button class="card t-${wall.type} ${rank ? 'rkd' : ''}" style="--i:${i % 12}" ` +
      `data-open="${i}" aria-label="${wall.title}">` +
      `<div class="fc">${face(wall, 1)}</div>` +
      `${badges}${playBadge}${splitLabel}${rankBadge}</button>`;

    return card + (showAd ? adSlotAfter(i, placement) : '');
  };

  return defineComponent({
    name: 'WallCard',
    render,
    handlers: {},
  });
}
