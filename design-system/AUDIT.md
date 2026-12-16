# Wallzz design system audit (app v1.9.225)

## Token usage in styles.css
| Property | Distinct values | Declarations |
|---|---|---|
| border-radius | 30 | 172 |
| font-size | 36 | 135 |
| gap | 21 | 148 |
| hex color | 92 | 157 |

## Contrast (WCAG 2.1 AA)
| Pair | Ratio | Needed | Result |
|---|---|---|---|
| text.primary on page, light | 17.33 | 4.5 | Pass |
| text.secondary on page, light | 4.62 | 4.5 | Pass |
| text.secondary on page, dark | 7.20 | 4.5 | Pass |
| text on primary action | 8.13 | 4.5 | Pass |
| #2ecc71 focus ring on light page | 1.96 | 3 | Fail |
| #1a8f4d focus ring on light page | 3.86 | 3 | Pass |
| danger #ff5a6e as text on white | 3.03 | 4.5 | Fail |
| border on page, light | 1.18 | 3 | Fail |

Borders that are decorative are exempt; a control identified only by its border is not.

## Priorities
1. Blocker: use `--color-focus-ring` (darker green in light theme). Done on static pages, done on app buttons, open on other app controls.
2. Serious: keep danger red for icons and large shapes, not body text.
3. Serious: move app Button, Chip and Card to component tokens.
4. Minor: snap radius and type to the scales.

## Maturity
Early: tokens and static components are shared and documented; the app still has its own values.

## Not audited
Keyboard order, screen reader behaviour and reduced motion in the app.
