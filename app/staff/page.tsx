"use client";

import React, { useCallback, useMemo, useState } from "react";
import { Pencil, Plus, Trash2, UserCog } from "lucide-react";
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
  StaffMember,
  StaffRole,
  StaffShift,
  StaffStatus,
} from "@/types/hospital";
import {
  exportToCsv,
  formatDate,
  generateId,
  getInitials,
  getStatusBadgeTone,
} from "@/utils/formatters";

const STAFF_ROLES: StaffRole[] = [
  "Registered Nurse",
  "Head Nurse",
  "Lab Technician",
  "Pharmacist",
  "Radiologist",
  "Receptionist",
  "Paramedic",
];

const STAFF_SHIFTS: StaffShift[] = [
  "Morning (07:00-15:00)",
  "Evening (15:00-23:00)",
  "Night (23:00-07:00)",
];

const STAFF_STATUSES: StaffStatus[] = [
  "On Duty",
  "On Break",
  "Off Duty",
  "On Leave",
];

interface StaffFormState {
  fullName: string;
  role: StaffRole;
  department: string;
  shift: StaffShift;
  status: StaffStatus;
  phone: string;
  email: string;
  hireDate: string;
}

export default function StaffPage() {
  const { staff, departments, settings, showToast } = useHospital();

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 180);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [shiftFilter, setShiftFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [deletingMember, setDeletingMember] = useState<StaffMember | null>(null);
  const [formError, setFormError] = useState("");

  const defaultDept = departments.items[0]?.name ?? "Cardiology";

  const [form, setForm] = useState<StaffFormState>({
    fullName: "",
    role: "Registered Nurse",
    department: defaultDept,
    shift: "Morning (07:00-15:00)",
    status: "On Duty",
    phone: "",
    email: "",
    hireDate: new Date().toISOString().slice(0, 10),
  });

  const filteredStaff = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return staff.items.filter((member) => {
      const matchesRole = roleFilter === "ALL" || member.role === roleFilter;
      const matchesShift = shiftFilter === "ALL" || member.shift === shiftFilter;
      const matchesStatus =
        statusFilter === "ALL" || member.status === statusFilter;
      const matchesSearch =
        !term ||
        member.fullName.toLowerCase().includes(term) ||
        member.staffId.toLowerCase().includes(term) ||
        member.department.toLowerCase().includes(term) ||
        member.role.toLowerCase().includes(term);

      return matchesRole && matchesShift && matchesStatus && matchesSearch;
    });
  }, [staff.items, debouncedSearch, roleFilter, shiftFilter, statusFilter]);

  const openCreateModal = useCallback(() => {
    setEditingMember(null);
    setFormError("");
    setForm({
      fullName: "",
      role: "Registered Nurse",
      department: defaultDept,
      shift: "Morning (07:00-15:00)",
      status: "On Duty",
      phone: "",
      email: "",
      hireDate: new Date().toISOString().slice(0, 10),
    });
    setIsFormOpen(true);
  }, [defaultDept]);

  const openEditModal = useCallback((member: StaffMember) => {
    setEditingMember(member);
    setFormError("");
    setForm({
      fullName: member.fullName,
      role: member.role,
      department: member.department,
      shift: member.shift,
      status: member.status,
      phone: member.phone,
      email: member.email,
      hireDate: member.hireDate,
    });
    setIsFormOpen(true);
  }, []);

  const handleCycleStatus = useCallback(
    (member: StaffMember) => {
      const idx = STAFF_STATUSES.indexOf(member.status);
      const next = STAFF_STATUSES[(idx + 1) % STAFF_STATUSES.length];
      staff.updateItem(member.id, { status: next });
      showToast(
        "Shift Status Updated",
        `${member.fullName} is now ${next}.`,
        "info"
      );
    },
    [staff, showToast]
  );

  const handleSaveStaff = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (!form.fullName.trim() || !form.email.trim()) {
        setFormError("Please enter staff member full name and email.");
        return;
      }

      if (editingMember) {
        staff.updateItem(editingMember.id, {
          ...form,
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        });
        showToast(
          "Staff Updated",
          `${form.fullName.trim()} profile updated.`,
          "success"
        );
      } else {
        const created: StaffMember = {
          id: generateId("STF"),
          staffId: `STF-${Math.floor(2100 + Math.random() * 7800)}`,
          fullName: form.fullName.trim(),
          role: form.role,
          department: form.department,
          shift: form.shift,
          status: form.status,
          phone: form.phone.trim() || "(555) 510-0000",
          email: form.email.trim(),
          hireDate: form.hireDate,
        };
        staff.addItem(created);
        showToast(
          "Staff Added",
          `${created.fullName} (${created.role}) added to roster.`,
          "success"
        );
      }

      setIsFormOpen(false);
    },
    [form, editingMember, staff, showToast]
  );

  const columns = useMemo<TableColumn<StaffMember>[]>(
    () => [
      {
        key: "fullName",
        header: "Staff Member",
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
                {row.staffId} • {row.email}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "role",
        header: "Role & Unit",
        sortable: true,
        sortValue: (row) => row.role,
        render: (row) => (
          <div>
            <p className="font-medium text-slate-800">{row.role}</p>
            <p className="text-xs text-slate-500">{row.department}</p>
          </div>
        ),
      },
      {
        key: "shift",
        header: "Shift Schedule",
        sortable: true,
        sortValue: (row) => row.shift,
        render: (row) => (
          <div>
            <p className="text-xs font-medium text-slate-700">{row.shift}</p>
            <p className="text-[11px] text-slate-400">
              Joined {formatDate(row.hireDate)}
            </p>
          </div>
        ),
      },
      {
        key: "phone",
        header: "Contact",
        render: (row) => (
          <span className="text-xs text-slate-600 tabular-nums">{row.phone}</span>
        ),
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        sortValue: (row) => row.status,
        render: (row) => (
          <button
            type="button"
            onClick={() => handleCycleStatus(row)}
            title="Click to cycle shift status"
          >
            <Badge tone={getStatusBadgeTone(row.status)} dot>
              {row.status}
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
              onClick={() => setDeletingMember(row)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete ${row.fullName}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [handleCycleStatus, openEditModal]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    roleFilter !== "ALL" ||
    shiftFilter !== "ALL" ||
    statusFilter !== "ALL";

  return (
    <div>
      <PageHeader
        title="Staff & Shift Roster"
        description="Manage nurses, technicians, pharmacists, and clinical support personnel across shifts."
        badge={<Badge tone="blue">{staff.items.length} team members</Badge>}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Staff Member
          </button>
        }
      />

      <SearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search name, staff ID, role, or department..."
        filters={[
          {
            id: "staff-role-filter",
            label: "Role",
            value: roleFilter,
            onChange: setRoleFilter,
            options: [
              { label: "All Roles", value: "ALL" },
              ...STAFF_ROLES.map((r) => ({ label: r, value: r })),
            ],
          },
          {
            id: "staff-shift-filter",
            label: "Shift",
            value: shiftFilter,
            onChange: setShiftFilter,
            options: [
              { label: "All Shifts", value: "ALL" },
              ...STAFF_SHIFTS.map((s) => ({ label: s, value: s })),
            ],
          },
          {
            id: "staff-status-filter",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: "All Statuses", value: "ALL" },
              ...STAFF_STATUSES.map((s) => ({ label: s, value: s })),
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setSearchQuery("");
          setRoleFilter("ALL");
          setShiftFilter("ALL");
          setStatusFilter("ALL");
        }}
        onExportCsv={() => {
          exportToCsv("staff-roster.csv", filteredStaff, [
            { key: "staffId", label: "Staff ID" },
            { key: "fullName", label: "Full Name" },
            { key: "role", label: "Role" },
            { key: "department", label: "Department" },
            { key: "shift", label: "Shift" },
            { key: "status", label: "Status" },
            { key: "phone", label: "Phone" },
          ]);
          showToast("CSV Exported", "Staff roster downloaded.", "info");
        }}
        resultCount={filteredStaff.length}
        resultLabel="staff"
      />

      <DataTable
        data={filteredStaff}
        columns={columns}
        keyExtractor={(row) => row.id}
        compact={settings.value.enableCompactTables}
        emptyState={
          <EmptyState
            icon={UserCog}
            title="No staff members found"
            description="Adjust your search or add a new clinical support staff member."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Add Staff Member
              </button>
            }
          />
        }
      />

      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingMember ? "Edit Staff Member" : "Add Staff Member"}
        subtitle="Assign role, department, and shift coverage"
        size="lg"
      >
        <form onSubmit={handleSaveStaff} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="stf-name" required>
              <input
                id="stf-name"
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Morgan Taylor"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Role" htmlFor="stf-role">
              <select
                id="stf-role"
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as StaffRole })
                }
                className={INPUT_CLASS}
              >
                {STAFF_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Department" htmlFor="stf-dept">
              <select
                id="stf-dept"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                className={INPUT_CLASS}
              >
                {departments.items.map((dept) => (
                  <option key={dept.id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Shift" htmlFor="stf-shift">
              <select
                id="stf-shift"
                value={form.shift}
                onChange={(e) =>
                  setForm({ ...form, shift: e.target.value as StaffShift })
                }
                className={INPUT_CLASS}
              >
                {STAFF_SHIFTS.map((shift) => (
                  <option key={shift} value={shift}>
                    {shift}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Duty Status" htmlFor="stf-status">
              <select
                id="stf-status"
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as StaffStatus })
                }
                className={INPUT_CLASS}
              >
                {STAFF_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Email" htmlFor="stf-email" required>
              <input
                id="stf-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="staff@medcare.org"
                className={INPUT_CLASS}
                required
              />
            </FormField>

            <FormField label="Phone" htmlFor="stf-phone">
              <input
                id="stf-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="(555) 510-1200"
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Hire Date" htmlFor="stf-hire">
              <input
                id="stf-hire"
                type="date"
                value={form.hireDate}
                onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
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
              {editingMember ? "Save Changes" : "Add Staff"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deletingMember !== null}
        onClose={() => setDeletingMember(null)}
        onConfirm={() => {
          if (deletingMember) {
            staff.deleteItem(deletingMember.id);
            showToast(
              "Staff Removed",
              `${deletingMember.fullName} removed from staff roster.`,
              "warning"
            );
          }
        }}
        title="Remove Staff Member"
        description={`Remove ${
          deletingMember?.fullName ?? "this staff member"
        } (${deletingMember?.role ?? ""}) from the roster?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
