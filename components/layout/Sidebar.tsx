"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarClock,
  HeartPulse,
  LayoutDashboard,
  PhoneCall,
  Receipt,
  Settings,
  Stethoscope,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useHospital } from "@/components/HospitalProvider";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/doctors", label: "Doctors", icon: Stethoscope },
  { href: "/appointments", label: "Appointments", icon: CalendarClock },
  { href: "/departments", label: "Departments", icon: Building2 },
  { href: "/staff", label: "Staff", icon: UserCog },
  { href: "/billing", label: "Billing", icon: Receipt },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { metrics, settings } = useHospital();

  const badgeCountForPath = (href: string): number | null => {
    switch (href) {
      case "/patients":
        return metrics.totalPatients;
      case "/doctors":
        return metrics.totalDoctors;
      case "/appointments":
        return metrics.scheduledAppointments;
      case "/billing":
        return metrics.overdueInvoices > 0 ? metrics.overdueInvoices : null;
      default:
        return null;
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-3 focus:outline-none"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/25">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-slate-900">
                {settings.value.hospitalName}
              </p>
              <p className="truncate text-[11px] font-medium text-blue-600">
                Clinical Operations
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 px-3 py-5" aria-label="Primary Navigation">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Hospital Modules
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const count = badgeCountForPath(item.href);
            const isAlertBadge =
              item.href === "/billing" && metrics.overdueInvoices > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-blue-50 text-blue-700 shadow-2xs ring-1 ring-blue-100"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] transition-colors ${
                      isActive
                        ? "text-blue-600"
                        : "text-slate-400 group-hover:text-slate-600"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {count !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isAlertBadge
                        ? "bg-rose-100 text-rose-700"
                        : isActive
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Bed Occupancy & Emergency Status */}
      <div className="border-t border-slate-100 p-4">
        <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/90 to-white p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Bed Occupancy</span>
            <span className="font-bold text-blue-700 tabular-nums">
              {metrics.bedOccupancyRate}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-blue-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${metrics.bedOccupancyRate}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500 tabular-nums">
            {metrics.occupiedBeds} of {metrics.totalBeds} beds occupied
          </p>

          <div className="mt-3 flex items-center gap-2 border-t border-blue-100/80 pt-2.5 text-xs text-slate-600">
            <PhoneCall className="h-3.5 w-3.5 shrink-0 text-blue-600" />
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                Emergency Line
              </p>
              <p className="truncate font-semibold text-slate-800">
                {settings.value.emergencyHotline}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-slate-200/90">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
