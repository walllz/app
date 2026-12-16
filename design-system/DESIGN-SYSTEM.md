# Wallzz Design System (v1, from app v1.9.225)

Sources of truth: `tokens.css` (values) and `pages.css` (components). `tools/build-pages.py` inlines both into every static page.

## Principles
1. Wallpapers are the content; chrome stays neutral.
2. RTL first. Use logical properties (`margin-inline-end`), never left/right.
3. Light and dark come from tokens only. No raw hex in components.
4. Touch targets: 44px for primary actions, 38px minimum for chips.

## Token layers
| Layer | Example | Who uses it |
|---|---|---|
| Primitive | --green-500 | semantic tokens only |
| Semantic | --color-action-primary | components and layout; themes change this |
| Component | --button-bg | one component |

Naming: category, role, variant, state (`--color-action-primary-hover`). Sizes use xs to 2xl; never "big" or "small" in new names. Values live in `tokens.css`.

## Scales
Spacing 4 to 32. Radius 10, 12, 14, 22, pill. Vazirmatn 11 to 26. Motion .15, .25, .45s. Breakpoints 700 and 860px.

## Components
| Component | Class (static / app) | Rules |
|---|---|---|
| Primary button | .cta / .btn | one per view |
| Outline button | .cta.alt / .btn.o | secondary action |
| Chip, tab | .chips a / .chip | current item is filled with --ac |
| Wallpaper card | .grid a / .card | 9:16, radius 14, lazy image, real alt |
| Detail hero | .hero | image + h1 + actions |
| Breadcrumb, pager | nav[aria-label], .pager | on every listing |
| Bottom nav, sheet, toast, skeleton | app only: nav, .sheet, #toast, .sk | glass surface on nav and toast |

## Component states and accessibility
| Component | States | Accessibility | Do not use for |
|---|---|---|---|
| Button | default, focus, pressed, disabled, loading | 44px; label is a verb | navigation between filters |
| Chip | default, current, focus | aria-current on the current item; 38px | the main action |
| Card | loading, loaded, broken image | alt names the wallpaper | text-only content |
| Pager | current, focus | labelled nav | endless in-app feeds |

Static pages currently implement default, current and focus. The other states are the target for the app.

## New page spec
Purpose and search intent; sections in order; data source; empty state (publish no thin page); one h1; breadcrumb; title 60 and description 155 characters; canonical; JSON-LD; links in and out; checked in light, dark and 360px width.

## Governance
- A new raw color or a new component needs a review by the design system owner.
- Every change gets a CHANGELOG line with its blast radius: primitive, semantic or component.
- Deprecate a token for one release before removing it.

## Migration of the app
Done in 1.9.226: base tokens for Skeleton (colors, radius), Sheet (scrim), Toast (background) and Nav (radius). Their other values and variants are not tokenised yet.
Done: Card base (same values, inset focus ring).
Done: Button (tokens scoped on `.btn` in styles.css, same visual values, focus ring added). `.btn.sm` is still 32px tall, below the 38px minimum.
Done: Chip base (same values, focus ring added). Variants in filter rows, sheets and settings keep their own radius and height; the 26px tag chip is below the minimum.
Button, then Chip, then Card, then sheet and nav. One component per release, compared by screenshot.
