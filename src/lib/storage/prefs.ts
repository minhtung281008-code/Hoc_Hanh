import type { StudyPrefs } from "@/types/storage";

export const PREFS_KEY = "study_prefs_v1";

export const DEFAULT_PREFS: StudyPrefs = {
  theme: "dark",
  splitRatio: 0.48,
  lastVisitedPath: "/",
  activeTrack: "python",
};

function storage(): Storage | undefined {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

export function getPrefs(): StudyPrefs {
  const store = storage();
  if (!store) return { ...DEFAULT_PREFS };
  try {
    const raw = store.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...parsed };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(patch: Partial<StudyPrefs>): StudyPrefs {
  const next: StudyPrefs = { ...getPrefs(), ...patch };
  try {
    storage()?.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {
    // quota or privacy-mode failure: still return the merged value
  }
  return next;
}
