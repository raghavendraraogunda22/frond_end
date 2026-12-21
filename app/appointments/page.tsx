"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useHospital } from "@/components/HospitalProvider";
import { FormField, INPUT_CLASS } from "@/components/forms/FormField";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type TableColumn } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchFilterBar } from "@/components/ui/SearchFilterBar";
import { useDebounce } from "@/hooks/useDebounce";
import type {
  Appointment,
  AppointmentStatus,
  AppointmentType,
} from "@/types/hospital";
import {
  exportToCsv,
  formatDate,
  generateId,
  getStatusBadgeTone,
} from "@/utils/formatters";

interface AppointmentFormState {
  patientId: string;
  doctorId: string;
  department: string;
  date: string;
  time: string;
  type: AppointmentType;
  status: AppointmentStatus;
  notes: string;
}

const APPOINTMENT_TYPES: AppointmentType[] = [
  "Consultation",
  "Follow-up",
  "Emergency",
  "Procedure",
  "Lab Review",
];

const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  "Scheduled",
  "Checked In",
  "In Progress",
  "Completed",
  "Cancelled",
];

export default function AppointmentsPage() {
  const { appointments, patients, doctors, departments, settings, showToast } =
    useHospital();

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 180);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] =
    useState<Appointment | null>(null);
  const [deletingAppointment, setDeletingAppointment] =
    useState<Appointment | null>(null);
  const [formError, setFormError] = useState("");

  const createDefaultForm = useCallback((): AppointmentFormState => {
    const firstPatient = patients.items[0];
    const firstDoctor = doctors.items[0];
    return {
      patientId: firstPatient?.id ?? "",
      doctorId: firstDoctor?.id ?? "",
      department:
        firstDoctor?.department ?? departments.items[0]?.name ?? "Cardiology",
      date: new Date().toISOString().slice(0, 10),
      time: "10:00",
      type: "Consultation",
      status: "Scheduled",
      notes: "",
    };
  }, [patients.items, doctors.items, departments.items]);

  const [form, setForm] = useState<AppointmentFormState>(createDefaultForm);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "new") {
      const frame = requestAnimationFrame(() => {
        setEditingAppointment(null);
        setForm(createDefaultForm());
        setIsFormOpen(true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [createDefaultForm]);

  const filteredAppointments = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return appointments.items.filter((apt) => {
      const matchesStatus =
        statusFilter === "ALL" || apt.status === statusFilter;
      const matchesDept =
        departmentFilter === "ALL" || apt.department === departmentFilter;
      const matchesSearch =
        !term ||
        apt.patientName.toLowerCase().includes(term) ||
        apt.doctorName.toLowerCase().includes(term) ||
        apt.department.toLowerCase().includes(term) ||
        apt.notes.toLowerCase().includes(term);

      return matchesStatus && matchesDept && matchesSearch;
    });
  }, [appointments.items, debouncedSearch, statusFilter, departmentFilter]);

  const openCreateModal = useCallback(() => {
    setEditingAppointment(null);
    setFormError("");
    setForm(createDefaultForm());
    setIsFormOpen(true);
  }, [createDefaultForm]);

  const openEditModal = useCallback((apt: Appointment) => {
    setEditingAppointment(apt);
    setFormError("");
    setForm({
      patientId: apt.patientId,
      doctorId: apt.doctorId,
      department: apt.department,
      date: apt.date,
      time: apt.time,
      type: apt.type,
      status: apt.status,
      notes: apt.notes,
    });
    setIsFormOpen(true);
  }, []);

  const handleDoctorChange = useCallback(
    (doctorId: string) => {
      const selectedDoc = doctors.items.find((d) => d.id === doctorId);
      setForm((prev) => ({
        ...prev,
        doctorId,
        department: selectedDoc?.department ?? prev.department,
      }));
    },
    [doctors.items]
  );

  const handleSaveAppointment = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (!form.patientId || !form.doctorId || !form.date || !form.time) {
        setFormError("Please select a patient, doctor, date, and time.");
        return;
      }

      const selectedPatient = patients.items.find(
        (p) => p.id === form.patientId
      );
      const selectedDoctor = doctors.items.find((d) => d.id === form.doctorId);

      const patientName = selectedPatient?.fullName ?? "Patient";
      const doctorName = selectedDoctor?.fullName ?? "Doctor";

      if (editingAppointment) {
        appointments.updateItem(editingAppointment.id, {
          ...form,
          patientName,
          doctorName,
          notes: form.notes.trim(),
        });
        showToast(
          "Appointment Updated",
          `${patientName} with ${doctorName} updated.`,
          "success"
        );
      } else {
        const created: Appointment = {
          id: generateId("APT"),
          patientId: form.patientId,
          patientName,
          doctorId: form.doctorId,
          doctorName,
          department: form.department,
          date: form.date,
          time: form.time,
          type: form.type,
          status: form.status,
          notes: form.notes.trim() || "Standard outpatient visit.",
        };
        appointments.addItem(created);
        showToast(
          "Appointment Booked",
          `Scheduled ${patientName} on ${formatDate(created.date)} at ${
            created.time
          }.`,
          "success"
        );
      }

      setIsFormOpen(false);
    },
    [form, patients.items, doctors.items, editingAppointment, appointments, showToast]
  );

  const handleStatusUpdate = useCallback(
    (apt: Appointment, status: AppointmentStatus) => {
      appointments.updateItem(apt.id, { status });
      showToast(
        "Status Updated",
        `${apt.patientName} is now ${status}.`,
        "info"
      );
    },
    [appointments, showToast]
  );

  const columns = useMemo<TableColumn<Appointment>[]>(
    () => [
      {
        key: "date",
        header: "Date & Time",
        sortable: true,
        sortValue: (row) => `${row.date} ${row.time}`,
        render: (row) => (
          <div>
            <p className="font-semibold text-slate-900 tabular-nums">
              {formatDate(row.date)}
            </p>
            <p className="text-xs font-medium text-blue-600 tabular-nums">
              {row.time} • {row.type}
            </p>
          </div>
        ),
      },
      {
        key: "patientName",
        header: "Patient",
        sortable: true,
        sortValue: (row) => row.patientName,
        render: (row) => (
          <div>
            <p className="font-semibold text-slate-900">{row.patientName}</p>
            <p className="max-w-[220px] truncate text-xs text-slate-500">
              {row.notes}
            </p>
          </div>
        ),
      },
      {
        key: "doctorName",
        header: "Doctor & Unit",
        sortable: true,
        sortValue: (row) => row.doctorName,
        render: (row) => (
          <div>
            <p className="font-medium text-slate-800">{row.doctorName}</p>
            <p className="text-xs text-slate-500">{row.department}</p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        sortValue: (row) => row.status,
        render: (row) => (
          <Badge tone={getStatusBadgeTone(row.status)} dot>
            {row.status}
          </Badge>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        className: "text-right",
        render: (row) => (
          <div className="flex items-center justify-end gap-1.5">
            {row.status === "Scheduled" && (
              <button
                type="button"
                onClick={() => handleStatusUpdate(row, "Checked In")}
                className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                Check In
              </button>
            )}
            {(row.status === "Checked In" || row.status === "In Progress") && (
              <button
                type="button"
                onClick={() => handleStatusUpdate(row, "Completed")}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Complete
              </button>
            )}
            <button
              type="button"
              onClick={() => openEditModal(row)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
              aria-label={`Edit appointment for ${row.patientName}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeletingAppointment(row)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete appointment for ${row.patientName}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [handleStatusUpdate, openEditModal]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "ALL" ||
    departmentFilter !== "ALL";

  return (
    <div>
      <PageHeader
        title="Appointments Schedule"
        description="Coordinate consultations, follow-ups, procedures, and live check-in queues."
        badge={
          <Badge tone="blue">{appointments.items.length} appointments</Badge>
        }
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Book Appointment
          </button>
        }
      />

      <SearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search patient, doctor, or clinical notes..."
        filters={[
          {
            id: "apt-status-filter",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: "All Statuses", value: "ALL" },
              ...APPOINTMENT_STATUSES.map((s) => ({ label: s, value: s })),
            ],
          },
          {
            id: "apt-dept-filter",
            label: "Department",
            value: departmentFilter,
            onChange: setDepartmentFilter,
            options: [
              { label: "All Departments", value: "ALL" },
              ...departments.items.map((d) => ({
                label: d.name,
                value: d.name,
              })),
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setSearchQuery("");
          setStatusFilter("ALL");
          setDepartmentFilter("ALL");
        }}
        onExportCsv={() => {
          exportToCsv("appointments-schedule.csv", filteredAppointments, [
            { key: "date", label: "Date" },
            { key: "time", label: "Time" },
            { key: "patientName", label: "Patient" },
            { key: "doctorName", label: "Doctor" },
            { key: "department", label: "Department" },
            { key: "type", label: "Type" },
            { key: "status", label: "Status" },
          ]);
          showToast("CSV Exported", "Appointments schedule exported.", "info");
        }}
        resultCount={filteredAppointments.length}
        resultLabel="appointments"
      />

      <DataTable
        data={filteredAppointments}
        columns={columns}
        keyExtractor={(row) => row.id}
        compact={settings.value.enableCompactTables}
        emptyState={
          <EmptyState
            icon={CalendarClock}
            title="No appointments found"
            description="No scheduled visits match your search criteria. Book a new appointment to get started."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Book Appointment
              </button>
            }
          />
        }
      />

      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingAppointment ? "Edit Appointment" : "Book Appointment"}
        subtitle="Select patient, attending physician, date, and clinical visit type"
        size="lg"
      >
        <form onSubmit={handleSaveAppointment} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Patient" htmlFor="apt-patient" required>
              <select
                id="apt-patient"
                value={form.patientId}
                onChange={(e) =>
                  setForm({ ...form, patientId: e.target.value })
                }
                className={INPUT_CLASS}
                required
              >
                {patients.items.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.mrn})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Physician" htmlFor="apt-doctor" required>
              <select
                id="apt-doctor"
                value={form.doctorId}
                onChange={(e) => handleDoctorChange(e.target.value)}
                className={INPUT_CLASS}
                required
              >
                {doctors.items.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} — {d.department}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Department" htmlFor="apt-dept">
              <select
                id="apt-dept"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                className={INPUT_CLASS}
              >
                {departments.items.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Visit Type" htmlFor="apt-type">
              <select
                id="apt-type"
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value as AppointmentType })
                }
                className={INPUT_CLASS}
              >
                {APPOINTMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Date" htmlFor="apt-date" required>
              <input
                id="apt-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Time" htmlFor="apt-time" required>
              <input
                id="apt-time"
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Status" htmlFor="apt-status">
              <select
                id="apt-status"
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as AppointmentStatus,
                  })
                }
                className={INPUT_CLASS}
              >
                {APPOINTMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Visit Notes" htmlFor="apt-notes">
            <textarea
              id="apt-notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Reason for visit, symptoms, or preparation notes..."
              className={INPUT_CLASS}
            />
          </FormField>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {editingAppointment ? "Save Appointment" : "Confirm Booking"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deletingAppointment !== null}
        onClose={() => setDeletingAppointment(null)}
        onConfirm={() => {
          if (deletingAppointment) {
            appointments.deleteItem(deletingAppointment.id);
            showToast(
              "Appointment Deleted",
              `Removed appointment for ${deletingAppointment.patientName}.`,
              "warning"
            );
          }
        }}
        title="Delete Appointment"
        description={`Remove the ${
          deletingAppointment?.date ?? ""
        } appointment for ${deletingAppointment?.patientName ?? "this patient"}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
