const KEY = "ky-farms-automation";

export type AutomationSettings = {
  hiveInspectionDays: number;   // warn if hive not inspected for this many days
  seedlingMoistureDays: number; // show "check moisture" for this many days after sowing (0 = off)
  livestockWeightBuffer: number; // % below target weight that counts as "near target"
};

export const AUTOMATION_DEFAULTS: AutomationSettings = {
  hiveInspectionDays: 14,
  seedlingMoistureDays: 7,
  livestockWeightBuffer: 5,
};

export function getAutomationSettings(): AutomationSettings {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
    if (!raw) return AUTOMATION_DEFAULTS;
    return { ...AUTOMATION_DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return AUTOMATION_DEFAULTS;
  }
}

export function saveAutomationSettings(s: AutomationSettings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
