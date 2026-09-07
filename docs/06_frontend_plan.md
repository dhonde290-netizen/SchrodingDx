# 06 — Frontend Design Brief: SchrodingDx Quantum Diagnostic Platform
## Vite 5 (SWC) + React 18 + Tailwind CSS v3 + Tauri v2 — Google Stitch Design Spec

> **Purpose**: Complete UI/UX design specification for the SchrodingDx hybrid quantum-classical early disease detection platform. This document is the **primary design brief for Google Stitch**. Every screen, component, state, and interaction is fully specified here with live API contracts.
>
> **Backend status**: All APIs are **live and production-ready** at `http://localhost:8000` (Dx) and `http://localhost:8002` (Tx). Frontend is the only remaining deliverable.

---

## Table of Contents

1. [Brand Identity & Design System](#1-brand-identity--design-system)
2. [Application Shell & Navigation](#2-application-shell--navigation)
3. [Page 1 — Diagnostic Dashboard (`/`)](#3-page-1--diagnostic-dashboard-)
4. [Page 2 — Quantum Circuit Inspector (`/circuit`)](#4-page-2--quantum-circuit-inspector-circuit)
5. [Page 3 — Benchmark Battleground (`/benchmarks`)](#5-page-3--benchmark-battleground-benchmarks)
6. [Page 4 — Audit Log & History (`/history`)](#6-page-4--audit-log--history-history)
7. [Therapeutic (CRISPR) Panel — Overlay on Dashboard](#7-therapeutic-crispr-panel--overlay-on-dashboard)
8. [Complete Component Catalogue](#8-complete-component-catalogue)
9. [Live API Contract (All Endpoints)](#9-live-api-contract-all-endpoints)
10. [Global State Shape (Zustand)](#10-global-state-shape-zustand)
11. [File Structure](#11-file-structure)
12. [Build Commands](#12-build-commands)
13. [Sprint Checklist](#13-sprint-checklist)

---

## ⚡ Tech Stack — Audited & Optimised

> [!IMPORTANT]
> The original scaffold used **Next.js 14 + framer-motion + Three.js**. This stack is **not appropriate** for a Tauri desktop app targeting `<25MB` RAM. The table below documents every technology decision with rationale.

---

## 🏠 App vs PWA vs Website — Decision

> [!CAUTION]
> **The backend runs at `localhost:8000` and `localhost:8002`.** This single constraint eliminates two of the three options.

| Option | Can reach `localhost:8000`? | Verdict |
|---|---|---|
| **Deployed Website** (e.g. Vercel) | ❌ No — HTTPS origin blocked from hitting HTTP localhost (mixed-content policy) | **Eliminated** |
| **PWA** (installed from browser) | ❌ No when deployed; ⚠️ Yes only if served locally — but gives nothing over Tauri | **Eliminated** |
| **Tauri Native Desktop App** | ✅ Yes — webview runs in same OS context as backend, full localhost access | **✅ Chosen** |

**Additional reasons Tauri wins:**
- Backend FastAPI services can be launched as **Tauri sidecars** (automatic lifecycle management)
- App works fully **offline** after install
- `~600KB` Rust shell vs Electron's `~50MB`
- Clinical feel: native window chrome, native file dialogs for CSV upload
- Tauri v2 scaffold is **already in the repo**

---

### Chosen Stack

| Layer | Technology | Why |
|---|---|---|
| **Bundler / Dev server** | **Vite 5** | ~200ms cold start vs Next.js ~4s; instant HMR |
| **Transform compiler** | **SWC** (`@vitejs/plugin-react-swc`) | 20× faster than Babel; identical output; required for Tauri fast iteration |
| **UI Framework** | **React 18** | `useTransition` + `useDeferredValue` keep SSE updates non-blocking |
| **Routing** | **React Router v6** | ~15KB; hash-based routing works with `file://` protocol in Tauri |
| **Styling** | **Tailwind CSS v3** | Utility-first; zero runtime; purged CSS ~8–12KB gzipped |
| **State** | **Zustand v4** | ~3KB; no boilerplate; subscriptions are component-granular |
| **Page transitions** | **CSS View Transitions API** | Browser-native (**0KB**); supported in WebView2 (Chromium 111+) and WebKit 618+. No JS library needed. |
| **Card animations** | **CSS `@keyframes` + `animate-*`** | Zero JS cost. GPU-composited `transform`/`opacity` only. |
| **Charts** | **Inline SVG** (hand-rolled) | Zero dependency. Radar = 30 lines SVG math. Donut = `strokeDasharray` on `<circle>`. |
| **Icons** | **Lucide React** | Tree-shaken per import; each icon ~800 bytes |
| **Compression** | **Brotli + Gzip** (`vite-plugin-compression`) | Brotli reduces already-small bundle by a further ~30% |
| **Type aliases** | **TS path aliases** (`@/`, `@components/`, `@lib/`) | Cleaner imports; better IDE navigation |
| **Desktop shell** | **Tauri v2** | ~600KB Rust binary; no Node.js at runtime; native OS APIs |
| **Type safety** | **TypeScript 5 (strict)** | All strict flags + `noUnusedLocals` + `exactOptionalPropertyTypes` |

### Removed / Replaced

| Package | Problem | Action |
|---|---|---|
| `next` (~200KB runtime) | `output: 'export'` disables all Next.js features. Paying 200KB to be a slow SPA. | **Removed** → Vite |
| `three` (~600KB gzipped) | Full WebGL engine. Circuit diagram is 2D SVG. | **Removed** |
| `framer-motion` (~130KB) + `motion` duplicate (~130KB) | Installed twice = 260KB. Only page transitions were needed. | **Removed** → CSS View Transitions API (0KB) |
| `@vitejs/plugin-react` (Babel) | Babel transform is 20× slower than SWC. | **Replaced** → `@vitejs/plugin-react-swc` |
| `@radix-ui/react-accordion` | No accordion in any screen spec. | **Removed** |

### Final `package.json` (target)

```json
{
  "name": "schrodingdx-frontend",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev":     "vite",
    "build":   "tsc --noEmit && vite build",
    "preview": "vite preview",
    "tauri":   "tauri"
  },
  "dependencies": {
    "@tauri-apps/api":           "^2.0.0",
    "@tauri-apps/plugin-shell": "^2.0.0",
    "lucide-react":              "^0.344.0",
    "react":                    "^18.3.1",
    "react-dom":                "^18.3.1",
    "react-router-dom":         "^6.22.0",
    "zustand":                  "^4.5.0",
    "clsx":                     "^2.1.1",
    "tailwind-merge":           "^3.0.0"
  },
  "devDependencies": {
    "@tauri-apps/cli":          "^2.0.0",
    "@types/node":              "^20.0.0",
    "@types/react":             "^18.2.61",
    "@types/react-dom":         "^18.2.19",
    "@vitejs/plugin-react-swc": "^3.6.0",
    "autoprefixer":             "^10.4.0",
    "postcss":                  "^8.4.0",
    "tailwindcss":              "^3.4.0",
    "typescript":               "^5.3.0",
    "vite":                     "^5.1.0",
    "vite-plugin-compression":  "^0.5.1"
  }
}
```

### CSS View Transitions API — Page Transitions (0KB replacement for framer-motion)

```typescript
// src/lib/navigate.ts — wrap React Router's navigate with View Transitions
import { useNavigate } from "react-router-dom";

export function useViewTransitionNavigate() {
  const navigate = useNavigate();
  return (to: string) => {
    if (!document.startViewTransition) {
      navigate(to);  // fallback for older WebKit
      return;
    }
    document.startViewTransition(() => {
      navigate(to);
    });
  };
}
```

```css
/* src/app/globals.css — View Transition animation */
@keyframes slide-in-right {
  from { opacity: 0; transform: translateX(12px); }
  to   { opacity: 1; transform: translateX(0); }
}

::view-transition-new(root) {
  animation: slide-in-right 180ms ease-out;
}
::view-transition-old(root) {
  animation: slide-in-right 180ms ease-out reverse;
}
```

### Bundle Size — Before vs After

| Stack | Gzipped JS | Brotli JS | Dev HMR | Cold Start |
|---|---|---|---|---|
| **Original**: Next.js + Three.js + framer-motion×2 | ~1.1MB | ~900KB | ~800ms | ~4s |
| **Pass 1**: Vite + React Router + framer-motion | ~215KB | ~180KB | ~100ms | ~400ms |
| **Pass 2 (current)**: + SWC + View Transitions + Brotli | ~85KB | **~62KB** | **~50ms** | **~200ms** |

---

## 1. Brand Identity & Design System

### App Identity
- **Product Name**: SchrodingDx
- **Tagline**: *"Early Disease Detection, Quantum-Verified"*
- **Window Title**: `SchrodingDx — Quantum Diagnostic Platform`
- **App Icon**: DNA helix overlaid with a quantum circuit node (cyan glow)

### Color Palette (CSS Variables)

```css
/* ── Premium Clinical Light Theme (DEFAULT) ── */
/* Replaces the old Cyber-Quantum Dark Theme to humanise the UI and build trust */
:root, [data-theme="light"] {
  --bg-main:         #F7F9FC;   /* Soft off-white clinical background */
  --bg-card:         #FFFFFF;   /* Pure white cards */
  --bg-card-hover:   #F1F5F9;
  --accent-primary:  #0F62FE;   /* Trust-first Cobalt Blue (IBM/Health) */
  --accent-secondary:#059669;   /* Emerald Green for success/health */
  --risk-high:       #E02424;   /* High Risk / Malignant (Accessible Red) */
  --risk-low:        #059669;   /* Benign / Healthy */
  --risk-amber:      #D97706;   /* Ambiguous / Classical Fallback */
  --text-primary:    #0F172A;   /* Slate 900 for high readability */
  --text-secondary:  #475569;   /* Slate 600 for secondary info */
  --border-glass:    rgba(15, 23, 42, 0.06);
  --shadow-card:     0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05);
}

/* ── Accessible Dark Theme (Fallback) ── */
[data-theme="dark"] {
  --bg-main:         #0F172A;
  --bg-card:         #1E293B;
  --bg-card-hover:   #334155;
  --accent-primary:  #3B82F6;
  --accent-secondary:#10B981;
  --risk-high:       #F87171;
  --risk-low:        #34D399;
  --risk-amber:      #FBBF24;
  --text-primary:    #F8FAFC;
  --text-secondary:  #94A3B8;
  --border-glass:    rgba(255, 255, 255, 0.08);
  --shadow-card:     0 4px 6px -1px rgba(0, 0, 0, 0.2);
}
```

### Typography (Taste-Skill Compliant)
- **Font**: `Geist` or `Satoshi` — for a premium, clean, humanised consumer feel. (Do not use `Inter` as a default).
- **Monospace**: `JetBrains Mono` — for sequences, QASM, gene symbols.
- **Scale**: `text-xs` (10px) → `text-base` (16px) → `text-4xl` (36px).

### Motion & Animation
- **Transition default**: `transition-[transform,opacity,border-color,box-shadow] duration-200 ease-in-out` — **never** `transition-all`.
- **Card hover**: `translateY(-2px)` with subtle shadow enhancement (`shadow-md`). No neon glows.
- **Progress bars**: `transition-[width] duration-500` — target width only, not shorthand.
- **Skeleton loaders**: CSS `@keyframes pulse` via `animate-pulse`, `bg-slate-200`.
- **Tactile CTAs**: On `:active`, use `-translate-y-[1px]` to simulate a physical push.

### Glassmorphism — Scoped Use Only

> [!WARNING]
> `backdrop-filter: blur()` is GPU-composited. Apply it **only** to the sidebar overlay and modal panels. 

```css
/* ONLY on sidebar + modals */
.overlay-glass {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--border-glass);
  border-radius: 12px;
}

/* All regular data cards — crisp, clean, clinical */
.card-glass {
  background: var(--bg-card);
  border: 1px solid var(--border-glass);
  border-radius: 12px; /* Strict shape consistency lock */
  padding: 24px;
  box-shadow: var(--shadow-card);
  transition: transform 200ms ease, box-shadow 200ms ease;
}

/* Tactile interaction, no AI neon glow */
.card-glass:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.03);
}
```

### 🎨 Taste-Skill Rules for Humanised UI
To ensure the UI is premium and builds patient trust:
1. **Color Consistency Lock**: Cobalt Blue (`#0F62FE`) is the primary accent. Do not mix with neon colors.
2. **Accessible CTAs**: WCAG AA contrast ratio is mandatory. CTAs must not wrap on desktop. 
3. **No Split-Header Default**: Section headers must have ONE focused message (headline on top, body below, max-width 65ch).
4. **Restraint on Eyebrows**: Maximum 1 small-caps eyebrow per 3 sections to prevent an "AI templated" rhythm.
5. **Shape Consistency**: Strictly adhere to a 12px border radius for all cards and modals. Do not mix sharp and rounded components.

---

## 2. Application Shell & Navigation

### Layout: Fixed Sidebar + Main Content Area

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ SIDEBAR (64px wide, collapsed  /  240px expanded)                            │
│  Logo: [Ψ] SchrodingDx                                                       │
│  ─────────────────────                                                        │
│  [🏠] Dashboard          ← active = cyan left border                          │
│  [⚛] Circuit Inspector                                                        │
│  [📊] Benchmarks                                                               │
│  [📋] Audit Log                                                                │
│  ─────────────────────                                                        │
│  [🌙] Theme toggle (dark/light)                                                │
│  [●] Backend status dot (green/red)                                           │
├──────────────────────────────────────────────────────────────────────────────┤
│ TOP BAR: "SchrodingDx"   [Patient ID: PT-9042]   [System ● Live]  [v3.0.0]  │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  PAGE CONTENT AREA (fluid, scrollable)                                       │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Backend Health Indicator (top bar)
- Calls `GET /health` on mount → green dot `● Live` or red dot `● Offline`
- Also calls `GET /api/therapeutic/status` → shows a secondary `🧬 Tx Engine ● Live` indicator
- Polls every **30 seconds** via `setInterval` — **must be cleared in `useEffect` cleanup** to prevent memory leaks in the Tauri desktop shell:
  ```typescript
  useEffect(() => {
    checkHealth();
    const id = setInterval(checkHealth, 30_000);
    return () => clearInterval(id);
  }, []);
  ```

---

## 3. Page 1 — Diagnostic Dashboard (`/`)

This is the **primary screen**. It is the only screen a clinician needs for day-to-day use.

### Layout: Two-Column (left: input/controls, right: results)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  DISEASE ARENA SELECTOR                                                      │
│  [ ● Oncology ]  [ ○ Cardiovascular ]  [ ○ Neurology ]                      │
├────────────────────────────┬────────────────────────────────────────────────┤
│                            │                                                │
│  PATIENT DATA PORTAL       │  DIAGNOSTIC RESULT AREA                       │
│  (PatientDataPortal.tsx)   │  (Shows after pipeline completes)              │
│                            │                                                │
│  ┌──────────────────────┐  │  ┌──────────────────────────────────────────┐ │
│  │ Option A: Quick Form │  │  │  DiseaseRiskCard.tsx                     │ │
│  │ • Patient ID         │  │  │  (Risk badge, Cq gauge, Case type)       │ │
│  │ • Clinical Features  │  │  └──────────────────────────────────────────┘ │
│  └──────────────────────┘  │                                                │
│                            │  ┌──────────────────────────────────────────┐ │
│  ┌──────────────────────┐  │  │  SSEProgressBar.tsx                      │ │
│  │ Option B: File Upload │  │  │  (Nodes 0→7 live progress)               │ │
│  │ Drag-drop zone        │  │  └──────────────────────────────────────────┘ │
│  └──────────────────────┘  │                                                │
│                            │  [Generate Biomarker Explanation] button       │
│  [ ⚛ Run Quantum Analysis] │  → QXaiHeatmap.tsx (lazy loaded)              │
│                            │                                                │
│                            │  ↓ If therapeutic_status = "success"          │
│                            │  CrisprTherapyPanel.tsx (slides in)           │
└────────────────────────────┴────────────────────────────────────────────────┘
```

### States of Page 1

| State | What the User Sees |
|---|---|
| **Idle** | PatientDataPortal with instructions, right panel shows placeholder art |
| **Loading** (0–5s) | SSEProgressBar animates through Nodes 0→7, right panel shows skeleton |
| **Compliance Blocked** | Red alert: "HIPAA/GDPR compliance check failed. PII redacted." |
| **Case A (Classical)** | Amber badge: "⚡ Classical Fast Path — XGBoost Only" — result in ~100ms |
| **Case B/C (Quantum)** | Cobalt badge: "⚛ Quantum Path Active" — result in ~1–3s |
| **Success — Benign** | DiseaseRiskCard with green `BENIGN` badge, Cq gauge filled green |
| **Success — Malignant** | DiseaseRiskCard with red `MALIGNANT` badge, Cq gauge filled red, Tx panel slides in |
| **Ambiguous** | Amber `AMBIGUOUS` badge, "Refer to specialist" callout |
| **Classical Fallback** | Amber banner: "⚠ Cq < 0.85 — Classical Fallback Active" |
| **Tx Engine Offline** | Red inline banner: "🛑 Therapeutic Engine offline — diagnosis still valid" |

---

## 4. Page 2 — Quantum Circuit Inspector (`/circuit`)

> **Researcher/Evaluator Mode only** — never rendered on the main screen. Lazy loaded only when tab is clicked.

### Layout: Full-width SVG Canvas

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  QUANTUM CIRCUIT INSPECTOR                [Qubits: 4 ▼]  [Layers: 3 ▼]    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  q0: ──[Ry(2.14)]──●──────────────────────[Rz(0.84)]───────[M: ⟨Z₀⟩=+0.91]│
│  q1: ──[Ry(0.78)]──X──●───────────────────[Rz(1.12)]───────[M: ⟨Z₁⟩=+0.86]│
│  q2: ──[Ry(1.42)]──────X──●──────────────[Rz(0.45)]───────[M: ⟨Z₂⟩=+0.64]│
│  q3: ──[Ry(2.89)]──────────X──●──────────[Rz(1.92)]───────[M: ⟨Z₃⟩=+0.94]│
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  GATE HOVER CARD (appears on hover):                                         │
│  ┌─────────────────────────────────────┐                                    │
│  │  Gate: Ry Rotation                  │                                    │
│  │  Angle: 2.14 rad                    │                                    │
│  │  Maps to: Radius Worst (Cell Size)  │                                    │
│  │  Gradient: ∂L/∂θ = -0.342          │                                    │
│  └─────────────────────────────────────┘                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  QASM OUTPUT (collapsible code panel, monospace)                            │
│  State Purity: γ = 0.872   Cq Score: 0.91                                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### API Call on Tab Mount
```
POST /api/quantum/circuit/inspect
Body: { "num_qubits": 4, "layers": 3 }
Returns: { qasm, gate_angles, z_expectations, state_purity }
```

---

## 5. Page 3 — Benchmark Battleground (`/benchmarks`)

### Layout: Radar Chart + Metrics Table

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  BENCHMARK BATTLEGROUND — QML vs Classical                                  │
├───────────────────────────────────────┬─────────────────────────────────────┤
│  RADAR CHART                          │  METRICS TABLE                      │
│                                       │                                     │
│        Sensitivity                    │  Model          AUC   Acc   F1      │
│             │                         │  ──────────────────────────────     │
│  Sample     │        Specificity      │  ⚛ Hybrid VQC  0.97  97.8  0.976   │
│  Efficiency─┼──────────────────       │  📊 XGBoost     0.94  95.1  0.951   │
│             │                         │  🌲 Rand Forest  0.93  94.8  0.948   │
│  Precision──┤        ROC-AUC          │  🔷 Classical SVM 0.91 92.3 0.922   │
│                                       │                                     │
│  ── Hybrid VQC (Cyan)                │                                     │
│  ── XGBoost (Orange)                 │  Dataset: WDBC (569 samples)        │
│  ── Rand Forest (Purple)             │  CV: 5-fold stratified              │
└───────────────────────────────────────┴─────────────────────────────────────┘
```

### Data Source
Populated from `benchmark_report` field in the completed pipeline state (returned by `GET /api/quantum/status/{task_id}` → `benchmark_report`).

---

## 6. Page 4 — Audit Log & History (`/history`)

### Layout: Searchable Table

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  AUDIT LOG & PATIENT HISTORY                    [Search: PT-___]  [Export]  │
├────────────┬──────────┬─────────────┬──────┬─────────┬────────────┬────────┤
│ Task ID    │ Patient  │ Timestamp   │ Risk │ Cq      │ Therapeutic│ Export │
├────────────┼──────────┼─────────────┼──────┼─────────┼────────────┼────────┤
│ qdx-a3f... │ PT-9042  │ 07 Sep 2026 │  🔴  │ 0.91    │ ✅ 5 guides│ PDF    │
│ qdx-b2e... │ PT-1033  │ 07 Sep 2026 │  🟢  │ 0.95    │ —          │ PDF    │
│ qdx-c1d... │ PT-7721  │ 06 Sep 2026 │  🟡  │ 0.71    │ —          │ PDF    │
└────────────┴──────────┴─────────────┴──────┴─────────┴────────────┴────────┘
```

- PDF export triggers a print-formatted view of the full diagnostic result
- Data sourced from in-memory `QML_CHECKPOINT_DB` (or PostgreSQL `workflow_runs` table in production)

---

## 7. Therapeutic (CRISPR) Panel — Overlay on Dashboard

This panel **slides in from the bottom** of the right column on the Dashboard when `therapeutic_status === "success"` or `"pam_relaxed"`.

### Status Banners (always shown at top of panel)

| `pipeline_status` | `pam_variant_used` | Banner |
|---|---|---|
| `"success"` | `"NGG"` | 🟢 `✅ gRNA candidates designed using standard NGG PAM` |
| `"pam_relaxed"` | `"NAG"` or `"NG"` | 🟡 `⚠ No NGG sites — fallback to NAG PAM. Specialist review required.` |
| `"no_candidates"` | any | 🟠 `⚠ No candidates met 60% efficiency threshold. Showing best available.` |
| — | — | 🔴 `🛑 Therapeutic Engine offline — diagnosis still valid.` |

If `efficiency_warning` field is present in response → show additional amber alert under the main banner.

### gRNA Candidate Table

Each row represents one entry from `therapeutic_guides[]` (up to 5 rows):

| Column | Source Field | Display |
|---|---|---|
| **Rank** | array index | `#1` → `#5` with trophy icon on #1 |
| **Sequence** | `sequence` | `ACGTACGTACGTACGTACGT` in JetBrains Mono + copy button |
| **PAM** | `pam` | `NGG` / `NAG` / `NG` badge |
| **Strand** | `strand` | `+` green badge or `−` purple badge |
| **GC%** | `gc_content` | Percentage pill (40–70% acceptable range, amber if outside) |
| **On-Target Eff.** | `efficiency_score` | Progress bar 0→100%, green if ≥60% |
| **Off-Target Risk** | `off_target_score` | `LOW` (green) / `MEDIUM` (amber) / `HIGH` (red) — threshold: <0.15 low, 0.15–0.35 medium, >0.35 high |
| **Repair Outcomes** | `repair_outcome` | Mini donut chart: NHEJ (blue) / HDR (green) / MMEJ (orange) |
| **Frameshift Prob.** | `repair_outcome.frameshift_prob` | Percentage badge — clinical KO indicator |
| **Composite Score** | `composite_score` | Starred rating bar (0→1), primary sort key |

### Repair Outcome Donut Chart (per-row inline)

Small `60px × 60px` SVG donut with tooltip on hover showing exact probabilities. Colors:
- NHEJ: `#3B82F6` (blue)
- HDR: `#10B981` (green)
- MMEJ: `#F59E0B` (amber)

### Interactive Controls

```
[ 🔬 Request XAI Explanation ]   [ Export CSV ]   [ Export PDF ]
```

- **Request XAI Explanation** → `POST /api/quantum/explain { task_id }` → populates `QXaiHeatmap.tsx`
- **Export CSV** → downloads `therapeutic_guides[]` as `.csv`
- **Export PDF** → print-format page with gRNA table + repair charts + risk card

---

## 8. Complete Component Catalogue

### `src/components/quantum/`

#### `PatientDataPortal.tsx`
**Purpose**: Data ingestion — the entry point for every diagnosis. Performs Zero-Trust mathematical preprocessing locally in the browser to strip PII and calculate `angular_features` before sending anonymous data to the cloud.

**Subcomponents**:
- Disease Arena Tabs: `Oncology | Cardiovascular | Neurology` — segmented control
- **Quick Form** (Option A):
  - Fields: Age, and up to 10 clinical feature inputs (rendered dynamically from disease type)
  - "Load Sample Patient" button — fills WDBC benchmark patient data
  - Country Code selector (ISO — drives local compliance checks)
- **File Upload Zone** (Option B):
  - Accepts: `.csv`, `.xlsx`, `.json`
  - Drag-and-drop with dashed border, Cobalt Blue hover state
  - After upload: Parse file locally, execute `preprocessPatientData()` in the browser to map to Z-score angles.
  - Supported datasets: WDBC, TCGA-BRCA, Cleveland Heart, custom
  - Generates a local random UUID for `patient_id`.
- **Run Button**: `[ ⚛ Run Quantum Analysis ]` — large, full-width, solid high-contrast primary CTA (Cobalt Blue).
  - Disabled state during analysis (shows spinner)
  - Triggers `POST /api/quantum/predict` with anonymous `angular_features` payload.

#### `SSEProgressBar.tsx`
**Purpose**: Real-time 6-node pipeline progress via Server-Sent Events.

**Visual**: Horizontal step indicator with 6 labeled nodes:
```
[0: Route] → [1: Encode] → [2: Execute] → [3: XAI] → [4: Benchmark] → [5: Tx Handoff]
```
- Each node: circle icon → fills with accent color as node completes
- Active node: pulsing ring animation (`animate-pulse` CSS class only — no JS timer)
- Completed node: checkmark ✓ icon
- Failed node: ✕ icon (red)
- Below bar: current status text e.g. `"Node 2: Executing on pennylane-lightning (~45ms)..."`
- Node fill uses `transform: scaleX()` (not `width`) to avoid reflow

**API**: Connects to `GET /api/quantum/stream/{task_id}` via `EventSource`.

> [!IMPORTANT]
> **Memory leak prevention**: The `EventSource` connection MUST be closed in a `useEffect` cleanup function. The component must also gracefully handle the `completed` / `error` terminal events by calling `es.close()`.
>
> ```typescript
> useEffect(() => {
>   const es = new EventSource(`/api/quantum/stream/${taskId}`);
>   es.onmessage = (e) => {
>     const data = JSON.parse(e.data);
>     updateNode(data.status);
>     if (data.status === 'completed' || data.status === 'error') es.close();
>   };
>   return () => es.close(); // cleanup on unmount
> }, [taskId]);
> ```

SSE event shape:
```json
{
  "task_id": "qdx-a3f7...",
  "status": "benchmarking",
  "cq_score": 0.91,
  "p_malign": 0.87,
  "errors": []
}
```

Node name → status string mapping:
```typescript
const NODE_STATUS_MAP: Record<string, number> = {
  "routing":             0,
  "encoding":            1,
  "executing":           2,
  "xai_scoring":         3,
  "benchmarking":        4,
  "therapeutic_handoff": 5,
  "completed":           6,
};
```

#### `DiseaseRiskCard.tsx`
**Purpose**: Primary diagnostic result display.

**Layout**:
```
┌────────────────────────────────────────────────────────┐
│  DIAGNOSIS RESULT                          [PT-9042]   │
│                                                        │
│   ██████████████  MALIGNANT  ██████████████            │ ← Red glow border
│                                                        │
│   P(Malignant): 87.4%    ████████████░░░              │
│                                                        │
│   Quantum Confidence (Cq)                              │
│   ┌──────────────────────────────────────────────┐    │
│   │  ████████████████████████████░░░░  0.91 / 1  │    │ ← Animated fill bar
│   └──────────────────────────────────────────────┘    │
│                                                        │
│   [✅ VERIFIED QUANTUM CONSENSUS]                       │ ← Green badge
│   [⚛ Case B: High-Epistasis → Quantum VQC]             │ ← Case type badge
│                                                        │
│   Primary Oncogene: BRCA1  [→ CRISPR panel ↓]         │
│   Processing Time: 1,240ms                             │
└────────────────────────────────────────────────────────┘
```

**States**:
- `MALIGNANT` → Accessible red border, crimson `#E02424` badge
- `BENIGN` → Green border, `#059669` badge
- `AMBIGUOUS` → Amber border, `#D97706` badge, "Refer to specialist"
- `CLASSICAL FALLBACK ACTIVE` → Amber striped banner on top of card

**Data fields displayed**:
- `final_disease_probability` → percentage bar
- `cq_score` → animated linear gauge (0→1)
- `case_type` → pill: "Case A: Classical" / "Case B: Quantum VQC" / "Case C: Dual-Track"
- `decision_status` → "VERIFIED QUANTUM CONSENSUS" or "CLASSICAL FALLBACK ACTIVE"
- `primary_oncogene` → if present, links to CRISPR panel below
- `total_wall_ms` → pipeline time
- `compliance_status` → if "redacted_gdpr" or "redacted_hipaa", show info banner

#### `QXaiHeatmap.tsx`
**Purpose**: Biomarker attribution visualization — **lazy loaded**.

**Trigger**: User clicks `[ Generate Biomarker Explanation ]` button.
**API call**: `POST /api/quantum/explain { task_id }` (~2s latency)

**Loading state**: Skeleton bars with text:
> *"Computing 48 Parameter-Shift circuits... (~2s)"*

**Rendered view**:
```
BIOMARKER ATTRIBUTION (Q-XAI Parameter-Shift Gradients)
────────────────────────────────────────────────────────
Radius Worst        ████████████████████████████   0.421
Concavity Mean      █████████████████████████      0.387
Texture Worst       ████████████████████           0.318
Perimeter SE        ████████████████               0.271
Smoothness Mean     ████████████                   0.198
...
```

- Horizontal animated bars, sorted descending
- Tooltip on hover: biological normal range e.g. *"Normal: 6.9–14.2 μm"*
- Color: Cobalt Blue for quantum gradients, orange for classical SHAP

**Data source**: `xai_report.quantum_gradients` and `xai_report.classical_shap` from `/api/quantum/explain` response.

#### `BenchmarkRadarChart.tsx`
**Purpose**: QML vs Classical performance comparison.

> [!WARNING]
> Do **not** use `recharts` for this component. Recharts is ~340KB gzipped and would double the bundle size. Use one of these lightweight alternatives instead:
> - **Option A (recommended)**: Hand-rolled SVG radar chart — ~30 lines of pure SVG math, zero deps, renders inline
> - **Option B**: `react-chartjs-2` with tree-shaking (import only `Radar` + `RadarController`) — ~85KB total

5-axis SVG radar chart (pure SVG, no external chart library):
- Axes: Sensitivity, Specificity, Precision, ROC-AUC, Sample Efficiency
- Datasets (SVG `<polygon>` paths):
  - Hybrid VQC: fill `rgba(15,98,254,0.15)` stroke `#0F62FE` (Cobalt Blue)
  - XGBoost: fill `rgba(249,115,22,0.15)` stroke `#F97316` (Orange)
  - Random Forest: fill `rgba(168,85,247,0.15)` stroke `#A855F7` (Purple)
- Legend at bottom
- Toggle checkboxes to show/hide each model (controlled via `useState` boolean array)

#### `CrisprTherapyPanel.tsx`
**Purpose**: CRISPR gRNA therapeutic design results — full panel.

See [Section 7](#7-therapeutic-crispr-panel--overlay-on-dashboard) for complete spec.

**Data source**: `therapeutic_guides[]` from `GET /api/quantum/status/{task_id}`

#### `CircuitViewer.tsx`
**Purpose**: Live SVG quantum circuit diagram — Researcher Mode only (`/circuit` page).

- SVG rendered from `POST /api/quantum/circuit/inspect` response
- Qubit wire lines: horizontal, solid clean paths (no neon glow)
- Gate boxes: `Ry`, `Rz` — colored rectangles, angle label inside
- CNOT: vertical line, filled circle (control), ⊕ (target)
- Measurement boxes: right-side registers showing `⟨Zᵢ⟩` values
- Hover → gate tooltip card (gate type, angle, mapped feature, gradient)

---

## 9. Live API Contract (All Endpoints)

All endpoints are live at `http://localhost:8000` (Dx LangGraph engine).

### Dx Pipeline

```typescript
const DX_BASE = "http://localhost:8000";

// Health check
GET  /health
→ { status: "ok", service: "langgraph-engine", version: "3.0.0", uptime_seconds: number }

// Start quantum pipeline (async, returns task_id immediately)
POST /api/quantum/predict
Body: {
  patient_id: string,
  angular_features: number[],
  cleaned_features: Record<string, number>,
  task_id?: string            // optional — for idempotent re-runs
}
→ {
  task_id: string,
  status: "accepted",
  stream_url: "/api/quantum/stream/{task_id}",
  poll_url:   "/api/quantum/status/{task_id}"
}

// SSE real-time stream (connect with EventSource)
GET  /api/quantum/stream/{task_id}
→ SSE stream of: { task_id, status, cq_score, p_malign, errors[] }
   status values: routing | encoding | executing | xai_scoring | 
                  benchmarking | therapeutic_handoff | completed | error

// Poll pipeline state (fallback for non-SSE clients)
GET  /api/quantum/status/{task_id}
→ {
  task_id: string,
  current_status: string,
  case_type: "A_classical" | "B_quantum" | "C_dual",
  n_qubits: number,
  cq_score: number,               // 0.0–1.0
  final_disease_probability: number,
  primary_oncogene: string | null,
  compliance_status: "approved" | "redacted_gdpr" | "redacted_hipaa",
  therapeutic_status: "success" | "pam_relaxed" | "not_triggered" | "service_unavailable",
  therapeutic_guides: TherapeuticGuide[],
  benchmark_report: object,
  errors: string[],
  total_wall_ms: number
}

// Lazy Q-XAI explanation (triggers ~2s parameter-shift computation)
POST /api/quantum/explain
Body: { task_id: string }
→ {
  task_id: string,
  biomarker_attribution: Record<string, number>,
  xai_gradients: Record<string, number>,
  xai_report: {
    status: "computed" | "not_requested",
    classical_shap: Record<string, number>,
    quantum_gradients: Record<string, number>,
    primary_driver: string | null
  }
}

// Quantum circuit inspection (Researcher Mode)
POST /api/quantum/circuit/inspect
Body: { num_qubits: number, layers: number }
→ { qasm: string, gate_angles: number[], z_expectations: number[], state_purity: number }

// Benchmark data
POST /api/quantum/benchmark/run
→ { benchmark_report: { vqc: {...}, xgboost: {...}, rf: {...} } }

// Bioinformatics file parser
POST /api/quantum/parse-bioinformatics-file
Body: multipart/form-data (file field)
→ { records: number, format_detected: string, features: object[] }

// Therapeutic engine status
GET  /api/therapeutic/status
→ {
  therapeutic_engine: { status: "ok" | "unavailable" },
  langgraph_engine: { status: "ok", uptime_seconds: number }
}
```

### Tx Pipeline (SchrodingTx crispr-engine — `localhost:8002`)

```typescript
const TX_BASE = "http://localhost:8002";

// Full CRISPR gRNA design pipeline
POST /api/therapeutic/design
Body: {
  task_id: string,
  oncogene: string,           // e.g. "BRCA1", "TP53", "KRAS"
  disease_probability: number,
  delivery_mode: "LNP" | "AAV" | "RNP" | "electroporation",
  nuclease_mode: "single" | "combo"
}
→ TherapeuticDesignResponse

// Pipeline progress
GET  /api/therapeutic/status/{task_id}
→ { task_id, found, data: { current_node, pipeline_status } }

// Raw candidate list (before ranking)
GET  /api/therapeutic/candidates/{task_id}
→ { task_id, found, data: TherapeuticGuide[] }

// Liveness probe
GET  /api/therapeutic/health
→ { status: "ok", service: "crispr-engine", version: "1.0.0" }
```

### TypeScript Types

```typescript
interface TherapeuticGuide {
  sequence: string;             // 20nt protospacer
  pam: string;                  // "NGG" | "NAG" | "NG" | "SpRY"
  strand: "+" | "-";
  position: number;
  gc_content: number;           // 0.0–1.0
  efficiency_score: number;     // on-target cleavage probability
  off_target_score: number;     // max off-target probability
  off_target_risk: "LOW" | "MEDIUM" | "HIGH";
  repair_outcome: {
    nhej_prob: number;
    hdr_prob: number;
    mmej_prob: number;
    frameshift_prob: number;
    preferred_pathway: "HDR" | "NHEJ" | "MMEJ";
  };
  composite_score: number;      // 0.4×on_target + 0.35×(1−off_target) + 0.25×repair
}

interface DiagnosticResult {
  task_id: string;
  current_status: string;
  case_type: "A_classical" | "B_quantum" | "C_dual";
  cq_score: number;
  final_disease_probability: number;
  compliance_status: "approved" | "redacted_gdpr" | "redacted_hipaa";
  primary_oncogene: string | null;
  therapeutic_status: "success" | "pam_relaxed" | "not_triggered" | "service_unavailable";
  therapeutic_guides: TherapeuticGuide[];
  benchmark_report: Record<string, object>;
  errors: string[];
  total_wall_ms: number;
}
```

---

## 10. Global State Shape (Zustand)

```typescript
// src/lib/store.ts
import { create } from "zustand";

interface DiagnosticStore {
  // Patient & request
  patientId:         string;
  countryCode:       "US" | "EU" | "UK";
  activeDisease:     "oncology" | "cardiovascular" | "neurology";

  // Pipeline lifecycle
  taskId:            string | null;
  isAnalyzing:       boolean;
  currentNodeIndex:  number;   // 0–8, drives SSEProgressBar

  // Result
  result:            DiagnosticResult | null;
  xaiReport:        XaiReport | null;
  xaiLoading:       boolean;

  // Actions
  setPatientId:      (id: string) => void;
  setCountryCode:    (code: "US" | "EU" | "UK") => void;
  setActiveDisease:  (d: "oncology" | "cardiovascular" | "neurology") => void;
  runAnalysis:       (features: Record<string, number>) => Promise<void>;
  requestXai:        () => Promise<void>;
  reset:             () => void;
}
```

---

## 11. File Structure

```
src/
├── app/
│   ├── layout.tsx               ← Root layout: sidebar, topbar, theme provider
│   ├── page.tsx                 ← Dashboard (Page 1)
│   ├── circuit/
│   │   └── page.tsx             ← Circuit Inspector (Page 2)
│   ├── benchmarks/
│   │   └── page.tsx             ← Benchmark Battleground (Page 3)
│   ├── history/
│   │   └── page.tsx             ← Audit Log (Page 4)
│   └── globals.css              ← CSS variables, Tailwind base, glassmorphism
│
├── components/
│   ├── quantum/
│   │   ├── PatientDataPortal.tsx
│   │   ├── SSEProgressBar.tsx
│   │   ├── DiseaseRiskCard.tsx
│   │   ├── QXaiHeatmap.tsx
│   │   ├── BenchmarkRadarChart.tsx
│   │   ├── CrisprTherapyPanel.tsx
│   │   │   ├── TherapeuticStatusBanner.tsx
│   │   │   ├── GrnaTable.tsx
│   │   │   └── RepairOutcomeDonut.tsx
│   │   └── CircuitViewer.tsx
│   │
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── ThemeToggle.tsx
│   │
│   └── ui/
│       ├── Badge.tsx            ← Risk/status/case badges
│       ├── ProgressBar.tsx      ← Linear fill with label
│       ├── GaugeBar.tsx         ← Cq animated gauge
│       ├── SkeletonCard.tsx     ← Loading placeholder
│       ├── CopyButton.tsx       ← Copy to clipboard
│       └── StatusDot.tsx        ← Green/red/amber dot
│
└── lib/
    ├── api.ts                   ← All fetch functions (typed)
    ├── store.ts                 ← Zustand store
    ├── sse.ts                   ← EventSource wrapper + node parser
    ├── quantumPreprocess.ts     ← Zero-Trust local math preprocessing (PII strip, Z-score)
    └── utils.ts                 ← cn(), formatMs(), truncate()
```

---

## 12. Build Commands

```bash
# Dev server (Vite)
npm run dev          # http://localhost:5173

# Native Tauri desktop dev (Vite + Tauri hot-reload)
npm run tauri dev

# Production build (TypeScript check + Vite bundle)
npm run build        # outputs to dist/

# Native desktop build (.exe / .app / .AppImage)
npm run tauri build
```

**Vite config** (`vite.config.ts`):
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,     // fail fast if port taken
    host: true,           // required for Tauri dev
  },
  envPrefix: ['VITE_', 'TAURI_'],
  build: {
    target: 'chrome105',  // Tauri webview baseline
    minify: 'esbuild',
    sourcemap: false,
    rollupOptions: {
      output: {
        // Code-split at route boundaries
        manualChunks: {
          react:    ['react', 'react-dom'],
          router:   ['react-router-dom'],
          zustand:  ['zustand'],
          motion:   ['framer-motion'],
        },
      },
    },
  },
});
```

**Tauri window config** (`src-tauri/tauri.conf.json`):
- `productName`: `"SchrodingDx"`
- `width`: `1440`, `height`: `900`, `resizable`: true
- `frontendDist`: `"../dist"` (Vite output directory — **not** `../out`)
- `devUrl`: `"http://localhost:5173"` (Vite dev server port)

**CORS**: Backend allows `tauri://localhost` and `http://localhost:5173` — update the `ALLOWED_ORIGINS` list in `backend/main.py` to replace port `3000` with `5173`.

---

## 13. Sprint Checklist

### Foundation
- [ ] `globals.css` — CSS variables, Tailwind base, glassmorphism `.card-glass`
- [ ] `layout.tsx` — Sidebar, TopBar, theme toggle
- [ ] `lib/api.ts` — All fetch functions with TypeScript types
- [ ] `lib/sse.ts` — `EventSource` wrapper with node-index parser
- [ ] `lib/store.ts` — Zustand store

### Page 1 — Dashboard
- [ ] `PatientDataPortal.tsx` — disease tabs, quick form, file upload, run button
- [ ] `quantumPreprocess.ts` — zero-trust math processing, stripping PII
- [ ] `SSEProgressBar.tsx` — 6-node step indicator, live status text
- [ ] `DiseaseRiskCard.tsx` — risk badge, Cq gauge, case badge, oncogene display
- [ ] `QXaiHeatmap.tsx` — lazy load on button click, skeleton, attribution bars
- [ ] Wire `POST /api/quantum/predict` → SSE → status poll → render result

### Therapeutic Panel
- [ ] `TherapeuticStatusBanner.tsx` — PAM variant / efficiency / offline alerts
- [ ] `GrnaTable.tsx` — 5-row ranked table with all columns
- [ ] `RepairOutcomeDonut.tsx` — inline SVG donut per row
- [ ] Export CSV button
- [ ] Export PDF button

### Page 2 — Circuit Inspector
- [ ] `CircuitViewer.tsx` — SVG qubit wires, gate boxes, CNOT, measurement
- [ ] Gate hover tooltip card
- [ ] Wire `POST /api/quantum/circuit/inspect`

### Page 3 — Benchmarks
- [ ] `BenchmarkRadarChart.tsx` — 5-axis **inline SVG** radar (no chart library dependency)
- [ ] Metrics table with model toggle checkboxes

### Page 4 — History
- [ ] Session list table (task_id, patient, timestamp, risk, Cq, Tx status)
- [ ] PDF export per row

### Final
- [ ] Backend health polling (every 30s)
- [ ] Therapeutic engine status indicator
- [ ] Compliance status banner (GDPR/HIPAA redaction notice)
- [ ] Responsive layout (min 1280px desktop, graceful tablet fallback)
- [ ] Verify Tauri v2 desktop build
