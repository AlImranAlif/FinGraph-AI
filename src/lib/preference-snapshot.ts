export type UserSettings = {
  profile: { name: string; role: string; organization: string; email: string };
  preferences: { theme: string; dashboard: string; dateFormat: string; currency: string; pageSize: string };
  notifications: { alerts: boolean; investigations: boolean; assignments: boolean; reports: boolean };
};

export const USER_SETTINGS_STORAGE_KEY = "fingraph-settings-demo-v1";
export const defaultUserSettings: UserSettings = {
  profile: { name: "Demo Investigator", role: "Investigator", organization: "FinGraph Demo Organization", email: "investigator@example.demo" },
  preferences: { theme: "Light", dashboard: "Dashboard", dateFormat: "YYYY-MM-DD", currency: "BDT", pageSize: "10" },
  notifications: { alerts: true, investigations: true, assignments: true, reports: false },
};

let preferenceSnapshot = defaultUserSettings.preferences;

export function updatePreferenceSnapshot(preferences: UserSettings["preferences"]) {
  preferenceSnapshot = preferences;
}

export function getPreferenceSnapshot() {
  return preferenceSnapshot;
}
