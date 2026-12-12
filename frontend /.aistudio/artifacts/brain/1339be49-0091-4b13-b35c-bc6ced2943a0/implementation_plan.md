# CINESTHETIC — Editorial Typography Refinement Plan

Refining CINESTHETIC's entire type system to replace generic, overly heavy geometric styling with an art-directed, cinema-editorial identity built on **Instrument Sans**, **Newsreader**, and **IBM Plex Mono**—while keeping every existing layout, orange-and-black color token, image, and interaction untouched.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> All three art-direction preferences below were confirmed during discovery and govern the typography rollout across every screen and modal.

- **Confirmed Decision 1 — Heading Casing**: Hero movie titles and section headings will transition from forced heavy uppercase to **natural title case** set in Instrument Sans (weights `500–600`) with tight, optically tuned negative tracking and fluid `clamp()` sizing.
- **Confirmed Decision 2 — Navigation & Buttons**: Primary navigation links, category tabs, and action buttons will use **natural title case with refined spacing** in Instrument Sans (`500` for nav, `550–600` for buttons), removing artificial wide uppercase tracking and excessive bolding.
- **Confirmed Decision 3 — Editorial Serif Presence**: **Newsreader** (italic and regular) will appear selectively across **taglines, movie quotations, section subtitles, and the brand's `Archive` accent**, creating literary film-journal contrast without competing with core UI legibility.

---

## 1. Overview & Core Concept

- **What It Does**: Replaces the current four-font stack (`Plus Jakarta Sans`, `Space Grotesk`, `Cormorant Garamond`, `JetBrains Mono`) and heavy `700–900` uppercase styling with a disciplined three-family CSS token architecture inspired by Apple's optical precision, A24's understated cinematic confidence, MUBI's film-journal elegance, and Linear's crisp UI hierarchy.
- **Target Audience / Persona**: Film enthusiasts, live-event goers, and cinema operators browsing screenings, reserving seats, and managing venues across desktop, tablet, and mobile viewports.
- **Key Value**: Elevates CINESTHETIC from a bold template-like aesthetic into a refined, independently art-directed cinema and culture platform with noticeably higher readability over dark photographic backdrops and zero layout regressions.

---

## 2. User Experience & Visual Design

### Key User Flows (Typography Impact)

1. **Cinematic Intro & Arrival**: The opening reveal sets the tone immediately—`CINESTHETIC` in crisp medium-semibold Instrument Sans paired with a delicate Newsreader Italic `archive` mark, quiet IBM Plex Mono edition metadata, and restrained skip/audio controls.
2. **Hero Spotlight & Discovery**: Featured film titles command the viewport via responsive `clamp()` sizing (`500–600` weight, `-0.03em` tracking) rather than heavy all-caps shouting. Subtitles and film taglines render in Newsreader Italic as film-journal pull quotes; runtimes, formats, and ratings sit cleanly in IBM Plex Mono with tabular figures.
3. **Browsing Rails, Cards & Detail Pages**: Section headings shift to balanced title case with generous optical rhythm. Movie/event cards prioritize scannable titles (`500–600`), comfortable body descriptions (`400`, relaxed leading), and quiet archival metadata.
4. **Booking Flow, Profile, Modals & Admin Studio**: Every step of seat selection, checkout pricing, digital ticket passes, search/auth dialogs, and the Admin Operations Studio inherits the unified token scale with tabular numerals (`tabular-nums`) for prices, dates, ratings, and seat matrices.

### Visual Identity & Theme

- **Aesthetic Direction**: Contemporary digital cinema monograph—restrained, tactile, editorial, and free of artificial heaviness or wide-tracked ordinary text.
- **Color Palette & Mood**: Preserved 100% as-is (`--bg-primary`, `--surface-card`, `--text-primary`, `--text-secondary`, `--text-muted`, `--brand-orange`, dark and light themes). Dark-surface typography receives subtle optical smoothing (`-webkit-font-smoothing: antialiased`) and balanced contrast weights so medium text stays crisp over photography.
- **Typography & Hierarchy**:

| Role | Typeface | Weight | Size & Leading | Tracking & Casing |
| :--- | :--- | :--- | :--- | :--- |
| **Hero Movie Title** | Instrument Sans | `500`–`600` | `clamp(2.25rem, 5vw, 4.25rem)` / `1.02` | `-0.03em`, Title Case, `text-wrap: balance` |
| **Page / Detail Title** | Instrument Sans | `500`–`600` | `clamp(1.85rem, 3.6vw, 3.25rem)` / `1.08` | `-0.025em`, Title Case |
| **Section Heading** | Instrument Sans | `500`–`600` | `clamp(1.45rem, 2.4vw, 2.15rem)` / `1.15` | `-0.025em`, Title Case |
| **Card Title** | Instrument Sans | `500`–`600` | `0.95rem`–`1.05rem` / `1.3` | `-0.015em`, Natural Case |
| **Navigation Links** | Instrument Sans | `500` | `0.8125rem` (`13px`) / `1.2` | `-0.005em`, Title Case, `whitespace-nowrap` |
| **Buttons & CTAs** | Instrument Sans | `550`–`600` | `0.8125rem`–`0.875rem` / `1.1` | `-0.005em`, Title Case |
| **Body & Descriptions** | Instrument Sans | `400` | `0.9375rem`–`1rem` / `1.6`–`1.65` | `0em`, Natural Case |
| **Quotes, Taglines & Subtitles** | Newsreader | `400` Italic / Regular | `0.95rem`–`1.25rem` / `1.5` | `0em`–`0.005em`, Natural Case |
| **Archival Metadata & Labels** | IBM Plex Mono | `400`–`500` | `0.6875rem`–`0.75rem` (`11–12px`) / `1.3` | `0.06em`–`0.12em`, Restrained Uppercase, `tabular-nums` |

- **Component Styling & Layout**: Zero structural, spacing-grid, border, icon, or color redesign. Only typographic properties (font families, weights, fluid sizes, line heights, letter spacing, and forced casing utilities) are refined, carefully guarding header width and card truncation so nothing wraps or overflows.

### Interactive Feedback & Motion

- All existing Motion transitions, parallax hero scroll, hover micro-interactions, and modal entrances remain completely intact, with typography sizing tuned so animated elements (such as rotating languages and hero slide swaps) maintain stable vertical bounds with zero layout shift.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Weight Ceiling Discipline (`400–600`)**
  - *Chosen Approach*: Replace `font-black` (`900`), `font-extrabold` (`800`), and pervasive `font-bold` (`700`) with deliberate steps across `400`, `450`, `500`, `550`, and `600` using Instrument Sans's variable weight axis.
  - *Why*: Eliminates the "chunky AI template" look and lets hierarchy come from scale, contrast, and spacing rather than brute-force boldness.
  - *Alternatives Considered*: Keeping `700` on hero headlines—rejected because Instrument Sans at `550–600` with tight negative tracking reads noticeably sharper and more cinematic at large sizes.

- **Decision 2 — Semantic Typography Token Layer in Global CSS**
  - *Chosen Approach*: Define root CSS custom properties (`--font-sans`, `--font-editorial`, `--font-mono`, `--text-hero`, `--text-section`, `--tracking-display`, `--tracking-mono`, etc.) alongside clean utility classes (`.type-hero`, `.type-section`, `.type-editorial`, `.type-meta`, `.type-button`) while preserving compatibility with Tailwind v4 font theme variables.
  - *Why*: Guarantees visual consistency across all views, modals, and the Admin Studio, and makes future tuning single-source-of-truth.
  - *Alternatives Considered*: Ad-hoc inline Tailwind utility tweaks per component—rejected because it causes tracking and weight drift over time.

- **Decision 3 — Restrained Monospace Tracking (`0.06em–0.12em`)**
  - *Chosen Approach*: Dial back extreme `tracking-[0.35em]`–`tracking-[0.4em]` eyebrow labels to crisp `0.08em–0.12em` in IBM Plex Mono (`400`–`500`), and remove `font-mono` from ordinary UI buttons or prose.
  - *Why*: Extreme tracking breaks word cohesion and makes eyebrows look overly stylized; subtle tracking preserves an authentic archival cinema catalog feel.
  - *Alternatives Considered*: Removing monospace eyebrows altogether—rejected because subtle archival metadata (`Vol. 01`, durations, seat codes, edition tags) is a core part of CINESTHETIC's personality.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Typography Token & Component Propagation Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    FONT LOADING & FALLBACK LAYER                        │
│  Google Fonts: Instrument Sans (400..600) + Newsreader (opsz, 400..500  │
│  roman & italic) + IBM Plex Mono (400, 500) · Old 4 fonts removed       │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│               CSS TYPOGRAPHY DESIGN TOKENS & THEME LAYER                │
│  • Font Families: --font-sans · --font-editorial · --font-mono          │
│  • Fluid Scale:   --text-hero (clamp) · --text-page · --text-section    │
│  • Optical Rules: negative display tracking · tabular-nums · balance    │
│  • Semantic Roles: .type-hero · .type-editorial · .type-meta · .type-ui │
└──────┬───────────────────┬─────────────────────┬────────────────────────┘
       │                   │                     │
       ▼                   ▼                     ▼
┌──────────────┐   ┌───────────────────┐   ┌──────────────────────────────┐
│ SHELL & NAV  │   │ EDITORIAL & MEDIA │   │ FLOWS, MODALS & OPERATIONS   │
│ • Intro      │   │ • Hero Carousel   │   │ • 4-Step Booking & Ticket    │
│ • Header     │   │ • Category/Filter │   │ • Search / Location / Auth   │
│ • Drawer     │   │ • Rails & Cards   │   │ • Trailer Modal              │
│ • Footer     │   │ • Movie/Event     │   │ • User Profile Dashboard     │
│              │   │   Detail Views    │   │ • Admin Operations Studio    │
└──────────────┘   └───────────────────┘   └──────────────────────────────┘
```

### Data Model & State

- No changes to application data schemas, authentication state, booking state, or local persistence. All existing movie, event, venue, show, and ticket data structures remain untouched; only visual presentation and hardcoded all-caps section header strings (converted cleanly to title case where passed as display labels) are updated.

### Interactive Component & State Mapping

- **Header & Mobile Drawer**: Single-line `whitespace-nowrap` navigation links in Instrument Sans `500`, clean title-case triggers (`Sign In`, `Tickets`, `Admin Studio`), and preserved interactive search/location/theme/auth handlers.
- **Hero Carousel & Featured Event**: Fluid `clamp()` title hierarchy with Newsreader Italic subtitles/taglines, IBM Plex Mono metadata (`tabular-nums` ratings, runtimes, dates), and `550–600` weight primary/secondary CTA buttons.
- **Detail Views, Booking Flow & Digital Ticket**: Consistent typographic scale across cast/reviews, date/venue selectors, seat map coordinates (IBM Plex Mono tabular grid), checkout price breakdowns, and scannable digital ticket metadata.
- **Admin Operations Studio & Modals**: Disciplined Linear-style UI typography in Instrument Sans (`400–600`) paired with IBM Plex Mono for database IDs, schema columns, capacities, and seat codes, ensuring zero clipping or table overflow across desktop, tablet, and mobile viewports.

### Verification Strategy

- Compile and lint checks (`tsc --noEmit` + production build) to guarantee zero regressions.
- Full codebase audit verifying all legacy font imports and excessive `font-black`/`font-extrabold`/`tracking-[0.35em]` overrides are eliminated.
- Cross-viewport verification across desktop, tablet, and mobile breakpoints for navigation fit, hero title containment, card truncation, and readability over dark cinematic backdrops.
