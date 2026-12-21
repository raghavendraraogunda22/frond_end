"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  Clock,
  GraduationCap,
  LayoutGrid,
  List,
  Mail,
  Pencil,
  Phone,
  Plus,
  Stethoscope,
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
import type { Doctor, DoctorAvailability } from "@/types/hospital";
import {
  exportToCsv,
  formatCurrency,
  generateId,
  getInitials,
  getStatusBadgeTone,
} from "@/utils/formatters";

interface DoctorFormState {
  fullName: string;
  specialty: string;
  department: string;
  phone: string;
  email: string;
  schedule: string;
  availability: DoctorAvailability;
  experienceYears: string;
  patientsCount: string;
  consultationFee: string;
  education: string;
}

const createEmptyDoctorForm = (defaultDept: string): DoctorFormState => ({
  fullName: "",
  specialty: "",
  department: defaultDept,
  phone: "",
  email: "",
  schedule: "Mon - Fri, 08:30 - 16:30",
  availability: "Available",
  experienceYears: "8",
  patientsCount: "0",
  consultationFee: "200",
  education: "",
});

const AVAILABILITY_CYCLE: DoctorAvailability[] = [
  "Available",
  "On Rounds",
  "In Surgery",
  "Off Duty",
];

export default function DoctorsPage() {
  const { doctors, departments, settings, showToast } = useHospital();

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 180);
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [availabilityFilter, setAvailabilityFilter] = useState("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [deletingDoctor, setDeletingDoctor] = useState<Doctor | null>(null);
  const [formError, setFormError] = useState("");

  const defaultDept = departments.items[0]?.name ?? "Cardiology";
  const [form, setForm] = useState<DoctorFormState>(() =>
    createEmptyDoctorForm(defaultDept)
  );

  const filteredDoctors = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return doctors.items.filter((doc) => {
      const matchesDept =
        departmentFilter === "ALL" || doc.department === departmentFilter;
      const matchesAvail =
        availabilityFilter === "ALL" || doc.availability === availabilityFilter;
      const matchesSearch =
        !term ||
        doc.fullName.toLowerCase().includes(term) ||
        doc.specialty.toLowerCase().includes(term) ||
        doc.department.toLowerCase().includes(term) ||
        doc.employeeId.toLowerCase().includes(term);
      return matchesDept && matchesAvail && matchesSearch;
    });
  }, [doctors.items, debouncedSearch, departmentFilter, availabilityFilter]);

  const openCreateModal = useCallback(() => {
    setEditingDoctor(null);
    setFormError("");
    setForm(createEmptyDoctorForm(defaultDept));
    setIsFormOpen(true);
  }, [defaultDept]);

  const openEditModal = useCallback((doctor: Doctor) => {
    setEditingDoctor(doctor);
    setFormError("");
    setForm({
      fullName: doctor.fullName,
      specialty: doctor.specialty,
      department: doctor.department,
      phone: doctor.phone,
      email: doctor.email,
      schedule: doctor.schedule,
      availability: doctor.availability,
      experienceYears: String(doctor.experienceYears),
      patientsCount: String(doctor.patientsCount),
      consultationFee: String(doctor.consultationFee),
      education: doctor.education,
    });
    setIsFormOpen(true);
  }, []);

  const handleCycleAvailability = useCallback(
    (doctor: Doctor) => {
      const idx = AVAILABILITY_CYCLE.indexOf(doctor.availability);
      const next = AVAILABILITY_CYCLE[(idx + 1) % AVAILABILITY_CYCLE.length];
      doctors.updateItem(doctor.id, { availability: next });
      showToast(
        "Availability Updated",
        `${doctor.fullName} is now ${next}.`,
        "info"
      );
    },
    [doctors, showToast]
  );

  const handleSaveDoctor = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (!form.fullName.trim() || !form.specialty.trim() || !form.email.trim()) {
        setFormError("Please enter doctor name, specialty, and email.");
        return;
      }

      const exp = Math.max(0, Number(form.experienceYears) || 0);
      const patCount = Math.max(0, Number(form.patientsCount) || 0);
      const fee = Math.max(0, Number(form.consultationFee) || 150);

      if (editingDoctor) {
        doctors.updateItem(editingDoctor.id, {
          fullName: form.fullName.trim(),
          specialty: form.specialty.trim(),
          department: form.department,
          phone: form.phone.trim(),
          email: form.email.trim(),
          schedule: form.schedule.trim(),
          availability: form.availability,
          experienceYears: exp,
          patientsCount: patCount,
          consultationFee: fee,
          education: form.education.trim() || "MD",
        });
        showToast(
          "Doctor Updated",
          `${form.fullName.trim()} profile updated.`,
          "success"
        );
      } else {
        const newDoctor: Doctor = {
          id: generateId("DOC"),
          employeeId: `EMP-${Math.floor(1100 + Math.random() * 8900)}`,
          fullName: form.fullName.trim(),
          specialty: form.specialty.trim(),
          department: form.department,
          phone: form.phone.trim() || "(555) 214-0000",
          email: form.email.trim(),
          schedule: form.schedule.trim() || "Mon - Fri, 09:00 - 17:00",
          availability: form.availability,
          experienceYears: exp,
          patientsCount: patCount,
          consultationFee: fee,
          education: form.education.trim() || "MD",
        };
        doctors.addItem(newDoctor);
        showToast(
          "Doctor Added",
          `${newDoctor.fullName} added to ${newDoctor.department}.`,
          "success"
        );
      }

      setIsFormOpen(false);
    },
    [form, editingDoctor, doctors, showToast]
  );

  const columns = useMemo<TableColumn<Doctor>[]>(
    () => [
      {
        key: "fullName",
        header: "Physician",
        sortable: true,
        sortValue: (row) => row.fullName,
        render: (row) => (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-100">
              {getInitials(row.fullName)}
            </div>
            <div>
              <p className="font-semibold text-slate-900">{row.fullName}</p>
              <p className="text-xs text-slate-500">
                {row.specialty} • {row.employeeId}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "department",
        header: "Department",
        sortable: true,
        sortValue: (row) => row.department,
        render: (row) => (
          <div>
            <p className="font-medium text-slate-800">{row.department}</p>
            <p className="text-xs text-slate-500">{row.schedule}</p>
          </div>
        ),
      },
      {
        key: "experienceYears",
        header: "Experience",
        sortable: true,
        sortValue: (row) => row.experienceYears,
        render: (row) => (
          <span className="tabular-nums text-slate-700">
            {row.experienceYears} yrs • {row.patientsCount} pts
          </span>
        ),
      },
      {
        key: "consultationFee",
        header: "Consult Fee",
        sortable: true,
        sortValue: (row) => row.consultationFee,
        render: (row) => (
          <span className="font-semibold text-slate-900 tabular-nums">
            {formatCurrency(row.consultationFee, settings.value.currency)}
          </span>
        ),
      },
      {
        key: "availability",
        header: "Status",
        sortable: true,
        sortValue: (row) => row.availability,
        render: (row) => (
          <button
            type="button"
            onClick={() => handleCycleAvailability(row)}
            title="Click to cycle status"
          >
            <Badge tone={getStatusBadgeTone(row.availability)} dot>
              {row.availability}
            </Badge>
          </button>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        className: "text-right",
        render: (row) => (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => openEditModal(row)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
              aria-label={`Edit ${row.fullName}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeletingDoctor(row)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete ${row.fullName}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [settings.value.currency, handleCycleAvailability, openEditModal]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    departmentFilter !== "ALL" ||
    availabilityFilter !== "ALL";

  return (
    <div>
      <PageHeader
        title="Doctors & Specialists"
        description="View attending physicians, toggle live availability statuses, and manage clinical schedules."
        badge={<Badge tone="blue">{doctors.items.length} physicians</Badge>}
        actions={
          <>
            <div className="flex rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === "grid"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-500 hover:text-slate-900"
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  viewMode === "table"
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-500 hover:text-slate-900"
                }`}
                aria-label="Table view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Doctor
            </button>
          </>
        }
      />

      <SearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search doctor name, specialty, or employee ID..."
        filters={[
          {
            id: "doc-dept-filter",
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
          {
            id: "doc-avail-filter",
            label: "Availability",
            value: availabilityFilter,
            onChange: setAvailabilityFilter,
            options: [
              { label: "All Availability", value: "ALL" },
              { label: "Available", value: "Available" },
              { label: "On Rounds", value: "On Rounds" },
              { label: "In Surgery", value: "In Surgery" },
              { label: "Off Duty", value: "Off Duty" },
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setSearchQuery("");
          setDepartmentFilter("ALL");
          setAvailabilityFilter("ALL");
        }}
        onExportCsv={() => {
          exportToCsv("doctors-roster.csv", filteredDoctors, [
            { key: "employeeId", label: "Employee ID" },
            { key: "fullName", label: "Full Name" },
            { key: "specialty", label: "Specialty" },
            { key: "department", label: "Department" },
            { key: "availability", label: "Availability" },
            { key: "schedule", label: "Schedule" },
            { key: "consultationFee", label: "Fee" },
          ]);
          showToast("CSV Exported", "Doctors roster downloaded.", "info");
        }}
        resultCount={filteredDoctors.length}
        resultLabel="doctors"
      />

      {filteredDoctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No physicians found"
          description="Try clearing your filters or onboard a new doctor to the medical roster."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Doctor
            </button>
          }
        />
      ) : viewMode === "table" ? (
        <DataTable
          data={filteredDoctors}
          columns={columns}
          keyExtractor={(row) => row.id}
          compact={settings.value.enableCompactTables}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredDoctors.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:border-blue-200 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-sm font-bold text-white shadow-xs">
                      {getInitials(doc.fullName)}
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {doc.fullName}
                      </h3>
                      <p className="text-xs font-medium text-blue-600">
                        {doc.specialty}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCycleAvailability(doc)}
                    title="Click to cycle availability status"
                  >
                    <Badge tone={getStatusBadgeTone(doc.availability)} dot>
                      {doc.availability}
                    </Badge>
                  </button>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-500">
                      Department
                    </span>
                    <span className="font-semibold text-slate-800">
                      {doc.department}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{doc.schedule}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {doc.education} • {doc.experienceYears} yrs exp
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>{doc.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{doc.email}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                <div>
                  <span className="text-[11px] text-slate-400">
                    Consult Fee
                  </span>
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(
                      doc.consultationFee,
                      settings.value.currency
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(doc)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingDoctor(doc)}
                    className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${doc.fullName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Doctor Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingDoctor ? "Edit Doctor Profile" : "Add New Physician"}
        subtitle="Update department assignment, schedule, and consultation fee"
        size="lg"
      >
        <form onSubmit={handleSaveDoctor} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="doc-name" required>
              <input
                id="doc-name"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Dr. Amelia Grant"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Specialty" htmlFor="doc-spec" required>
              <input
                id="doc-spec"
                type="text"
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                placeholder="e.g. Cardiothoracic Surgeon"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Department" htmlFor="doc-dept">
              <select
                id="doc-dept"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={INPUT_CLASS}
              >
                {departments.items.map((dept) => (
                  <option key={dept.id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Availability" htmlFor="doc-avail">
              <select
                id="doc-avail"
                value={form.availability}
                onChange={(e) =>
                  setForm({
                    ...form,
                    availability: e.target.value as DoctorAvailability,
                  })
                }
                className={INPUT_CLASS}
              >
                {AVAILABILITY_CYCLE.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Email" htmlFor="doc-email" required>
              <input
                id="doc-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="doctor@medcare.org"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Phone" htmlFor="doc-phone">
              <input
                id="doc-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="(555) 214-8800"
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Years Experience" htmlFor="doc-exp">
              <input
                id="doc-exp"
                type="number"
                min={0}
                max={60}
                value={form.experienceYears}
                onChange={(e) =>
                  setForm({ ...form, experienceYears: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Consultation Fee" htmlFor="doc-fee">
              <input
                id="doc-fee"
                type="number"
                min={0}
                value={form.consultationFee}
                onChange={(e) =>
                  setForm({ ...form, consultationFee: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Shift Schedule" htmlFor="doc-sched">
              <input
                id="doc-sched"
                type="text"
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Education / Credentials" htmlFor="doc-edu">
              <input
                id="doc-edu"
                type="text"
                value={form.education}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
                placeholder="MD, University Medical School"
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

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
              {editingDoctor ? "Save Changes" : "Add Doctor"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deletingDoctor !== null}
        onClose={() => setDeletingDoctor(null)}
        onConfirm={() => {
          if (deletingDoctor) {
            doctors.deleteItem(deletingDoctor.id);
            showToast(
              "Doctor Removed",
              `${deletingDoctor.fullName} removed from active roster.`,
              "warning"
            );
          }
        }}
        title="Remove Physician"
        description={`Remove ${
          deletingDoctor?.fullName ?? "this physician"
        } from the hospital directory?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
