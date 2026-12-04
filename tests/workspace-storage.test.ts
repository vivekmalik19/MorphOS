import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getPresetLayout } from "@/lib/adaptive/layout-presets";
import {
  DEFAULT_WORKSPACE_PREFERENCES,
  MAX_HISTORY_ENTRIES,
  PREFERENCES_STORAGE_KEY,
  STORAGE_SCHEMA_VERSION,
  WORKSPACE_STORAGE_KEY,
  clearPersistedPreferences,
  loadPersistedPreferences,
  loadPersistedWorkspace,
  savePersistedPreferences,
  savePersistedWorkspace,
  validatePersistedWorkspace,
} from "@/lib/persistence/workspace-storage";
import type { SessionHistoryItem } from "@/types/adaptive";

function createMemoryStorage(options?: { throwOnGet?: boolean; throwOnSet?: boolean }): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      if (options?.throwOnGet) throw new Error("SecurityError");
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      if (options?.throwOnSet) throw new Error("SecurityError");
      map.delete(key);
    },
    setItem(key: string, value: string) {
      if (options?.throwOnSet) throw new Error("QuotaExceededError");
      map.set(key, value);
    },
  };
}

describe("MorphOS client-side workspace persistence", () => {
  it("saves and restores validated workspace state and history", () => {
    const storage = createMemoryStorage();
    const investigation = getPresetLayout("investigation");

    const history: SessionHistoryItem[] = [
      {
        id: "SES-1001",
        intent: "Investigate today's failed transactions",
        mode: "investigation",
        modeLabel: "Investigation Mode",
        timestamp: "Today, 15:00",
        reason: investigation.reason,
        source: "gemini",
        model: "gemini-3.6-flash",
        layout: investigation,
      },
    ];

    const saved = savePersistedWorkspace(
      {
        activeMode: investigation.mode,
        modeLabel: investigation.modeLabel,
        dashboardTitle: investigation.title,
        dashboardDescription: investigation.description,
        adaptationReason: investigation.reason,
        activeIntent: "Investigate today's failed transactions",
        matchedKeywords: ["failed"],
        analysisSource: "gemini",
        aiModel: "gemini-3.6-flash",
        fallbackNotice: null,
        widgets: investigation.widgets,
        history,
      },
      storage
    );

    assert.equal(saved, true);

    const loaded = loadPersistedWorkspace(storage);
    assert.ok(loaded);
    assert.equal(loaded.version, STORAGE_SCHEMA_VERSION);
    assert.equal(loaded.activeMode, "investigation");
    assert.equal(loaded.activeIntent, "Investigate today's failed transactions");
    assert.equal(loaded.analysisSource, "gemini");
    assert.equal(loaded.history.length, 1);
    assert.equal(loaded.history[0]?.layout?.mode, "investigation");
  });

  it("handles corrupted JSON, outdated schema version, and invalid modes safely", () => {
    const storage = createMemoryStorage();

    storage.setItem(WORKSPACE_STORAGE_KEY, "{corrupted-json");
    assert.equal(loadPersistedWorkspace(storage), null);

    storage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({ version: 999, activeMode: "investigation", widgets: [] })
    );
    assert.equal(loadPersistedWorkspace(storage), null);

    assert.equal(
      validatePersistedWorkspace({
        version: STORAGE_SCHEMA_VERSION,
        activeMode: "invalid-mode",
        widgets: getPresetLayout("default").widgets,
      }),
      null
    );
  });

  it("strips unknown widget IDs and clamps unsupported sizes on restore", () => {
    const storage = createMemoryStorage();
    storage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_SCHEMA_VERSION,
        activeMode: "analytics",
        modeLabel: "Business Analytics",
        dashboardTitle: "Analytics",
        dashboardDescription: "Desc",
        adaptationReason: "Reason",
        widgets: [
          { id: "injected-unknown", visible: true, priority: 1, size: "large" },
          { id: "kpi-summary", visible: true, priority: 2, size: "small" },
        ],
        history: [],
      })
    );

    const loaded = loadPersistedWorkspace(storage);
    assert.ok(loaded);
    const visible = loaded.widgets.filter((w) => w.visible);
    assert.deepEqual(
      visible.map((w) => w.id),
      ["kpi-summary"]
    );
    assert.equal(visible[0]?.size, "large");
  });

  it("caps persisted history entries at MAX_HISTORY_ENTRIES (50)", () => {
    const storage = createMemoryStorage();
    const preset = getPresetLayout("analytics");
    const manyHistory: SessionHistoryItem[] = Array.from(
      { length: 65 },
      (_, idx) => ({
        id: `SES-${idx}`,
        intent: `Intent ${idx}`,
        mode: "analytics",
        modeLabel: "Business Analytics",
        timestamp: "Today, 15:00",
        reason: preset.reason,
        source: "fallback",
      })
    );

    savePersistedWorkspace(
      {
        activeMode: preset.mode,
        modeLabel: preset.modeLabel,
        dashboardTitle: preset.title,
        dashboardDescription: preset.description,
        adaptationReason: preset.reason,
        activeIntent: "Intent 0",
        matchedKeywords: [],
        analysisSource: "fallback",
        aiModel: null,
        fallbackNotice: null,
        widgets: preset.widgets,
        history: manyHistory,
      },
      storage
    );

    const loaded = loadPersistedWorkspace(storage);
    assert.ok(loaded);
    assert.equal(loaded.history.length, MAX_HISTORY_ENTRIES);
  });

  it("handles storage exceptions gracefully without throwing", () => {
    const brokenStorage = createMemoryStorage({
      throwOnGet: true,
      throwOnSet: true,
    });
    const preset = getPresetLayout("default");

    assert.equal(loadPersistedWorkspace(brokenStorage), null);
    assert.equal(
      savePersistedWorkspace(
        {
          activeMode: preset.mode,
          modeLabel: preset.modeLabel,
          dashboardTitle: preset.title,
          dashboardDescription: preset.description,
          adaptationReason: preset.reason,
          activeIntent: null,
          matchedKeywords: [],
          analysisSource: null,
          aiModel: null,
          fallbackNotice: null,
          widgets: preset.widgets,
          history: [],
        },
        brokenStorage
      ),
      false
    );
  });

  it("saves, loads, and clears user preferences independently", () => {
    const storage = createMemoryStorage();

    assert.equal(loadPersistedPreferences(storage), null);
    assert.equal(
      savePersistedPreferences(
        {
          ...DEFAULT_WORKSPACE_PREFERENCES,
          compactTables: true,
          workspaceName: "MorphOS EU Ops",
        },
        storage
      ),
      true
    );

    const loaded = loadPersistedPreferences(storage);
    assert.ok(loaded);
    assert.equal(loaded.compactTables, true);
    assert.equal(loaded.workspaceName, "MorphOS EU Ops");
    assert.ok(storage.getItem(PREFERENCES_STORAGE_KEY));

    assert.equal(clearPersistedPreferences(storage), true);
    assert.equal(loadPersistedPreferences(storage), null);
  });
});
