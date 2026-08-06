# Shopify Theme — Global Development Standards

## 1. Tech Stack

| Layer | Technology |
|---|---|
| Markup | Semantic HTML5 |
| Styling | CSS3 (Vanilla CSS + CSS Variables) |
| Templating | Shopify Liquid |
| Interactivity | Vanilla JavaScript (ES6+) |
| Animations | GSAP (GreenSock Animation Platform) |
| Search | Shopify Predictive Search API (AJAX / Storefront API) |

> No heavy frameworks (Bootstrap/Tailwind) — keeps the Shopify payload light.

---

## 2. CSS Naming Convention: BEM

Strictly adhering to **BEM (Block, Element, Modifier)** to prevent CSS conflicts.

| Part | Description | Example |
|---|---|---|
| **Block** | Standalone meaningful entity | `.site-header` |
| **Element** | Part semantically tied to a block | `.site-header__logo` |
| **Modifier** | Flag to change appearance/behavior | `.site-header--scrolled` |

```css
.site-header { }
.site-header__logo { }
.site-header__search { }

.site-header--scrolled { }
.site-header__nav-link--active { }
```

---

## 3. File Structure & Architecture

Following **Shopify OS 2.0** theme architecture standards.

```
config/
  settings_schema.json      # Global theme settings (color schemes, typography, spacing)
  settings_data.json

layout/
  theme.liquid              # Root layout

sections/
  *.liquid                  # One file per section

snippets/
  icon-*.liquid             # Inline SVGs
  *.liquid                  # Reusable partials

assets/
  section-[name].css        # Scoped styles per section
  component-[name].css      # Scoped styles per reusable component
  section-[name].js         # JS scoped per section
  component-[name].js       # JS scoped per reusable component

locales/
  en.default.json           # Translatable strings
```

**Rules:**
- One CSS file and one JS file per section or component — no shared/global bundles except for base theme tokens.
- Asset filenames must match their section/component name exactly.
- Each section is responsible for loading its own assets.

```liquid
{{ 'section-[name].css' | asset_url | stylesheet_tag}}
<script src="{{ 'section-[name].js' | asset_url }}" defer></script>
Always import assets in the section file itself, never in the root layout or globally.
```

- Use `"tag": "div"` and `"class": ""` in section schema to suppress Shopify's auto-generated wrapper when you need full control over the outer element.

```json
{
  "name": "Section Name",
  "tag": "div",
  "class": "section-[name]"
}
```

---

## 4. Responsive Breakpoints

Define breakpoints as CSS custom properties and use them consistently across all files.

```css
/* In base theme CSS */
:root {
  --bp-mobile:  375px;
  --bp-tablet:  768px;
  --bp-desktop: 1024px;
  --bp-wide:    1200px;
}
```

| Breakpoint | Width | Usage |
|---|---|---|
| Mobile | 375px | Base styles (mobile-first) |
| Tablet | 768px | `@media (min-width: 768px)` |
| Desktop | 1024px | `@media (min-width: 1024px)` |
| Wide | 1200px | Max-width container cap |

Always write **mobile-first** — base styles target mobile, `min-width` media queries layer up.

---

## 5. Layout & Spacing Standards

- **Max-width:** `1200px`, horizontally centered via `margin-inline: auto`.
- **Horizontal padding:** Applied on the inner `.container` via `padding-inline` — never on the section wrapper itself.
- **Vertical spacing:** Controlled by `padding_top` / `padding_bottom` schema settings applied as inline styles on the section wrapper (the only valid use of inline styles).
- **Every section exposes top and bottom padding settings** in its schema (see §6).

```liquid
<div class="color-{{ section.settings.color_scheme }}" style="padding-top: {{ section.settings.padding_top }}px; padding-bottom: {{ section.settings.padding_bottom }}px;">
  <div class="container">
    {%- comment -%} Section content {%- endcomment -%}
  </div>
</div>
```

```css
.container {
  max-width: 1200px;
  margin-inline: auto;
  padding-inline: 2rem;
}

@media (min-width: 768px) {
  .container {
    padding-inline: 4rem;
  }
}
```

---

## 6. Section Schema Template

Every section **must** include these base settings. Project-specific settings go above them.

```json
{
  "name": "Section Name",
  "tag": "div",
  "class": "section-[name]",
  "settings": [
    {
      "type": "color_scheme",
      "id": "color_scheme",
      "label": "Color scheme",
      "default": "scheme-1"
    },
    {
      "type": "range",
      "id": "padding_top",
      "label": "Top padding",
      "min": 0,
      "max": 120,
      "step": 4,
      "unit": "px",
      "default": 48
    },
    {
      "type": "range",
      "id": "padding_bottom",
      "label": "Bottom padding",
      "min": 0,
      "max": 120,
      "step": 4,
      "unit": "px",
      "default": 48
    }
  ],
  "presets": [
    {
      "name": "Section Name"
    }
  ]
}
```

---

## 7. Color Scheme System

- All color tokens are defined in `/config/settings_schema.json` under `color_schemes`.
- Sections consume color schemes via the `color_scheme` setting — never hardcode colors in section CSS.
- CSS variables (e.g. `--color-background`, `--color-foreground`, `--color-accent`) are emitted by the color scheme and consumed in CSS.
- Class applied to the section wrapper follows the pattern `color-{{ section.settings.color_scheme }}`.

---

## 8. JavaScript Standards

- **Modular:** ES6 classes or module-scoped IIFEs per section/component — no global namespace pollution.
- **Deferred:** All JS assets loaded with `defer: true` — never blocking.
- **Event Delegation:** Used for all dynamically rendered or API-injected elements.
- **Debouncing:** Applied on all `input`/`keyup` handlers that trigger API calls (minimum 300ms).
- **No inline JS** in Liquid files — all logic lives in `assets/*.js`.

---

## 9. GSAP Animation Standards

| Trigger | Animation |
|---|---|
| Scroll down | Collapse announcement bar, shrink/pin header |
| Scroll up | Reveal announcement bar and header |
| Dropdown / Mega-menu open | Fade-in + slide-up |
| Icon hover | Subtle scale or bounce (micro-interaction) |
| Section entrance | Staggered fade-up on elements entering viewport |

- Use `ScrollTrigger` for all scroll-based animations.
- Register all GSAP plugins at the top of each JS file that uses them.
- All GSAP animations **must** respect `prefers-reduced-motion`.

```js
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // GSAP animations
}
```

---

## 10. Predictive Search

- Powered by Shopify Predictive Search API (`/search/suggest.json`).
- Debounced on `keyup` (300ms).
- Results injected into a Liquid-rendered dropdown container via DOM updates.
- Search input wrapper uses `aria-expanded`; results container uses `aria-live="polite"` so screen readers announce updates, plus `role="listbox"` with `role="option"` on each result item.

```html
<div aria-expanded="false" aria-controls="predictive-search-results">
  <input type="search" aria-label="Search" aria-autocomplete="list" />
</div>
<ul id="predictive-search-results" role="listbox" aria-live="polite">
  <!-- injected results -->
</ul>
```

---

## 11. Accessibility (A11y)

- Semantic tags: `<header>`, `<nav>`, `<main>`, `<footer>`, `<form>`, `<section>` used correctly.
- All icon-only buttons carry `aria-label`.
- Dropdowns and overlays use `aria-expanded` + `aria-controls`.
- Dynamic content updates use `aria-live="polite"` (non-critical) or `aria-live="assertive"` (critical).
- Full keyboard navigation with visible `:focus-visible` states on all interactive elements.
- Color contrast must meet WCAG AA minimum (4.5:1 for normal text, 3:1 for large text).

---

## 12. Development Workflow

1. Define color schemes and typography tokens in `settings_schema.json`.
2. Build section markup in Liquid using semantic HTML.
3. Apply BEM CSS — scoped to the section's own CSS file, mobile-first.
4. Load section assets inside the section file (`stylesheet_tag` with `preload`, `script_tag` with `defer`).
5. Wire Shopify settings (linklists, metafields, section schema).
6. Implement JS logic in the section's own JS file.
7. Layer GSAP animations last, after layout and logic are stable.
8. Test at 375px (mobile), 768px (tablet), 1200px+ (desktop).
9. Validate accessibility with keyboard-only navigation and a screen reader.

---

## 13. Code Quality Rules

- No unnecessary comments — only comment complex logic or non-obvious decisions.
- No inline styles except dynamic values from Liquid schema settings (padding, colors from color scheme).
- No `!important` unless overriding third-party styles — document the reason inline.
- All Liquid output must be escaped (`{{ var | escape }}`). Use `| raw` only when rendering known-safe HTML.
- Never use `document.write` or `innerHTML` with unescaped user input.
---

> **Strictly follow all the above standards in every section, snippet, and asset file without exception.**% 