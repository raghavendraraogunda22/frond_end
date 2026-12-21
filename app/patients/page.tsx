"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Eye,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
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
import { BLOOD_GROUPS } from "@/data/mockData";
import { useDebounce } from "@/hooks/useDebounce";
import type {
  BloodGroup,
  Gender,
  Patient,
  PatientStatus,
} from "@/types/hospital";
import {
  exportToCsv,
  formatDate,
  generateId,
  getInitials,
  getStatusBadgeTone,
} from "@/utils/formatters";

interface PatientFormState {
  fullName: string;
  age: string;
  gender: Gender;
  bloodGroup: BloodGroup;
  phone: string;
  email: string;
  address: string;
  department: string;
  assignedDoctorId: string;
  status: PatientStatus;
  roomNumber: string;
  admissionDate: string;
  diagnosis: string;
  insuranceProvider: string;
  emergencyContact: string;
}

const createEmptyForm = (
  defaultDept: string,
  defaultDoctorId: string
): PatientFormState => ({
  fullName: "",
  age: "35",
  gender: "Female",
  bloodGroup: "O+",
  phone: "",
  email: "",
  address: "",
  department: defaultDept,
  assignedDoctorId: defaultDoctorId,
  status: "Outpatient",
  roomNumber: "OPD-01",
  admissionDate: new Date().toISOString().slice(0, 10),
  diagnosis: "",
  insuranceProvider: "",
  emergencyContact: "",
});

export default function PatientsPage() {
  const { patients, doctors, departments, settings, showToast } = useHospital();

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 180);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null);
  const [formError, setFormError] = useState("");

  const defaultDept = departments.items[0]?.name ?? "Cardiology";
  const defaultDoctorId = doctors.items[0]?.id ?? "";

  const [form, setForm] = useState<PatientFormState>(() =>
    createEmptyForm(defaultDept, defaultDoctorId)
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "new") {
      const frame = requestAnimationFrame(() => {
        setEditingPatient(null);
        setForm(createEmptyForm(defaultDept, defaultDoctorId));
        setIsFormOpen(true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [defaultDept, defaultDoctorId]);

  const doctorMap = useMemo(() => {
    return new Map(doctors.items.map((d) => [d.id, d.fullName]));
  }, [doctors.items]);

  const filteredPatients = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return patients.items.filter((patient) => {
      const matchesStatus =
        statusFilter === "ALL" || patient.status === statusFilter;
      const matchesDept =
        departmentFilter === "ALL" || patient.department === departmentFilter;
      const matchesSearch =
        !term ||
        patient.fullName.toLowerCase().includes(term) ||
        patient.mrn.toLowerCase().includes(term) ||
        patient.diagnosis.toLowerCase().includes(term) ||
        patient.phone.toLowerCase().includes(term);

      return matchesStatus && matchesDept && matchesSearch;
    });
  }, [patients.items, debouncedSearch, statusFilter, departmentFilter]);

  const openCreateModal = useCallback(() => {
    setEditingPatient(null);
    setFormError("");
    setForm(createEmptyForm(defaultDept, defaultDoctorId));
    setIsFormOpen(true);
  }, [defaultDept, defaultDoctorId]);

  const openEditModal = useCallback((patient: Patient) => {
    setEditingPatient(patient);
    setFormError("");
    setForm({
      fullName: patient.fullName,
      age: String(patient.age),
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      department: patient.department,
      assignedDoctorId: patient.assignedDoctorId,
      status: patient.status,
      roomNumber: patient.roomNumber,
      admissionDate: patient.admissionDate,
      diagnosis: patient.diagnosis,
      insuranceProvider: patient.insuranceProvider,
      emergencyContact: patient.emergencyContact,
    });
    setIsFormOpen(true);
  }, []);

  const handleSavePatient = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (!form.fullName.trim() || !form.phone.trim() || !form.diagnosis.trim()) {
        setFormError(
          "Please fill in the patient name, phone number, and primary diagnosis."
        );
        return;
      }

      const ageNum = Number(form.age);
      if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 125) {
        setFormError("Please enter a valid age between 0 and 125.");
        return;
      }

      if (editingPatient) {
        patients.updateItem(editingPatient.id, {
          ...form,
          fullName: form.fullName.trim(),
          age: ageNum,
          diagnosis: form.diagnosis.trim(),
        });
        showToast(
          "Patient Updated",
          `${form.fullName.trim()} record has been updated.`,
          "success"
        );
      } else {
        const newPatient: Patient = {
          id: generateId("PAT"),
          mrn: `MRN-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          fullName: form.fullName.trim(),
          age: ageNum,
          gender: form.gender,
          bloodGroup: form.bloodGroup,
          phone: form.phone.trim(),
          email: form.email.trim() || "not-provided@email.com",
          address: form.address.trim() || "On file",
          department: form.department,
          assignedDoctorId: form.assignedDoctorId,
          status: form.status,
          roomNumber: form.roomNumber.trim() || "OPD-01",
          admissionDate: form.admissionDate,
          diagnosis: form.diagnosis.trim(),
          insuranceProvider: form.insuranceProvider.trim() || "Self-Pay",
          emergencyContact: form.emergencyContact.trim() || "On file",
        };
        patients.addItem(newPatient);
        showToast(
          "Patient Registered",
          `${newPatient.fullName} (${newPatient.mrn}) added to directory.`,
          "success"
        );
      }

      setIsFormOpen(false);
    },
    [form, editingPatient, patients, showToast]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setDepartmentFilter("ALL");
  }, []);

  const handleExport = useCallback(() => {
    exportToCsv("patients-directory.csv", filteredPatients, [
      { key: "mrn", label: "MRN" },
      { key: "fullName", label: "Full Name" },
      { key: "age", label: "Age" },
      { key: "gender", label: "Gender" },
      { key: "bloodGroup", label: "Blood Group" },
      { key: "department", label: "Department" },
      { key: "status", label: "Status" },
      { key: "roomNumber", label: "Room" },
      { key: "diagnosis", label: "Diagnosis" },
      { key: "phone", label: "Phone" },
    ]);
    showToast("CSV Exported", "Patient directory exported to CSV.", "info");
  }, [filteredPatients, showToast]);

  const columns = useMemo<TableColumn<Patient>[]>(
    () => [
      {
        key: "fullName",
        header: "Patient",
        sortable: true,
        sortValue: (row) => row.fullName,
        render: (row) => (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-100">
              {getInitials(row.fullName)}
            </div>
            <div>
              <p className="font-semibold text-slate-900">{row.fullName}</p>
              <p className="text-xs text-slate-500 tabular-nums">
                {row.mrn} • {row.age} yrs, {row.gender} ({row.bloodGroup})
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "department",
        header: "Department & Doctor",
        sortable: true,
        sortValue: (row) => row.department,
        render: (row) => (
          <div>
            <p className="font-medium text-slate-800">{row.department}</p>
            <p className="text-xs text-slate-500">
              {doctorMap.get(row.assignedDoctorId) ?? "Unassigned"} • Room{" "}
              {row.roomNumber}
            </p>
          </div>
        ),
      },
      {
        key: "diagnosis",
        header: "Diagnosis",
        render: (row) => (
          <p className="max-w-[210px] truncate text-slate-700" title={row.diagnosis}>
            {row.diagnosis}
          </p>
        ),
      },
      {
        key: "admissionDate",
        header: "Admitted",
        sortable: true,
        sortValue: (row) => row.admissionDate,
        render: (row) => (
          <span className="text-xs text-slate-600 tabular-nums">
            {formatDate(row.admissionDate)}
          </span>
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
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setViewingPatient(row)}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-600"
              aria-label={`View ${row.fullName}`}
              title="View profile"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openEditModal(row)}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-600"
              aria-label={`Edit ${row.fullName}`}
              title="Edit patient"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeletingPatient(row)}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete ${row.fullName}`}
              title="Delete patient"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [doctorMap, openEditModal]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "ALL" ||
    departmentFilter !== "ALL";

  return (
    <div>
      <PageHeader
        title="Patients Directory"
        description="Manage inpatient admissions, outpatient charts, assigned physicians, and medical record numbers."
        badge={
          <Badge tone="blue">{patients.items.length} total records</Badge>
        }
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
          >
            <UserPlus className="h-4 w-4" />
            Add Patient
          </button>
        }
      />

      <SearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by name, MRN, diagnosis, or phone..."
        filters={[
          {
            id: "patient-status-filter",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: "All Statuses", value: "ALL" },
              { label: "Admitted", value: "Admitted" },
              { label: "Outpatient", value: "Outpatient" },
              { label: "Critical", value: "Critical" },
              { label: "Discharged", value: "Discharged" },
            ],
          },
          {
            id: "patient-dept-filter",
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
        onResetFilters={handleResetFilters}
        onExportCsv={handleExport}
        resultCount={filteredPatients.length}
        resultLabel="patients"
      />

      <DataTable
        data={filteredPatients}
        columns={columns}
        keyExtractor={(row) => row.id}
        compact={settings.value.enableCompactTables}
        emptyState={
          <EmptyState
            icon={Users}
            title="No patients match your filters"
            description="Try adjusting your search query or register a new patient record."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Register Patient
              </button>
            }
          />
        }
      />

      {/* Add / Edit Patient Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingPatient ? "Edit Patient Record" : "Register New Patient"}
        subtitle={
          editingPatient
            ? `Updating chart for ${editingPatient.mrn}`
            : "Create an inpatient or outpatient clinical chart"
        }
        size="xl"
      >
        <form onSubmit={handleSavePatient} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Full Name" htmlFor="pat-name" required>
              <input
                id="pat-name"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Jordan Rivera"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Age" htmlFor="pat-age" required>
              <input
                id="pat-age"
                type="number"
                min={0}
                max={125}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Gender" htmlFor="pat-gender">
              <select
                id="pat-gender"
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as Gender })
                }
                className={INPUT_CLASS}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </FormField>

            <FormField label="Blood Group" htmlFor="pat-blood">
              <select
                id="pat-blood"
                value={form.bloodGroup}
                onChange={(e) =>
                  setForm({ ...form, bloodGroup: e.target.value as BloodGroup })
                }
                className={INPUT_CLASS}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Phone" htmlFor="pat-phone" required>
              <input
                id="pat-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="(555) 123-4567"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Email" htmlFor="pat-email">
              <input
                id="pat-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="patient@email.com"
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Department" htmlFor="pat-dept">
              <select
                id="pat-dept"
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

            <FormField label="Assigned Doctor" htmlFor="pat-doc">
              <select
                id="pat-doc"
                value={form.assignedDoctorId}
                onChange={(e) =>
                  setForm({ ...form, assignedDoctorId: e.target.value })
                }
                className={INPUT_CLASS}
              >
                {doctors.items.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.fullName} ({doc.department})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Care Status" htmlFor="pat-status">
              <select
                id="pat-status"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as PatientStatus })
                }
                className={INPUT_CLASS}
              >
                <option value="Outpatient">Outpatient</option>
                <option value="Admitted">Admitted</option>
                <option value="Critical">Critical</option>
                <option value="Discharged">Discharged</option>
              </select>
            </FormField>

            <FormField label="Room / Ward" htmlFor="pat-room">
              <input
                id="pat-room"
                type="text"
                value={form.roomNumber}
                onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                placeholder="e.g. 304-A"
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Admission Date" htmlFor="pat-date">
              <input
                id="pat-date"
                type="date"
                value={form.admissionDate}
                onChange={(e) =>
                  setForm({ ...form, admissionDate: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Insurance Provider" htmlFor="pat-ins">
              <input
                id="pat-ins"
                type="text"
                value={form.insuranceProvider}
                onChange={(e) =>
                  setForm({ ...form, insuranceProvider: e.target.value })
                }
                placeholder="e.g. BlueCross BlueShield"
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Primary Diagnosis" htmlFor="pat-diag" required>
              <input
                id="pat-diag"
                type="text"
                value={form.diagnosis}
                onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                placeholder="e.g. Acute Bronchitis"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Emergency Contact" htmlFor="pat-emerg">
              <input
                id="pat-emerg"
                type="text"
                value={form.emergencyContact}
                onChange={(e) =>
                  setForm({ ...form, emergencyContact: e.target.value })
                }
                placeholder="Name & phone number"
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

          <FormField label="Residential Address" htmlFor="pat-addr">
            <input
              id="pat-addr"
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Street address, city, state"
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
              className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              {editingPatient ? "Save Changes" : "Register Patient"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Patient Details Modal */}
      <Modal
        isOpen={viewingPatient !== null}
        onClose={() => setViewingPatient(null)}
        title={viewingPatient?.fullName ?? "Patient Profile"}
        subtitle={
          viewingPatient
            ? `${viewingPatient.mrn} • ${viewingPatient.department}`
            : undefined
        }
        size="lg"
      >
        {viewingPatient && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                  {getInitials(viewingPatient.fullName)}
                </div>
                <div>
                  <p className="font-semibold text-slate-900">
                    {viewingPatient.fullName}
                  </p>
                  <p className="text-xs text-slate-600">
                    {viewingPatient.age} yrs • {viewingPatient.gender} • Blood{" "}
                    {viewingPatient.bloodGroup}
                  </p>
                </div>
              </div>
              <Badge tone={getStatusBadgeTone(viewingPatient.status)} dot>
                {viewingPatient.status}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Primary Diagnosis
                </p>
                <p className="mt-1 font-medium text-slate-900">
                  {viewingPatient.diagnosis}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Assigned Physician &amp; Room
                </p>
                <p className="mt-1 font-medium text-slate-900">
                  {doctorMap.get(viewingPatient.assignedDoctorId) ?? "Unassigned"}{" "}
                  • Room {viewingPatient.roomNumber}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Contact Information
                </p>
                <p className="mt-1 text-slate-800">{viewingPatient.phone}</p>
                <p className="text-xs text-slate-500">{viewingPatient.email}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Insurance &amp; Admission Date
                </p>
                <p className="mt-1 text-slate-800">
                  {viewingPatient.insuranceProvider}
                </p>
                <p className="text-xs text-slate-500">
                  Admitted {formatDate(viewingPatient.admissionDate)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Address &amp; Emergency Contact
                </p>
                <p className="mt-1 text-slate-800">{viewingPatient.address}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Emergency: {viewingPatient.emergencyContact}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  const target = viewingPatient;
                  setViewingPatient(null);
                  openEditModal(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Pencil className="h-4 w-4" />
                Edit Record
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={deletingPatient !== null}
        onClose={() => setDeletingPatient(null)}
        onConfirm={() => {
          if (deletingPatient) {
            patients.deleteItem(deletingPatient.id);
            showToast(
              "Patient Removed",
              `${deletingPatient.fullName} was removed from the directory.`,
              "warning"
            );
          }
        }}
        title="Delete Patient Record"
        description={`Are you sure you want to remove ${
          deletingPatient?.fullName ?? "this patient"
        } (${deletingPatient?.mrn ?? ""})? This action cannot be undone.`}
        confirmLabel="Delete Patient"
      />
    </div>
  );
}
