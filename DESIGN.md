---
name: FleetFlow Operations Console
description: Harbor-freight manifest design system for role-tailored supply chain and fleet workspaces.
colors:
  harbor-teal: "#0f6b74"
  harbor-teal-deep: "#0b535a"
  harbor-teal-tint: "#e6f3f4"
  harbor-rail: "#10232a"
  harbor-rail-hover: "#18323c"
  manifest-chalk: "#f6f5f0"
  waybill-paper: "#ffffff"
  ledger-muted: "#efede6"
  hairline-border: "#dfddd4"
  hairline-strong: "#c7c4b8"
  ink-primary: "#131c20"
  ink-muted: "#536268"
  signal-success: "#15803d"
  signal-warning: "#b45309"
  signal-danger: "#b91c1c"
  signal-info: "#0369a1"
typography:
  headline:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.45rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.98rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.74rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.04em"
rounded:
  sm: "6px"
  md: "8px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.harbor-teal}"
    textColor: "{colors.waybill-paper}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  button-primary-hover:
    backgroundColor: "{colors.harbor-teal-deep}"
  button-secondary:
    backgroundColor: "{colors.waybill-paper}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sm}"
    padding: "8px 14px"
  card-ledger:
    backgroundColor: "{colors.waybill-paper}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "18px 20px"
  input-field:
    backgroundColor: "{colors.waybill-paper}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sm}"
    padding: "8px 11px"
---

# Design System: FleetFlow Operations Console

## Overview

**Creative North Star: "The Harbor-Freight Manifest"**

FleetFlow's interface is modeled after intermodal port dispatch manifests and timetable schedules: calm, high-contrast, scannable ledger surfaces backed by a deep maritime slate-teal navigation rail. Rather than generic bright-blue dashboard templates, the workspace uses warm chalk ground tones, crisp white data surfaces, and hairline rules so operational tables, capacities, and cross-service states carry immediate visual clarity.

Each of the six backend roles (`ADMIN`, `LOGISTICS_MANAGER`, `WAREHOUSE_MANAGER`, `FLEET_MANAGER`, `DRIVER`, `CUSTOMER`) operates inside a role-scoped shell with inline slide-over drawers for mutations, keeping primary tables and live status metrics anchored in the first viewport.

**Key Characteristics:**
- Warm chalk manifest ground (`manifest-chalk`) paired with a deep slate-teal rail (`harbor-rail`).
- Single committed primary action color (`harbor-teal`) reserved for primary actions, focus rings, and active navigation.
- Tabular numeric alignment across all weights, capacities, counts, and distances.
- Slide-over drawers and inline panels instead of modal-first interruptions.
- Consistent `1.75px` stroke SVG icon vocabulary with zero decorative emojis or gradients.

## Colors

A restrained operational palette anchored on warm chalk neutrals and one committed harbor teal-cobalt accent, reserving semantic signal colors strictly for operational status and blockers.

### Primary
- **Harbor Teal** (`colors.harbor-teal`): Primary buttons, active navigation item, active chain-strip nodes, progress fill, and keyboard focus rings.
- **Harbor Teal Deep** (`colors.harbor-teal-deep`): Hover state for primary actions and high-contrast text on tinted teal banners.
- **Harbor Teal Tint** (`colors.harbor-teal-tint`): Selected table rows, informational notices, and text selection highlight.

### Neutral
- **Harbor Rail** (`colors.harbor-rail`): Fixed left navigation rail background.
- **Harbor Rail Hover** (`colors.harbor-rail-hover`): Inactive rail navigation hover background.
- **Manifest Chalk** (`colors.manifest-chalk`): Global application canvas and drawer header ground.
- **Waybill Paper** (`colors.waybill-paper`): Primary card, table, input, and topbar surface.
- **Ledger Muted** (`colors.ledger-muted`): Table headers, secondary panels, disabled inputs, and progress track background.
- **Hairline Border / Strong** (`colors.hairline-border`, `colors.hairline-strong`): Full `1px` structural borders separating cards, tables, and inputs.
- **Ink Primary / Muted** (`colors.ink-primary`, `colors.ink-muted`): Primary data/headings and secondary labels (`≥4.5:1` contrast).

### Named Rules
**The Signal-Only Semantics Rule.** Emerald (`signal-success`), amber (`signal-warning`), crimson (`signal-danger`), and sky (`signal-info`) appear strictly on operational badges, toast notifications, and blocked/ready notices—never as decorative card accents.

## Typography

**Body / UI Font:** System grotesque sans (`system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`)
**Data / Identifier Font:** Monospace (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`) for UUIDs, `PKG-...` barcodes, and license plates only.

**Character:** Workhorse operational clarity at a tight fixed `rem` scale so dense tables, KPIs, and drawer forms stay scannable without display-font noise.

### Hierarchy
- **Headline** (`700`, `1.45rem`, `1.2` line-height): Workspace page title (`h1`).
- **Title** (`600`, `0.98rem`, `1.3` line-height): Card headers and slide-over drawer titles.
- **Body** (`400`, `0.875rem`, `1.5` line-height, `max-width: 72ch` on subtitles): Table cells, descriptions, and form fields.
- **Label** (`600`, `0.74rem`, `0.04em` letter-spacing, uppercase): KPI strip labels and table column headers.

### Named Rules
**The Tabular Ledger Rule.** Every KPI value, weight, volume, capacity percentage, and table cell enables `font-variant-numeric: tabular-nums` so numbers align vertically across rows.

## Layout

The shell divides into a fixed `252px` left role-scoped rail, a sticky `56px` topbar housing the Role Switcher and optional Acting Driver / Customer ID controls, and a `1360px` max-width scrolling workspace frame. Below `880px`, the rail collapses horizontally above the topbar so field drivers and tablet operators retain full access to controls.

## Elevation & Depth

Surfaces are flat by default and rely on `1px` hairline borders (`hairline-border`) and tonal separation (`manifest-chalk` vs `waybill-paper` vs `ledger-muted`). Soft shadows appear only where elements float above the canvas: slide-over drawers (`-12px 0 36px rgba(16, 35, 42, 0.16)`), toast notifications, and subtle `1px` resting card borders.

### Named Rules
**The Flat-By-Default Rule.** Cards and table containers never stack heavy drop shadows; depth is reserved for slide-over drawers and transient feedback toasts.

## Shapes

Controlled, utilitarian radii (`6px` on buttons, inputs, and inline badges; `8px` on cards, drawers, and chain strips; `999px` pills reserved strictly for status badges and progress tracks). Every container uses full `1px` borders rather than one-sided accent bars.

## Components

### Buttons
- **Shape:** Subtle `6px` radius (`rounded.sm`), single-line label with optional `15px` stroke SVG icon.
- **Primary:** `harbor-teal` fill with white text (`padding: 8px 14px`); shifts to `harbor-teal-deep` on hover and translates `1px` on active press.
- **Secondary / Danger / Status:** `waybill-paper` fill with `hairline-strong` border for secondary actions; soft crimson tint for destructive actions transitioning to solid crimson on hover.

### Cards / Containers
- **Corner Style:** `8px` radius (`rounded.md`) on `waybill-paper` background with `1px solid` `hairline-border` and `18px 20px` padding.
- **KPI Strip:** Equal-height compact cells displaying uppercase label, `1.55rem` tabular metric, and single-line supporting count.

### Inputs / Fields
- **Style:** `waybill-paper` background, `1px solid` `hairline-strong` stroke, `6px` radius, and `harbor-teal` caret.
- **Focus:** Border shifts to `harbor-teal` with a soft `3px` rgba teal ring (`rgba(15, 107, 116, 0.14)`).

### Navigation
- **Rail & Topbar:** `harbor-rail` background with `harbor-teal` active pill, `harbor-rail-hover` hover state, and sticky `waybill-paper` topbar holding the workspace Role Switcher.

### Manifest Chain Strip (`ff-manifest-chain`)
- **Purpose:** Signature horizontal pipeline (`Order → Storage Bay → Driver & Vehicle → Route Stop → Delivered`) set in a timetable column rhythm showing `done`, `active`, `blocked`, and `pending` stages across microservices.

### Slide-Over Drawer (`ff-drawer`)
- **Purpose:** Non-blocking right-hand panel (`180ms` exponential slide transition, Escape-to-close) used for create/edit forms, route stop planning, incident reporting, and readiness inspections while keeping the underlying table visible.

## Do's and Don'ts

### Do:
- **Do** scope navigation strictly to the active role's real backend endpoints (`ROLE_WORKSPACES`).
- **Do** use `ff-drawer` for create, edit, and multi-step stop management so primary tables sit immediately above the fold.
- **Do** pair every async surface with a skeleton loader and an instructive empty state.

### Don't:
- **Don't** place eyebrows/kickers above `h1` headings or decorative left border bars on cards.
- **Don't** use Unicode glyphs or emojis as UI icons; use `ff-icon` SVG icons exclusively.
- **Don't** invent unimplemented backend UI (e.g., JWT login screens or `Notifications` inboxes).
