# TerraScape — Living Terrariums & Smart Vivarium Studio

An interactive botanical terrarium studio and e-commerce prototype built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Three.js WebGL**, **Better Auth**, and **Postgres (Prisma / Neon)**.

🔗 **Developer:** [Vicky Adebona](https://github.com/vickyadebona)  
🔧 **Hardware & Botany Partner:** Andrew Hung

---

## Key Features

- **Guided Studio Wizard:** 4-step progressive configurator (**Vessel & Smart Lid** → **Stratified Foundation** → **Live Flora** → **Hardscape Details**).
- **Dual Visualizer Stage:** Procedural 2D cross-section architectural cutaway ([`Terrarium2DLayeredView.tsx`](./src/Terrarium2DLayeredView.tsx)) paired with an interactive 3D WebGL showcase with orbit controls and mist particles ([`Terrarium3DShowcase.tsx`](./src/Terrarium3DShowcase.tsx)).
- **Curated Signature Editions:** Ready-to-ship 1-of-1 vivariums with high-resolution photography, technical specs, and one-click cart additions.
- **Integrated Smart Lid:** warm 3000K light with an on/off button, a fan that keeps the glass clear, and a mister, standard with every order today (the lineup is being revised).
- **Demo Checkout:** Simulated checkout for the prototype — no real card numbers are collected and no payment is charged. Tracking and receipt details are demo data.
- **5-Stage Living Assembly Tracker:** Tracks living vivariums through the workshop process (`BLUEPRINT_RECEIVED` → `CIRCUIT_SOLDERING` → `PLANTING` → `QUARANTINE` → `SHIPPED`).
- **Zero-Asset Web Audio:** Procedurally synthesized organic sound effects (pop sweeps, sand crunches, mist hiss) with zero audio file downloads.

---

## Architecture & Onboarding

For details on the modular architecture, data flows, and technical subsystems, see **[ARCHITECTURE.md](./ARCHITECTURE.md)**.

```text
src/
├── app/                        # Next.js App Router: one folder per URL, plus layout, providers and not-found
├── site/                       # Page components, header/footer shell, Studio state, navigation hook
├── Terrarium2DLayeredView.tsx  # Procedural 2D cross-section SVG stage
├── Terrarium3DShowcase.tsx     # Three.js WebGL 3D showcase
├── context/                    # AuthContext & CartContext with local persistence
├── components/                 # CartDrawer, AuthModal, StripeCheckoutModal, OrderTrackerModal
├── catalog/                    # Single product catalog (integer cents), editions, delivery & Studio blueprint builder
└── utils/                      # URL aliases, checkout engine & Web Audio synthesizer
```

---

## Getting Started

Requires **Node 22** (pinned in `.nvmrc`; run `nvm use`).

```bash
# Clone the repository
git clone https://github.com/vickyadebona/terrascape-terrarium-studio.git
cd terrascape-terrarium-studio

# Install dependencies & start the Next.js dev server (http://localhost:3000)
npm install
npm run dev
```

Copy `.env.example` to `.env` and fill in the database and auth values before using accounts or `npm run build` against a live Postgres instance.

### Checks

These run in GitHub Actions (`.github/workflows/ci.yml`) on every push to `dev`, `staging` and `main`, and on pull requests.

| Command | What it does |
| --- | --- |
| `npm run lint` | oxlint (rules in `.oxlintrc.json`) |
| `npm run typecheck` | TypeScript in `strict` mode, app and tests |
| `npm test` | Vitest unit and component tests |
| `npm start` | Serve the production build locally |
| `npm run build` | Next.js production build (also typechecks) |
| `npm run test:e2e` | Playwright smoke tests against the dev server |
