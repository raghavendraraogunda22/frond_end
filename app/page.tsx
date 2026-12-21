"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BedDouble,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Plus,
  Stethoscope,
  UserPlus,
  Users,
} from "lucide-react";
import { useHospital } from "@/components/HospitalProvider";
import { PatientFlowChart } from "@/components/dashboard/PatientFlowChart";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import {
  formatCurrency,
  formatDate,
  getInitials,
  getStatusBadgeTone,
} from "@/utils/formatters";

export default function DashboardPage() {
  const {
    patients,
    doctors,
    appointments,
    departments,
    invoices,
    settings,
    metrics,
    showToast,
  } = useHospital();

  const currency = settings.value.currency;

  const upcomingAppointments = useMemo(() => {
    return appointments.items
      .filter((apt) => apt.status !== "Cancelled" && apt.status !== "Completed")
      .slice(0, 5);
  }, [appointments.items]);

  const recentPatients = useMemo(() => {
    return patients.items.slice(0, 5);
  }, [patients.items]);

  const doctorMap = useMemo(() => {
    return new Map(doctors.items.map((d) => [d.id, d.fullName]));
  }, [doctors.items]);

  const handleQuickAppointmentStatus = (
    id: string,
    patientName: string,
    nextStatus: "Checked In" | "Completed"
  ) => {
    appointments.updateItem(id, { status: nextStatus });
    showToast(
      `Appointment ${nextStatus}`,
      `${patientName} marked as ${nextStatus}.`,
      "success"
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hospital Operations Dashboard"
        description={`${settings.value.hospitalName} • Real-time clinical census, appointments & revenue`}
        badge={
          <Badge tone="blue" dot>
            {metrics.criticalPatients > 0
              ? `${metrics.criticalPatients} Critical Alert`
              : "All Wards Stable"}
          </Badge>
        }
        actions={
          <>
            <Link
              href="/patients?action=new"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:border-blue-200 hover:bg-blue-50/40 hover:text-blue-700"
            >
              <UserPlus className="h-4 w-4 text-blue-600" />
              Register Patient
            </Link>
            <Link
              href="/appointments?action=new"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Book Appointment
            </Link>
          </>
        }
      />

      {/* Primary KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Patients"
          value={metrics.totalPatients}
          subtitle={`${metrics.admittedPatients} currently admitted`}
          trend={`${metrics.criticalPatients} critical`}
          trendPositive={metrics.criticalPatients === 0}
          icon={Users}
          accent="blue"
          href="/patients"
        />
        <StatCard
          title="Doctors On Roster"
          value={`${metrics.availableDoctors}/${metrics.totalDoctors}`}
          subtitle="Available for consultation"
          trend="Active clinical shifts"
          icon={Stethoscope}
          accent="indigo"
          href="/doctors"
        />
        <StatCard
          title="Active Appointments"
          value={metrics.scheduledAppointments}
          subtitle={`${metrics.totalAppointments} total logged`}
          trend="Queue on schedule"
          icon={CalendarClock}
          accent="emerald"
          href="/appointments"
        />
        <StatCard
          title="Collected Revenue"
          value={formatCurrency(metrics.collectedRevenue, currency)}
          subtitle={`${formatCurrency(
            metrics.outstandingBalance,
            currency
          )} outstanding`}
          trend={`${invoices.items.length} invoices`}
          icon={CreditCard}
          accent="amber"
          href="/billing"
        />
      </section>

      {/* Middle Analytics & Department Capacity */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <PatientFlowChart />
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Department Bed Capacity
              </h2>
              <p className="text-xs text-slate-500">
                {metrics.occupiedBeds} / {metrics.totalBeds} hospital beds
                occupied ({metrics.bedOccupancyRate}%)
              </p>
            </div>
            <Link
              href="/departments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 space-y-4">
            {departments.items.slice(0, 6).map((dept) => {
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
                <div key={dept.id}>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">
                        {dept.name}
                      </span>
                      <Badge tone={getStatusBadgeTone(dept.status)}>
                        {dept.status}
                      </Badge>
                    </div>
                    <span className="font-medium text-slate-600 tabular-nums">
                      {dept.occupiedBeds}/{dept.totalBeds} beds ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Tables: Upcoming Appointments & Recent Patients */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Appointments Queue */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Upcoming Appointments
                </h2>
                <p className="text-xs text-slate-500">
                  Quick check-in &amp; completion controls
                </p>
              </div>
            </div>
            <Link
              href="/appointments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Schedule <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {upcomingAppointments.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No pending appointments in queue.
              </p>
            ) : (
              upcomingAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {apt.patientName}
                      </p>
                      <Badge tone={getStatusBadgeTone(apt.status)} dot>
                        {apt.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {apt.doctorName} • {apt.department} •{" "}
                      <span className="font-medium text-slate-700">
                        {formatDate(apt.date)} at {apt.time}
                      </span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {apt.status === "Scheduled" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickAppointmentStatus(
                            apt.id,
                            apt.patientName,
                            "Checked In"
                          )
                        }
                        className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                      >
                        Check In
                      </button>
                    )}
                    {(apt.status === "Checked In" ||
                      apt.status === "In Progress") && (
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickAppointmentStatus(
                            apt.id,
                            apt.patientName,
                            "Completed"
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Patients */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Patient Admissions
                </h2>
                <p className="text-xs text-slate-500">
                  Latest clinical registrations &amp; ward assignments
                </p>
              </div>
            </div>
            <Link
              href="/patients"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Directory <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentPatients.map((patient) => (
              <div
                key={patient.id}
                className="flex items-center justify-between gap-3 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-100">
                    {getInitials(patient.fullName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {patient.fullName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {patient.department} • Room {patient.roomNumber} •{" "}
                      {doctorMap.get(patient.assignedDoctorId) ?? "Unassigned"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge tone={getStatusBadgeTone(patient.status)} dot>
                    {patient.status}
                  </Badge>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {patient.mrn}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Operational Pulse Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/staff"
          className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-all hover:border-blue-200 hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Support &amp; Nursing Staff
              </p>
              <p className="text-sm font-bold text-slate-900">
                {metrics.onDutyStaff} of {metrics.totalStaff} on active duty
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          href="/departments"
          className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-all hover:border-blue-200 hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <BedDouble className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Available Inpatient Beds
              </p>
              <p className="text-sm font-bold text-slate-900">
                {metrics.totalBeds - metrics.occupiedBeds} beds ready across{" "}
                {metrics.totalDepartments} units
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>

        <Link
          href="/billing"
          className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-all hover:border-blue-200 hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Billing Attention
              </p>
              <p className="text-sm font-bold text-slate-900">
                {metrics.overdueInvoices} overdue invoice
                {metrics.overdueInvoices === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </section>
    </div>
  );
}
