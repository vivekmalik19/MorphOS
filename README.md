# MorphOS — AI-Powered Adaptive Workspace

> **Stop adapting yourself to software. Let software adapt to your intent.**

MorphOS is an AI-powered adaptive workspace that dynamically restructures its dashboard based on what users want to accomplish.

Instead of navigating through static dashboards and manually searching for relevant information, users simply describe their objective in natural language. MorphOS uses Google Gemini AI to understand the intent, prioritize relevant information, and transform the workspace into a task-specific interface.

## Live Demo

- **Live Application:** https://morph-os-rose.vercel.app
- **GitHub Repository:** https://github.com/vivekmalik19/MorphOS

---

## The Problem

Traditional dashboards present users with fixed layouts containing numerous widgets, charts, tables, and metrics.

Users must manually navigate through different sections to find information relevant to their current objective.

This creates:
- Unnecessary navigation.
- Information overload.
- Poor task prioritization.
- Static interfaces that do not adapt to changing user needs.

## Our Solution

MorphOS introduces an intent-driven workspace.

Users enter a natural-language objective, and Gemini AI analyzes it to determine:

- What the user wants to accomplish.
- Which information is most relevant.
- Which widgets should receive priority.
- Which widgets should be hidden.
- How the dashboard should be reorganized.

The application then dynamically transforms the existing interface without a page reload.

**MorphOS does not generate arbitrary frontend code.** AI returns a structured layout specification, which is validated against a predefined widget registry before React applies the changes.

---

## Key Features

### 1. Natural Language Intent Processing
Describe objectives in everyday language instead of manually navigating through dashboard sections.

### 2. AI-Powered Adaptive Layout
Gemini analyzes user intent and generates a structured workspace configuration.

### 3. Dynamic Widget Management
- Show or hide widgets.
- Change widget priorities.
- Reorder dashboard components.
- Resize supported widgets.
- Adapt the dashboard title and description.

### 4. Three Adaptive Workspace Modes

| Mode | Purpose |
|---|---|
| Investigation Mode | Investigate failed transactions, identify possible causes and review resolutions |
| Business Analytics | Analyze revenue, growth metrics and customer trends |
| System Monitoring | Monitor critical alerts, infrastructure health and service performance |

### 5. AI Model Failover
MorphOS supports a primary Gemini model and a secondary model. If an upstream request fails, the application can attempt the secondary model within its timeout budget.

### 6. Local Keyword Fallback
If Gemini is unavailable or returns an invalid response, a local keyword-based classifier keeps the adaptive workspace functional.

### 7. Workspace History
Previously generated workspace configurations can be reviewed and restored.

### 8. Persistent Workspace Preferences
Workspace layouts, history and supported settings are stored locally using versioned browser localStorage.

### 9. Customizable Dashboard
Includes widget controls, light/dark themes, responsive layouts and workspace settings.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React, TypeScript |
| Styling | Tailwind CSS, shadcn/ui, Lucide |
| Animations | Framer Motion |
| Charts | Recharts |
| AI Integration | Google Gemini API, @google/genai |
| API | Next.js App Router API Route Handlers |
| State Management | React Context API and Reducer |
| Persistence | Versioned browser localStorage |
| Deployment | Vercel |
| Testing | Custom Node.js test runner and mocked Gemini client |

---

## System Architecture

```mermaid
flowchart TD
    A[User enters natural-language intent] --> B[Intent Bar]
    B --> C[Next.js API Route]
    C --> D[Gemini Intent Engine]
    D --> E{Valid AI response?}
    E -->|Yes| F[Structured JSON]
    E -->|No| G[Secondary Gemini Model]
    G --> H{Valid response?}
    H -->|Yes| F
    H -->|No| I[Local Keyword Fallback]
    F --> J[Response Validation]
    J --> K[Widget Registry]
    I --> K
    K --> L[Adaptive Layout Provider]
    L --> M[Dynamic Dashboard]
    M --> N[Persist Workspace State]
    N --> O[Browser localStorage]
```

## How MorphOS Works

### Step 1 — User Intent
The user enters a request such as:

"Investigate today's failed payments and identify possible root causes."

### Step 2 — AI Analysis
The Next.js API endpoint sends the request to Gemini using structured JSON generation.

### Step 3 — Response Validation
The generated response is parsed and validated.

The application checks:
- Required response fields.
- Supported workspace modes.
- Valid widget identifiers.
- Widget visibility and priority.
- Supported widget sizes.

### Step 4 — Adaptive Layout Transformation
The Adaptive Layout Provider updates the workspace state through the existing reducer architecture.

React then rearranges the dashboard components without a full page reload.

### Step 5 — Persistence
The updated workspace and history are saved in browser localStorage and restored when the application is reopened.

---

## Project Structure

```text
morphos/
├── app/
│   ├── api/
│   │   └── intent/
│   │       └── analyze/
│   │           └── route.ts
│   ├── analytics/
│   ├── customers/
│   ├── settings/
│   ├── system-monitoring/
│   ├── transactions/
│   ├── workspace-history/
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── dashboard/
│   ├── providers/
│   ├── views/
│   └── ui/
│
├── lib/
│   ├── adaptive/
│   ├── ai/
│   ├── persistence/
│   └── utils.ts
│
├── tests/
│   ├── gemini-intent.test.ts
│   ├── workspace-storage.test.ts
│   └── run-gemini-tests.cjs
│
├── types/
│   └── adaptive.ts
│
├── .env.example
├── components.json
├── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 20 or later.
- npm.
- Google AI Studio API key.

### 1. Clone the Repository

```bash
git clone https://github.com/vivekmalik19/MorphOS.git
cd MorphOS
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the project root.

```env
GEMINI_API_KEY=your_google_gemini_api_key

GEMINI_MODEL=gemini-3.5-flash-lite

GEMINI_FALLBACK_MODEL=gemini-3.6-flash
```

Never expose the API key through client-side environment variables or commit `.env.local` to GitHub.

### 4. Start Development Server

```bash
npm run dev
```

Open:

http://localhost:3000

### 5. Run Tests

```bash
npm test
```

### 6. Run Lint

```bash
npm run lint
```

### 7. Production Build

```bash
npm run build
```

---

## API Reference

### Analyze Intent

**Endpoint:**

```http
POST /api/intent/analyze
```

**Request:**

```json
{
  "intent": "Investigate today's failed transactions"
}
```

The API analyzes the supplied intent and returns a validated adaptive workspace configuration, along with source/model information where available.

The endpoint also handles invalid requests, AI failures and local fallback behavior.

---

## Persistence Architecture

MorphOS uses versioned localStorage keys:

| Storage Key | Purpose |
|---|---|
| `morphos:workspace:v1` | Active workspace, widget configuration and history |
| `morphos:preferences:v1` | User workspace preferences |

Features:
- Workspace restoration after refresh.
- Persistent workspace history.
- Restoration of previously generated layouts.
- Preference persistence.
- Corrupted storage validation and safe defaults.
- History capped at 50 entries.

**Current limitation:** Persistence is browser/device-local. Workspace data does not synchronize between devices or browsers.

---

## Testing

The project includes automated tests for the AI response pipeline and persistence utility.

Current reported verification:

| Check | Result |
|---|---|
| Gemini response parsing and validation | 8 tests passed |
| Workspace persistence | 6 tests passed |
| Total automated tests | 14 passed |
| ESLint | Passed |
| TypeScript / Production Build | Passed |
| Production deployment | Live on Vercel |
| Production adaptive scenarios | Verified |

The test suite uses a mocked Gemini client for automated API pipeline tests. Live Gemini availability remains dependent on the upstream service.

---

## Future Improvements

Potential future development:

- Cross-device workspace synchronization.
- User authentication and personalized dashboards.
- Database-backed workspace history.
- Integration with real transaction and infrastructure data sources.
- Custom user-defined widgets.
- More adaptive workspace modes.
- Advanced analytics and personalized AI recommendations.

---

## Important Design Decisions

1. **Controlled AI output:** Gemini produces structured configuration, not executable React code.
2. **Widget registry:** Only predefined and supported widgets can be used.
3. **Validation first:** AI output is validated before changing the dashboard.
4. **Failover:** A secondary model and local fallback improve resilience.
5. **Progressive architecture:** The current application uses browser-local persistence without requiring a database or authentication service.

---

## Project Information

**Project:** MorphOS — AI-Powered Adaptive Workspace  
**Category:** Web Development  
**Challenge:** WD-02 — WebMorph

**Developer:** Vivek Malik

- GitHub: https://github.com/vivekmalik19
- LinkedIn: https://www.linkedin.com/in/vivek-malik-08a141293/

---

> **MorphOS — Instead of adapting yourself to software, let software adapt to your intent.**