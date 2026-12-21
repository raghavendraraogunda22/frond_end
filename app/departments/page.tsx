"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  BedDouble,
  Building2,
  Minus,
  Pencil,
  Phone,
  Plus,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import { useHospital } from "@/components/HospitalProvider";
import { FormField, INPUT_CLASS } from "@/components/forms/FormField";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { SearchFilterBar } from "@/components/ui/SearchFilterBar";
import { useDebounce } from "@/hooks/useDebounce";
import type { Department, DepartmentStatus } from "@/types/hospital";
import { generateId, getStatusBadgeTone } from "@/utils/formatters";

interface DepartmentFormState {
  name: string;
  code: string;
  headDoctorName: string;
  floor: string;
  totalBeds: string;
  occupiedBeds: string;
  doctorsCount: string;
  nursesCount: string;
  status: DepartmentStatus;
  description: string;
  phoneExt: string;
}

const EMPTY_DEPT_FORM: DepartmentFormState = {
  name: "",
  code: "",
  headDoctorName: "",
  floor: "",
  totalBeds: "24",
  occupiedBeds: "10",
  doctorsCount: "5",
  nursesCount: "12",
  status: "Active",
  description: "",
  phoneExt: "",
};

export default function DepartmentsPage() {
  const { departments, doctors, showToast } = useHospital();

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 180);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deletingDept, setDeletingDept] = useState<Department | null>(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState<DepartmentFormState>(EMPTY_DEPT_FORM);

  const filteredDepartments = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return departments.items.filter((dept) => {
      const matchesStatus =
        statusFilter === "ALL" || dept.status === statusFilter;
      const matchesSearch =
        !term ||
        dept.name.toLowerCase().includes(term) ||
        dept.code.toLowerCase().includes(term) ||
        dept.headDoctorName.toLowerCase().includes(term) ||
        dept.floor.toLowerCase().includes(term);

      return matchesStatus && matchesSearch;
    });
  }, [departments.items, debouncedSearch, statusFilter]);

  const openCreateModal = useCallback(() => {
    setEditingDept(null);
    setFormError("");
    setForm({
      ...EMPTY_DEPT_FORM,
      headDoctorName: doctors.items[0]?.fullName ?? "Dr. Elena Vance",
    });
    setIsFormOpen(true);
  }, [doctors.items]);

  const openEditModal = useCallback((dept: Department) => {
    setEditingDept(dept);
    setFormError("");
    setForm({
      name: dept.name,
      code: dept.code,
      headDoctorName: dept.headDoctorName,
      floor: dept.floor,
      totalBeds: String(dept.totalBeds),
      occupiedBeds: String(dept.occupiedBeds),
      doctorsCount: String(dept.doctorsCount),
      nursesCount: String(dept.nursesCount),
      status: dept.status,
      description: dept.description,
      phoneExt: dept.phoneExt,
    });
    setIsFormOpen(true);
  }, []);

  const handleAdjustBeds = useCallback(
    (dept: Department, delta: number) => {
      const nextOccupied = Math.min(
        dept.totalBeds,
        Math.max(0, dept.occupiedBeds + delta)
      );
      if (nextOccupied === dept.occupiedBeds) return;
      const ratio = dept.totalBeds > 0 ? nextOccupied / dept.totalBeds : 0;
      const nextStatus: DepartmentStatus =
        dept.status === "Maintenance"
          ? "Maintenance"
          : ratio >= 0.8
          ? "High Capacity"
          : "Active";
      departments.updateItem(dept.id, {
        occupiedBeds: nextOccupied,
        status: nextStatus,
      });
    },
    [departments]
  );

  const handleSaveDepartment = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (!form.name.trim() || !form.code.trim() || !form.headDoctorName.trim()) {
        setFormError("Department name, code, and department head are required.");
        return;
      }

      const totalBeds = Math.max(1, Number(form.totalBeds) || 1);
      const occupiedBeds = Math.min(
        totalBeds,
        Math.max(0, Number(form.occupiedBeds) || 0)
      );
      const doctorsCount = Math.max(0, Number(form.doctorsCount) || 0);
      const nursesCount = Math.max(0, Number(form.nursesCount) || 0);

      if (editingDept) {
        departments.updateItem(editingDept.id, {
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          headDoctorName: form.headDoctorName.trim(),
          floor: form.floor.trim() || "Main Building",
          totalBeds,
          occupiedBeds,
          doctorsCount,
          nursesCount,
          status: form.status,
          description: form.description.trim(),
          phoneExt: form.phoneExt.trim() || "1000",
        });
        showToast(
          "Department Updated",
          `${form.name.trim()} details saved.`,
          "success"
        );
      } else {
        const created: Department = {
          id: generateId("DEPT"),
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          headDoctorName: form.headDoctorName.trim(),
          floor: form.floor.trim() || "2nd Floor",
          totalBeds,
          occupiedBeds,
          doctorsCount,
          nursesCount,
          status: form.status,
          description:
            form.description.trim() ||
            "Specialized clinical care and inpatient ward services.",
          phoneExt: form.phoneExt.trim() || "2100",
        };
        departments.addItem(created);
        showToast(
          "Department Created",
          `${created.name} unit added to hospital directory.`,
          "success"
        );
      }

      setIsFormOpen(false);
    },
    [form, editingDept, departments, showToast]
  );

  const hasActiveFilters = searchQuery.trim() !== "" || statusFilter !== "ALL";

  return (
    <div>
      <PageHeader
        title="Clinical Departments"
        description="Monitor ward bed capacity, medical leadership, and staffing allocations across hospital units."
        badge={<Badge tone="blue">{departments.items.length} units</Badge>}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Department
          </button>
        }
      />

      <SearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search unit name, code, floor, or head physician..."
        filters={[
          {
            id: "dept-status-filter",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: "All Statuses", value: "ALL" },
              { label: "Active", value: "Active" },
              { label: "High Capacity", value: "High Capacity" },
              { label: "Maintenance", value: "Maintenance" },
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setSearchQuery("");
          setStatusFilter("ALL");
        }}
        resultCount={filteredDepartments.length}
        resultLabel="departments"
      />

      {filteredDepartments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments found"
          description="No clinical units match your current filter."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Department
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredDepartments.map((dept) => {
            const pct =
              dept.totalBeds > 0
                ? Math.round((dept.occupiedBeds / dept.totalBeds) * 100)
                : 0;
            const barColor =
              pct >= 85
                ? "bg-amber-500"
                : pct >= 70
                ? "bg-blue-600"
                : "bg-emerald-500";

            return (
              <div
                key={dept.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:border-blue-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 ring-1 ring-blue-100">
                          {dept.code}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">
                          {dept.name}
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {dept.floor} • Head:{" "}
                        <span className="font-semibold text-slate-700">
                          {dept.headDoctorName}
                        </span>
                      </p>
                    </div>
                    <Badge tone={getStatusBadgeTone(dept.status)} dot>
                      {dept.status}
                    </Badge>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-600">
                    {dept.description}
                  </p>

                  {/* Bed Occupancy Bar & Controls */}
                  <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                        <BedDouble className="h-4 w-4 text-blue-600" />
                        Ward Beds
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAdjustBeds(dept, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          aria-label={`Discharge 1 bed in ${dept.name}`}
                          title="Free 1 bed"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {dept.occupiedBeds}/{dept.totalBeds} ({pct}%)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustBeds(dept, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                          aria-label={`Admit 1 bed in ${dept.name}`}
                          title="Occupy 1 bed"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Stethoscope className="h-3.5 w-3.5 text-blue-600" />
                      <strong className="text-slate-800">
                        {dept.doctorsCount}
                      </strong>{" "}
                      MDs
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-blue-600" />
                      <strong className="text-slate-800">
                        {dept.nursesCount}
                      </strong>{" "}
                      RNs
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      ext. {dept.phoneExt}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(dept)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                      aria-label={`Edit ${dept.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingDept(dept)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${dept.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingDept ? "Edit Department" : "Add Clinical Department"}
        subtitle="Configure capacity, leadership, and extension details"
        size="lg"
      >
        <form onSubmit={handleSaveDepartment} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Department Name" htmlFor="dept-name" required>
              <input
                id="dept-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Pulmonology"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Unit Code" htmlFor="dept-code" required>
              <input
                id="dept-code"
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. PULM"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Head Physician" htmlFor="dept-head" required>
              <input
                id="dept-head"
                type="text"
                value={form.headDoctorName}
                onChange={(e) =>
                  setForm({ ...form, headDoctorName: e.target.value })
                }
                placeholder="Dr. Name"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Floor / Wing" htmlFor="dept-floor">
              <input
                id="dept-floor"
                type="text"
                value={form.floor}
                onChange={(e) => setForm({ ...form, floor: e.target.value })}
                placeholder="e.g. 4th Floor, West Wing"
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Total Beds" htmlFor="dept-total-beds">
              <input
                id="dept-total-beds"
                type="number"
                min={1}
                value={form.totalBeds}
                onChange={(e) =>
                  setForm({ ...form, totalBeds: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Occupied Beds" htmlFor="dept-occ-beds">
              <input
                id="dept-occ-beds"
                type="number"
                min={0}
                value={form.occupiedBeds}
                onChange={(e) =>
                  setForm({ ...form, occupiedBeds: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Doctors Count" htmlFor="dept-docs">
              <input
                id="dept-docs"
                type="number"
                min={0}
                value={form.doctorsCount}
                onChange={(e) =>
                  setForm({ ...form, doctorsCount: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Nurses Count" htmlFor="dept-nurses">
              <input
                id="dept-nurses"
                type="number"
                min={0}
                value={form.nursesCount}
                onChange={(e) =>
                  setForm({ ...form, nursesCount: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Status" htmlFor="dept-status">
              <select
                id="dept-status"
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as DepartmentStatus,
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="Active">Active</option>
                <option value="High Capacity">High Capacity</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </FormField>

            <FormField label="Phone Extension" htmlFor="dept-ext">
              <input
                id="dept-ext"
                type="text"
                value={form.phoneExt}
                onChange={(e) => setForm({ ...form, phoneExt: e.target.value })}
                placeholder="e.g. 4200"
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

          <FormField label="Description" htmlFor="dept-desc">
            <textarea
              id="dept-desc"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Clinical capabilities and services..."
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
              {editingDept ? "Save Department" : "Create Department"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deletingDept !== null}
        onClose={() => setDeletingDept(null)}
        onConfirm={() => {
          if (deletingDept) {
            departments.deleteItem(deletingDept.id);
            showToast(
              "Department Removed",
              `${deletingDept.name} removed from directory.`,
              "warning"
            );
          }
        }}
        title="Delete Department"
        description={`Remove ${
          deletingDept?.name ?? "this department"
        } from the clinical directory?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
