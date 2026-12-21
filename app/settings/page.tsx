"use client";

import React, { useState } from "react";
import {
  Building2,
  Check,
  DatabaseBackup,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { useHospital } from "@/components/HospitalProvider";
import { FormField, INPUT_CLASS } from "@/components/forms/FormField";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageHeader } from "@/components/ui/PageHeader";
import type { HospitalSettings } from "@/types/hospital";

export default function SettingsPage() {
  const { settings, resetAllData, showToast } = useHospital();
  const [draft, setDraft] = useState<HospitalSettings | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const form = draft ?? settings.value;

  const updateForm = (patch: Partial<HospitalSettings>) => {
    setDraft((prev) => ({ ...(prev ?? settings.value), ...patch }));
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    settings.setValue({
      ...form,
      hospitalName: form.hospitalName.trim() || "MedCare General Hospital",
      defaultTaxRate: Math.max(0, Math.min(30, Number(form.defaultTaxRate) || 0)),
    });
    setDraft(null);
    showToast(
      "Settings Saved",
      "Hospital configuration and preferences updated in local storage.",
      "success"
    );
  };

  const handleToggle = (key: keyof HospitalSettings) => {
    const next = { ...form, [key]: !form[key] };
    setDraft(null);
    settings.setValue(next);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hospital Settings"
        description="Configure hospital profile, clinical preferences, tax rates, and local browser persistence."
        badge={
          <Badge tone="emerald" dot>
            LocalStorage Synced
          </Badge>
        }
      />

      <form onSubmit={handleSave} className="space-y-6">
        {/* Hospital Identity */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Hospital Profile &amp; Contact
              </h2>
              <p className="text-xs text-slate-500">
                Displayed in the navigation header, invoices, and alerts
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Hospital Name" htmlFor="set-name" required>
              <input
                id="set-name"
                type="text"
                value={form.hospitalName}
                onChange={(e) => updateForm({ hospitalName: e.target.value })}
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Tagline" htmlFor="set-tagline">
              <input
                id="set-tagline"
                type="text"
                value={form.tagline}
                onChange={(e) => updateForm({ tagline: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Registration Code" htmlFor="set-reg">
              <input
                id="set-reg"
                type="text"
                value={form.registrationCode}
                onChange={(e) =>
                  updateForm({ registrationCode: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Administrative Email" htmlFor="set-email">
              <input
                id="set-email"
                type="email"
                value={form.email}
                onChange={(e) => updateForm({ email: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Main Phone" htmlFor="set-phone">
              <input
                id="set-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => updateForm({ phone: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Emergency Hotline" htmlFor="set-hotline">
              <input
                id="set-hotline"
                type="tel"
                value={form.emergencyHotline}
                onChange={(e) =>
                  updateForm({ emergencyHotline: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

          <div className="mt-4">
            <FormField label="Facility Address" htmlFor="set-addr">
              <input
                id="set-addr"
                type="text"
                value={form.address}
                onChange={(e) => updateForm({ address: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
        </section>

        {/* Regional & Clinical Preferences */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Operations &amp; Billing Defaults
              </h2>
              <p className="text-xs text-slate-500">
                Currency, clinic hours, and default invoice tax rate
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Billing Currency" htmlFor="set-currency">
              <select
                id="set-currency"
                value={form.currency}
                onChange={(e) =>
                  updateForm({
                    currency: e.target.value as "USD" | "EUR" | "GBP",
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </FormField>

            <FormField label="Default Tax Rate (%)" htmlFor="set-tax">
              <input
                id="set-tax"
                type="number"
                min={0}
                max={30}
                step="0.5"
                value={form.defaultTaxRate}
                onChange={(e) =>
                  updateForm({
                    defaultTaxRate: Number(e.target.value) || 0,
                  })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Clinic Hours Start" htmlFor="set-start">
              <input
                id="set-start"
                type="time"
                value={form.workingHoursStart}
                onChange={(e) =>
                  updateForm({ workingHoursStart: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Clinic Hours End" htmlFor="set-end">
              <input
                id="set-end"
                type="time"
                value={form.workingHoursEnd}
                onChange={(e) =>
                  updateForm({ workingHoursEnd: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>
          </div>
        </section>

        {/* System Toggles */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Clinical Alerts &amp; UI Preferences
              </h2>
              <p className="text-xs text-slate-500">
                Toggle real-time table density and notification behavior
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(
              [
                {
                  key: "enableCompactTables",
                  title: "Compact Data Tables",
                  desc: "Reduce vertical cell padding across Patients, Staff, Appointments, and Billing tables.",
                },
                {
                  key: "enableCriticalAlerts",
                  title: "Critical Patient Alerts",
                  desc: "Highlight critical admissions and overdue invoices in the top notification bell.",
                },
                {
                  key: "enableAppointmentReminders",
                  title: "Appointment Reminders",
                  desc: "Display pre-visit check-in prompts for scheduled appointments.",
                },
                {
                  key: "enableAutoBackup",
                  title: "Browser Auto-Sync",
                  desc: "Automatically persist all hospital CRUD changes to browser localStorage.",
                },
              ] as const
            ).map((toggle) => {
              const enabled = Boolean(form[toggle.key]);
              return (
                <button
                  key={toggle.key}
                  type="button"
                  onClick={() => handleToggle(toggle.key)}
                  className={`flex items-start justify-between gap-4 rounded-2xl border p-4 text-left transition-colors ${
                    enabled
                      ? "border-blue-200 bg-blue-50/40"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {toggle.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{toggle.desc}</p>
                  </div>
                  <div
                    className={`mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                      enabled ? "bg-blue-600" : "bg-slate-300"
                    }`}
                  >
                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-xs transition-transform ${
                        enabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    >
                      {enabled && <Check className="h-3 w-3 text-blue-600" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700"
            >
              <Save className="h-4 w-4" />
              Save Settings
            </button>
          </div>
        </section>
      </form>

      {/* Data Reset */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <DatabaseBackup className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Sample Dataset &amp; Storage Reset
              </h2>
              <p className="text-xs text-slate-500">
                Restore all fictional patients, doctors, appointments,
                departments, staff, invoices, and settings to their initial
                state.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Demo Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setDraft(null);
          resetAllData();
          showToast(
            "Data Restored",
            "All hospital records have been reset to default sample data.",
            "info"
          );
        }}
        title="Reset Hospital Demo Data"
        description="This will erase all custom patients, doctors, appointments, invoices, and settings saved in localStorage and restore the default MedCare sample dataset."
        confirmLabel="Reset All Data"
      />
    </div>
  );
}
