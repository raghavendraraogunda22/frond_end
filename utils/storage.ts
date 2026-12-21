export const STORAGE_KEYS = {
  PATIENTS: "medcare_hms_patients_v1",
  DOCTORS: "medcare_hms_doctors_v1",
  APPOINTMENTS: "medcare_hms_appointments_v1",
  DEPARTMENTS: "medcare_hms_departments_v1",
  STAFF: "medcare_hms_staff_v1",
  INVOICES: "medcare_hms_invoices_v1",
  SETTINGS: "medcare_hms_settings_v1",
} as const;

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or private-browsing storage errors cleanly
  }
}

export function clearHospitalStorage(): void {
  if (typeof window === "undefined") return;
  Object.values(STORAGE_KEYS).forEach((key) => {
    window.localStorage.removeItem(key);
  });
}
