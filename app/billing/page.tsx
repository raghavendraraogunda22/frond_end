"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Eye,
  Pencil,
  Plus,
  Receipt,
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
import { StatCard } from "@/components/ui/StatCard";
import { useDebounce } from "@/hooks/useDebounce";
import type {
  Invoice,
  InvoiceItem,
  InvoiceStatus,
  PaymentMethod,
} from "@/types/hospital";
import {
  exportToCsv,
  formatCurrency,
  formatDate,
  generateId,
  getStatusBadgeTone,
} from "@/utils/formatters";

const PAYMENT_METHODS: PaymentMethod[] = [
  "Insurance",
  "Credit Card",
  "Cash",
  "Bank Transfer",
];

const INVOICE_STATUSES: InvoiceStatus[] = [
  "Paid",
  "Pending",
  "Partial",
  "Overdue",
];

interface InvoiceFormState {
  patientId: string;
  department: string;
  issueDate: string;
  dueDate: string;
  paymentMethod: PaymentMethod;
  paidAmount: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
}

export default function BillingPage() {
  const { invoices, patients, departments, settings, metrics, showToast } =
    useHospital();

  const currency = settings.value.currency;
  const taxRate = settings.value.defaultTaxRate / 100;

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 180);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [deletingInvoice, setDeletingInvoice] = useState<Invoice | null>(null);
  const [formError, setFormError] = useState("");

  const createDefaultForm = useCallback((): InvoiceFormState => {
    const today = new Date();
    const due = new Date(today);
    due.setDate(due.getDate() + 14);
    const firstPatient = patients.items[0];
    return {
      patientId: firstPatient?.id ?? "",
      department:
        firstPatient?.department ?? departments.items[0]?.name ?? "Cardiology",
      issueDate: today.toISOString().slice(0, 10),
      dueDate: due.toISOString().slice(0, 10),
      paymentMethod: "Insurance",
      paidAmount: "0",
      status: "Pending",
      items: [{ description: "Clinical Consultation & Assessment", amount: 220 }],
    };
  }, [patients.items, departments.items]);

  const [form, setForm] = useState<InvoiceFormState>(createDefaultForm);

  const filteredInvoices = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return invoices.items.filter((inv) => {
      const matchesStatus =
        statusFilter === "ALL" || inv.status === statusFilter;
      const matchesMethod =
        methodFilter === "ALL" || inv.paymentMethod === methodFilter;
      const matchesSearch =
        !term ||
        inv.invoiceNumber.toLowerCase().includes(term) ||
        inv.patientName.toLowerCase().includes(term) ||
        inv.department.toLowerCase().includes(term);

      return matchesStatus && matchesMethod && matchesSearch;
    });
  }, [invoices.items, debouncedSearch, statusFilter, methodFilter]);

  const computedTotals = useMemo(() => {
    const subtotal = form.items.reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0
    );
    const tax = Number((subtotal * taxRate).toFixed(2));
    const totalAmount = Number((subtotal + tax).toFixed(2));
    return { subtotal, tax, totalAmount };
  }, [form.items, taxRate]);

  const openCreateModal = useCallback(() => {
    setEditingInvoice(null);
    setFormError("");
    setForm(createDefaultForm());
    setIsFormOpen(true);
  }, [createDefaultForm]);

  const openEditModal = useCallback((inv: Invoice) => {
    setEditingInvoice(inv);
    setFormError("");
    setForm({
      patientId: inv.patientId,
      department: inv.department,
      issueDate: inv.issueDate,
      dueDate: inv.dueDate,
      paymentMethod: inv.paymentMethod,
      paidAmount: String(inv.paidAmount),
      status: inv.status,
      items: inv.items.map((item) => ({ ...item })),
    });
    setIsFormOpen(true);
  }, []);

  const handleMarkPaid = useCallback(
    (inv: Invoice) => {
      invoices.updateItem(inv.id, {
        paidAmount: inv.totalAmount,
        status: "Paid",
      });
      showToast(
        "Payment Recorded",
        `${inv.invoiceNumber} marked as Paid.`,
        "success"
      );
    },
    [invoices, showToast]
  );

  const handleAddLineItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { description: "", amount: 0 }],
    }));
  };

  const handleRemoveLineItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
  };

  const handleUpdateLineItem = (
    index: number,
    field: keyof InvoiceItem,
    val: string
  ) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, idx) =>
        idx === index
          ? {
              ...item,
              [field]: field === "amount" ? Math.max(0, Number(val) || 0) : val,
            }
          : item
      ),
    }));
  };

  const handleSaveInvoice = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      const validItems = form.items.filter(
        (item) => item.description.trim() !== "" && item.amount >= 0
      );
      if (!form.patientId || validItems.length === 0) {
        setFormError(
          "Please select a patient and add at least one line item with a description."
        );
        return;
      }

      const patient = patients.items.find((p) => p.id === form.patientId);
      const patientName = patient?.fullName ?? "Patient";
      const { subtotal, tax, totalAmount } = computedTotals;
      const paidAmount = Math.min(
        totalAmount,
        Math.max(0, Number(form.paidAmount) || 0)
      );

      let derivedStatus: InvoiceStatus = form.status;
      if (paidAmount >= totalAmount && totalAmount > 0) {
        derivedStatus = "Paid";
      } else if (paidAmount > 0 && paidAmount < totalAmount) {
        derivedStatus = "Partial";
      }

      if (editingInvoice) {
        invoices.updateItem(editingInvoice.id, {
          patientId: form.patientId,
          patientName,
          department: form.department,
          issueDate: form.issueDate,
          dueDate: form.dueDate,
          items: validItems,
          subtotal,
          tax,
          totalAmount,
          paidAmount,
          paymentMethod: form.paymentMethod,
          status: derivedStatus,
        });
        showToast(
          "Invoice Updated",
          `${editingInvoice.invoiceNumber} saved.`,
          "success"
        );
      } else {
        const created: Invoice = {
          id: generateId("INV"),
          invoiceNumber: `INV-2026-${Math.floor(500 + Math.random() * 499)}`,
          patientId: form.patientId,
          patientName,
          department: form.department,
          issueDate: form.issueDate,
          dueDate: form.dueDate,
          items: validItems,
          subtotal,
          tax,
          totalAmount,
          paidAmount,
          paymentMethod: form.paymentMethod,
          status: derivedStatus,
        };
        invoices.addItem(created);
        showToast(
          "Invoice Created",
          `${created.invoiceNumber} issued for ${patientName}.`,
          "success"
        );
      }

      setIsFormOpen(false);
    },
    [form, patients.items, computedTotals, editingInvoice, invoices, showToast]
  );

  const columns = useMemo<TableColumn<Invoice>[]>(
    () => [
      {
        key: "invoiceNumber",
        header: "Invoice",
        sortable: true,
        sortValue: (row) => row.invoiceNumber,
        render: (row) => (
          <div>
            <p className="font-semibold text-slate-900 tabular-nums">
              {row.invoiceNumber}
            </p>
            <p className="text-xs text-slate-500">
              Issued {formatDate(row.issueDate)}
            </p>
          </div>
        ),
      },
      {
        key: "patientName",
        header: "Patient & Unit",
        sortable: true,
        sortValue: (row) => row.patientName,
        render: (row) => (
          <div>
            <p className="font-semibold text-slate-900">{row.patientName}</p>
            <p className="text-xs text-slate-500">
              {row.department} • {row.paymentMethod}
            </p>
          </div>
        ),
      },
      {
        key: "totalAmount",
        header: "Total / Paid",
        sortable: true,
        sortValue: (row) => row.totalAmount,
        render: (row) => (
          <div>
            <p className="font-semibold text-slate-900 tabular-nums">
              {formatCurrency(row.totalAmount, currency)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              Paid: {formatCurrency(row.paidAmount, currency)}
            </p>
          </div>
        ),
      },
      {
        key: "dueDate",
        header: "Due Date",
        sortable: true,
        sortValue: (row) => row.dueDate,
        render: (row) => (
          <span className="text-xs text-slate-600 tabular-nums">
            {formatDate(row.dueDate)}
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
            {row.status !== "Paid" && (
              <button
                type="button"
                onClick={() => handleMarkPaid(row)}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Paid
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewingInvoice(row)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
              aria-label={`View invoice ${row.invoiceNumber}`}
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openEditModal(row)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
              aria-label={`Edit invoice ${row.invoiceNumber}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeletingInvoice(row)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete invoice ${row.invoiceNumber}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [currency, handleMarkPaid, openEditModal]
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "ALL" ||
    methodFilter !== "ALL";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Invoices"
        description="Track patient invoices, insurance claims, itemized charges, and outstanding balances."
        badge={<Badge tone="blue">{invoices.items.length} invoices</Badge>}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Create Invoice
          </button>
        }
      />

      {/* Financial Summary KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Billed"
          value={formatCurrency(metrics.totalBilled, currency)}
          subtitle="Across all departments"
          icon={Receipt}
          accent="blue"
        />
        <StatCard
          title="Collected Revenue"
          value={formatCurrency(metrics.collectedRevenue, currency)}
          subtitle="Settled payments"
          icon={DollarSign}
          accent="emerald"
        />
        <StatCard
          title="Outstanding Balance"
          value={formatCurrency(metrics.outstandingBalance, currency)}
          subtitle="Pending & partial claims"
          icon={CreditCard}
          accent="amber"
        />
        <StatCard
          title="Overdue Invoices"
          value={metrics.overdueInvoices}
          subtitle="Requires follow-up"
          icon={AlertCircle}
          accent="rose"
        />
      </section>

      <SearchFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search invoice #, patient name, or department..."
        filters={[
          {
            id: "inv-status-filter",
            label: "Status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: "All Statuses", value: "ALL" },
              ...INVOICE_STATUSES.map((s) => ({ label: s, value: s })),
            ],
          },
          {
            id: "inv-method-filter",
            label: "Method",
            value: methodFilter,
            onChange: setMethodFilter,
            options: [
              { label: "All Payment Methods", value: "ALL" },
              ...PAYMENT_METHODS.map((m) => ({ label: m, value: m })),
            ],
          },
        ]}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setSearchQuery("");
          setStatusFilter("ALL");
          setMethodFilter("ALL");
        }}
        onExportCsv={() => {
          exportToCsv("hospital-billing.csv", filteredInvoices, [
            { key: "invoiceNumber", label: "Invoice #" },
            { key: "patientName", label: "Patient" },
            { key: "department", label: "Department" },
            { key: "issueDate", label: "Issue Date" },
            { key: "dueDate", label: "Due Date" },
            { key: "totalAmount", label: "Total" },
            { key: "paidAmount", label: "Paid" },
            { key: "paymentMethod", label: "Method" },
            { key: "status", label: "Status" },
          ]);
          showToast("CSV Exported", "Billing ledger exported.", "info");
        }}
        resultCount={filteredInvoices.length}
        resultLabel="invoices"
      />

      <DataTable
        data={filteredInvoices}
        columns={columns}
        keyExtractor={(row) => row.id}
        compact={settings.value.enableCompactTables}
        emptyState={
          <EmptyState
            icon={Receipt}
            title="No invoices found"
            description="Adjust your search criteria or generate a new patient invoice."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Create Invoice
              </button>
            }
          />
        }
      />

      {/* Create / Edit Invoice Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={
          editingInvoice
            ? `Edit ${editingInvoice.invoiceNumber}`
            : "Create Patient Invoice"
        }
        subtitle={`Tax rate applied: ${settings.value.defaultTaxRate}% (configured in Settings)`}
        size="xl"
      >
        <form onSubmit={handleSaveInvoice} className="space-y-5">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Patient" htmlFor="inv-pat" required>
              <select
                id="inv-pat"
                value={form.patientId}
                onChange={(e) => {
                  const pat = patients.items.find(
                    (p) => p.id === e.target.value
                  );
                  setForm({
                    ...form,
                    patientId: e.target.value,
                    department: pat?.department ?? form.department,
                  });
                }}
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

            <FormField label="Department" htmlFor="inv-dept">
              <select
                id="inv-dept"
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

            <FormField label="Payment Method" htmlFor="inv-method">
              <select
                id="inv-method"
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentMethod: e.target.value as PaymentMethod,
                  })
                }
                className={INPUT_CLASS}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Issue Date" htmlFor="inv-issue">
              <input
                id="inv-issue"
                type="date"
                value={form.issueDate}
                onChange={(e) =>
                  setForm({ ...form, issueDate: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Due Date" htmlFor="inv-due">
              <input
                id="inv-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </FormField>

            <FormField label="Amount Paid" htmlFor="inv-paid">
              <input
                id="inv-paid"
                type="number"
                min={0}
                step="0.01"
                value={form.paidAmount}
                onChange={(e) =>
                  setForm({ ...form, paidAmount: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </FormField>
          </div>

          {/* Line Items */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">
                Itemized Charges
              </h3>
              <button
                type="button"
                onClick={handleAddLineItem}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Line Item
              </button>
            </div>

            <div className="space-y-2.5">
              {form.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-2 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      handleUpdateLineItem(idx, "description", e.target.value)
                    }
                    placeholder="Service or procedure description"
                    className={`${INPUT_CLASS} flex-1 bg-white`}
                    required
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={item.amount}
                      onChange={(e) =>
                        handleUpdateLineItem(idx, "amount", e.target.value)
                      }
                      className={`${INPUT_CLASS} w-32 bg-white tabular-nums`}
                      required
                    />
                    {form.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLineItem(idx)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Remove line item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-col items-end gap-1 border-t border-slate-200 pt-3 text-xs text-slate-600">
              <p>
                Subtotal:{" "}
                <strong className="text-slate-900 tabular-nums">
                  {formatCurrency(computedTotals.subtotal, currency)}
                </strong>
              </p>
              <p>
                Tax ({settings.value.defaultTaxRate}%):{" "}
                <strong className="text-slate-900 tabular-nums">
                  {formatCurrency(computedTotals.tax, currency)}
                </strong>
              </p>
              <p className="text-sm font-bold text-blue-700 tabular-nums">
                Total: {formatCurrency(computedTotals.totalAmount, currency)}
              </p>
            </div>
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
              {editingInvoice ? "Save Invoice" : "Issue Invoice"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Invoice Receipt Modal */}
      <Modal
        isOpen={viewingInvoice !== null}
        onClose={() => setViewingInvoice(null)}
        title={viewingInvoice?.invoiceNumber ?? "Invoice"}
        subtitle={
          viewingInvoice
            ? `${viewingInvoice.patientName} • ${viewingInvoice.department}`
            : undefined
        }
        size="md"
      >
        {viewingInvoice && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 text-xs">
              <div>
                <p className="text-slate-500">Issued / Due</p>
                <p className="font-semibold text-slate-900">
                  {formatDate(viewingInvoice.issueDate)} —{" "}
                  {formatDate(viewingInvoice.dueDate)}
                </p>
              </div>
              <Badge tone={getStatusBadgeTone(viewingInvoice.status)} dot>
                {viewingInvoice.status}
              </Badge>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {viewingInvoice.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <span className="text-slate-700">{item.description}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(item.amount, currency)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 rounded-xl bg-blue-50/70 p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatCurrency(viewingInvoice.subtotal, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax</span>
                <span className="tabular-nums">
                  {formatCurrency(viewingInvoice.tax, currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-blue-100 pt-2 font-bold text-slate-900">
                <span>Total Amount</span>
                <span className="tabular-nums">
                  {formatCurrency(viewingInvoice.totalAmount, currency)}
                </span>
              </div>
              <div className="flex justify-between text-xs font-medium text-emerald-700">
                <span>Amount Paid ({viewingInvoice.paymentMethod})</span>
                <span className="tabular-nums">
                  {formatCurrency(viewingInvoice.paidAmount, currency)}
                </span>
              </div>
            </div>

            {viewingInvoice.status !== "Paid" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    handleMarkPaid(viewingInvoice);
                    setViewingInvoice(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Fully Paid
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={deletingInvoice !== null}
        onClose={() => setDeletingInvoice(null)}
        onConfirm={() => {
          if (deletingInvoice) {
            invoices.deleteItem(deletingInvoice.id);
            showToast(
              "Invoice Deleted",
              `${deletingInvoice.invoiceNumber} removed.`,
              "warning"
            );
          }
        }}
        title="Delete Invoice"
        description={`Delete invoice ${
          deletingInvoice?.invoiceNumber ?? ""
        } for ${deletingInvoice?.patientName ?? "this patient"}?`}
        confirmLabel="Delete Invoice"
      />
    </div>
  );
}
