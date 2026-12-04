# MorphOS — Technical Architecture

## 1. Architecture Overview

MorphOS follows a modular Next.js architecture with a controlled AI-driven adaptive interface.

The application consists of five main layers:

1. Presentation Layer
2. Intent Processing Layer
3. AI Integration Layer
4. Adaptive State and Widget Registry Layer
5. Persistence Layer

## 2. Request Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant UI as Intent Bar
    participant API as Next.js API
    participant AI as Gemini Engine
    participant Validator as Response Validator
    participant State as Adaptive Provider
    participant Storage as localStorage

    User->>UI: Enter objective
    UI->>API: POST /api/intent/analyze
    API->>AI: Generate structured response
    AI-->>API: JSON response
    API->>Validator: Parse and validate
    Validator-->>API: Validated layout
    API-->>UI: Adaptive configuration
    UI->>State: Dispatch layout update
    State->>State: Update widgets and mode
    State->>Storage: Persist workspace
    State-->>User: Render transformed dashboard
```

## 3. AI Intent Processing

The Gemini integration is maintained inside:

`lib/ai/gemini-intent.ts`

Responsibilities:

- Send intent instructions to Gemini.
- Request structured JSON responses.
- Configure the response schema.
- Extract and parse model output safely.
- Inspect response completion information.
- Validate required fields.
- Handle malformed or incomplete responses.
- Classify failures for diagnostics.

The API route is:

`app/api/intent/analyze/route.ts`

It validates incoming requests, invokes the AI engine and returns a consistent API response.

## 4. Adaptive Layout Engine

The adaptive engine uses:

- `lib/adaptive/widget-registry.ts`
- `lib/adaptive/layout-presets.ts`
- `lib/adaptive/intent-classifier.ts`
- `components/providers/adaptive-layout-provider.tsx`

The widget registry defines the components that the AI is allowed to control.

The Adaptive Layout Provider manages:

- Active workspace mode.
- Widget ordering.
- Widget visibility.
- Widget sizes.
- Widget priorities.
- Dashboard title and description.
- Active intent.
- Workspace history.
- Reset and restore operations.

A reducer-based state architecture keeps layout transformations centralized.

## 5. Controlled Widget Architecture

The AI cannot execute arbitrary frontend code.

Instead:

1. Gemini returns widget identifiers and layout properties.
2. The response validator checks the identifiers against the widget registry.
3. Unsupported widget IDs are rejected or removed according to validation rules.
4. Supported configuration is applied to the existing React components.

This reduces the risk of arbitrary code execution and keeps interface behavior predictable.

## 6. Persistence Layer

Implemented in:

`lib/persistence/workspace-storage.ts`

Two separate versioned storage namespaces are used:

- `morphos:workspace:v1`
- `morphos:preferences:v1`

The persistence layer handles:

- Serialization.
- Schema version checks.
- Validation.
- Restoration.
- Corrupted data recovery.
- Storage exceptions.
- History limits.

The application waits for client-side hydration before restoring saved state, preventing server-side rendering from accessing browser storage.

## 7. Reliability Strategy

MorphOS uses multiple levels of resilience:

**Primary Gemini Model**

Attempts intent analysis using the configured primary model.

**Secondary Gemini Model**

Attempts a second model when eligible primary failures occur and time remains in the shared request budget.

**Local Keyword Fallback**

If AI processing cannot produce a valid response, the local classifier selects a suitable workspace mode.

**Response Validation**

Invalid or unsupported model responses are not directly applied to the dashboard.

## 8. Deployment Architecture

The application is deployed on Vercel.

- Next.js pages are served by the deployed application.
- `/api/intent/analyze` runs as a Next.js server-side API route.
- Gemini requests are executed server-side.
- API credentials are configured through Vercel environment variables.
- Browser persistence is maintained through localStorage.

A separate Express backend is not currently required.

## 9. Current Limitations

- Workspace persistence is local to each browser/device.
- No authentication or multi-user account system is implemented.
- Dashboard datasets are demonstration/mock data.
- External payment and infrastructure systems are not currently connected.
- AI response availability depends on the configured Gemini service and its quotas.

## 10. Engineering Principles

MorphOS is built around four principles:

1. Intent-driven interaction.
2. Controlled AI-generated configuration.
3. Modular and reusable dashboard components.
4. Graceful degradation when AI services are unavailable.