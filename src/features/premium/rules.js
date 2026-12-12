/**
 * Wallzz+ and birthday-gift rules (step 3, slice 4). Mirrors in app.js:
 * `prem`, `left`, `active`, `gift`, `adfree`, `bdNext`, `subCard`, `giftCard`,
 * `bdBan`; `purchaseSub` describes the record to write only after a payment is verified. Nothing reads globals or the
 * clock: `now` (ms) and the saved state are passed in, and the markup helpers
 * (`ic`, `fa`, `esc`, `dstr`) are injected.
 *
 * State shapes: S.premium (bool), S.sub {plan 0|1|2, start, end|null, auto},
 * S.gift {until, y}, S.user {name, birth 'YYYY-MM-DD'}.
 */

export const DAY = 864e5;
export const PLAN_NAMES = ['ماهانه', 'سالانه', 'همیشگی'];

/** Premium is on and the subscription has not run out (a lifetime plan has no end). */
export const isPremium = (S, now) => {
  const u = S.sub;
  return !!S.premium && (!u || !u.end || u.end > now);
};

/** Whole days left, never negative. */
export const daysLeft = (u, now) => Math.max(0, Math.ceil((u.end - now) / DAY));

/** Premium and not in the last 7 days of a timed plan. */
export const isActive = (S, now) => isPremium(S, now) && !(S.sub && S.sub.end && daysLeft(S.sub, now) <= 7);

/** The 24 h birthday gift is running. */
export const hasGift = (S, now) => !!(S.gift && S.gift.until > now);

/** No ads: premium or a running gift. */
export const isAdFree = (S, now) => isPremium(S, now) || hasGift(S, now);

/** Days until the next birthday (0 = today), in local time. `birth` is 'YYYY-MM-DD'. */
export const birthdayIn = (birth, now) => {
  const [, m, d] = birth.split('-').map(Number);
  const n = new Date(now);
  const t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  let x = new Date(n.getFullYear(), m - 1, d);
  if (x < t0) x = new Date(n.getFullYear() + 1, m - 1, d);
  return Math.round((x - t0) / DAY);
};

/** The subscription record shape to create after server-side payment verification. */
export const purchaseSub = (plan, now) => ({
  plan,
  start: now,
  end: plan === 0 ? now + 30 * DAY : plan === 1 ? now + 365 * DAY : null,
  auto: plan !== 2,
});

/** True when the buyer already has Wallzz+ on a different plan (plan change, not a first purchase). */
export const isPlanChange = (S, plan, now) => !!(isPremium(S, now) && S.sub && S.sub.plan !== plan);

/** The status card on the Me page. Mirrors subCard. */
export function subCardHtml(S, { now, ic, fa, dstr }) {
  const u = S.sub;
  if (!u) return '';
  if (u.end && u.end <= now)
    return `<div class="subc ex" data-act="simcycle"><div class="sh1">${ic('crown')}<b>اشتراک والز+ منقضی شد</b></div><p>اشتراک ${PLAN_NAMES[u.plan]}‌تان در ${dstr(u.end)} تمام شد. تمدید کنید تا دوباره بدون تبلیغ باشید و با کیفیت اصلی دانلود کنید.</p><button class="btn big" data-go="premium">تمدید اشتراک</button></div>`;
  const L = u.end ? daysLeft(u, now) : 0;
  const soon = u.end && L <= 7;
  const tot = u.plan === 0 ? 30 : 365;
  const p = u.end ? Math.min(100, Math.max(4, (L / tot) * 100)) : 100;
  return `<div class="subc ${soon ? 'soon' : ''}" data-act="simcycle"><div class="sh1">${ic('crown')}<b>والز+</b><span class="stt"><i></i>${soon ? 'رو به پایان' : 'فعال'}</span><span class="sc2"><button class="ib2" data-act="subm" aria-label="مدیریت اشتراک">${ic('settings')}</button></span></div><div class="rows"><div>${ic('layers')}<span>طرح</span><b>${PLAN_NAMES[u.plan]}</b></div></div>${u.end ? `<div class="pbar"><i style="--p:${p}%"></i></div><small>${soon ? 'فقط ' + fa(L) + ' روز تا پایان اشتراک مانده است' : fa(L) + ' روز از اشتراکتان مانده است'}</small>${soon ? '<button class="btn big" data-go="premium">تمدید اشتراک</button>' : ''}` : '<small>بدون محدودیت زمانی؛ نیازی به تمدید نیست</small>'}</div>`;
}

/** The birthday-gift info card. `birth` empty = ask for the date. Mirrors giftCard. */
export function giftCardHtml(birth, { now, ic, fa }) {
  if (!birth)
    return `<div class="gc off">${ic('gift')}<div><b>هدیه‌ی روز تولد</b><p>تاریخ تولدت را وارد کن تا در روز تولدت یک هدیه‌ی ویژه از والز برایت آماده باشد.</p></div></div>`;
  const n = birthdayIn(birth, now);
  return `<div class="gc">${ic('gift')}<div><b>${n === 0 ? 'امروز تولدته! 🎂' : 'هدیه‌ی روز تولدت 🎁'}</b><p>${n === 0 ? 'هدیه‌ات را از صفحه‌ی اصلی بردار.' : 'یک روز والز+ هدیه بگیر: ۲۴ ساعت بدون تبلیغ.'}</p>${n ? `<small>${fa(n)} روز دیگر تا تولدت</small>` : ''}</div></div>`;
}

/** The home banner on the user's birthday. Mirrors bdBan. Returns '' on other days. */
export function birthdayBannerHtml(S, { now, ic, fa, esc }) {
  const u = S.user;
  if (!u || !u.birth || birthdayIn(u.birth, now) !== 0) return '';
  const y = new Date(now).getFullYear();
  if (hasGift(S, now))
    return `<div class="gc bn">${ic('gift')}<div><b>هدیه‌ی تولدت فعال است 🎂</b><p>تا ${fa(Math.ceil((S.gift.until - now) / 36e5))} ساعت دیگر بدون تبلیغ هستید.</p></div></div>`;
  if (S.gift && S.gift.y === y) return '';
  return `<div class="gc bn">${ic('gift')}<div><b>تولدت مبارک ${esc(u.name)}! 🎂</b><p>هدیه‌ی والز برای امروز: ۲۴ ساعت بدون تبلیغ.</p><button class="btn" data-act="giftclaim">دریافت هدیه</button></div></div>`;
}
