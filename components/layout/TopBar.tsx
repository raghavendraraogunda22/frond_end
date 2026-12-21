"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Menu,
  Receipt,
  Search,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { useHospital } from "@/components/HospitalProvider";

interface TopBarProps {
  onMenuClick: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  "/": "Hospital Overview",
  "/patients": "Patient Directory",
  "/doctors": "Medical Staff & Doctors",
  "/appointments": "Appointment Scheduling",
  "/departments": "Clinical Departments",
  "/staff": "Hospital Staff & Shifts",
  "/billing": "Billing & Invoices",
  "/settings": "System Settings",
};

interface QuickSearchHit {
  id: string;
  title: string;
  subtitle: string;
  category: "Patient" | "Doctor" | "Appointment" | "Department";
  href: string;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { patients, doctors, appointments, departments, invoices, metrics } =
    useHospital();

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const notifBoxRef = useRef<HTMLDivElement>(null);

  const currentTitle = ROUTE_TITLES[pathname] ?? "MedCare HMS";

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
      if (
        notifBoxRef.current &&
        !notifBoxRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const searchHits = useMemo<QuickSearchHit[]>(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];

    const hits: QuickSearchHit[] = [];

    patients.items.forEach((p) => {
      if (
        p.fullName.toLowerCase().includes(term) ||
        p.mrn.toLowerCase().includes(term) ||
        p.diagnosis.toLowerCase().includes(term)
      ) {
        hits.push({
          id: p.id,
          title: p.fullName,
          subtitle: `${p.mrn} • ${p.department} (${p.status})`,
          category: "Patient",
          href: "/patients",
        });
      }
    });

    doctors.items.forEach((d) => {
      if (
        d.fullName.toLowerCase().includes(term) ||
        d.specialty.toLowerCase().includes(term) ||
        d.department.toLowerCase().includes(term)
      ) {
        hits.push({
          id: d.id,
          title: d.fullName,
          subtitle: `${d.specialty} • ${d.department}`,
          category: "Doctor",
          href: "/doctors",
        });
      }
    });

    appointments.items.forEach((a) => {
      if (
        a.patientName.toLowerCase().includes(term) ||
        a.doctorName.toLowerCase().includes(term) ||
        a.department.toLowerCase().includes(term)
      ) {
        hits.push({
          id: a.id,
          title: `${a.patientName} with ${a.doctorName}`,
          subtitle: `${a.date} at ${a.time} • ${a.status}`,
          category: "Appointment",
          href: "/appointments",
        });
      }
    });

    departments.items.forEach((dept) => {
      if (
        dept.name.toLowerCase().includes(term) ||
        dept.headDoctorName.toLowerCase().includes(term)
      ) {
        hits.push({
          id: dept.id,
          title: dept.name,
          subtitle: `${dept.floor} • Head: ${dept.headDoctorName}`,
          category: "Department",
          href: "/departments",
        });
      }
    });

    return hits.slice(0, 8);
  }, [query, patients.items, doctors.items, appointments.items, departments.items]);

  const notifications = useMemo(() => {
    const items: {
      id: string;
      title: string;
      detail: string;
      href: string;
      tone: "rose" | "amber" | "blue";
    }[] = [];

    patients.items
      .filter((p) => p.status === "Critical")
      .forEach((p) => {
        items.push({
          id: `crit-${p.id}`,
          title: `Critical Patient: ${p.fullName}`,
          detail: `${p.department} • Room ${p.roomNumber}`,
          href: "/patients",
          tone: "rose",
        });
      });

    invoices.items
      .filter((inv) => inv.status === "Overdue")
      .forEach((inv) => {
        items.push({
          id: `inv-${inv.id}`,
          title: `Overdue Invoice ${inv.invoiceNumber}`,
          detail: `${inv.patientName} • Due ${inv.dueDate}`,
          href: "/billing",
          tone: "amber",
        });
      });

    appointments.items
      .filter((apt) => apt.status === "Checked In")
      .forEach((apt) => {
        items.push({
          id: `apt-${apt.id}`,
          title: `${apt.patientName} checked in`,
          detail: `${apt.doctorName} • ${apt.time}`,
          href: "/appointments",
          tone: "blue",
        });
      });

    return items;
  }, [patients.items, invoices.items, appointments.items]);

  const alertCount = notifications.length;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 transition-colors hover:bg-slate-50 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden sm:block">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
            MedCare HMS
          </p>
          <p className="text-sm font-semibold text-slate-900">{currentTitle}</p>
        </div>
      </div>

      {/* Global Search */}
      <div ref={searchBoxRef} className="relative max-w-md flex-1">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Quick search patients, doctors, wards..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pr-16 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchInputRef.current?.focus();
              }}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-600"
              aria-label="Clear quick search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 sm:inline-block">
              Ctrl K
            </kbd>
          )}
        </div>

        {searchOpen && query.trim().length > 0 && (
          <div className="absolute right-0 left-0 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            {searchHits.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-slate-500">
                No matching records for &ldquo;{query}&rdquo;
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {searchHits.map((hit) => (
                  <li key={`${hit.category}-${hit.id}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setQuery("");
                        router.push(hit.href);
                      }}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-blue-50/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {hit.title}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {hit.subtitle}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                        {hit.category}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2.5">
        <div className="hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 xl:flex">
          <Stethoscope className="h-3.5 w-3.5 text-blue-600" />
          <span>{metrics.availableDoctors} doctors available</span>
        </div>

        {/* Notifications */}
        <div ref={notifBoxRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-blue-600"
            aria-label="Toggle clinical alerts"
          >
            <Bell className="h-5 w-5" />
            {alertCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                {alertCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="text-sm font-semibold text-slate-900">
                  Clinical Alerts
                </span>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  {alertCount} active
                </span>
              </div>
              {notifications.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500">
                  All clinical alerts are clear.
                </div>
              ) : (
                <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-slate-50"
                      >
                        <div
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            item.tone === "rose"
                              ? "bg-rose-50 text-rose-600"
                              : item.tone === "amber"
                              ? "bg-amber-50 text-amber-600"
                              : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          {item.tone === "rose" ? (
                            <AlertTriangle className="h-4 w-4" />
                          ) : item.tone === "amber" ? (
                            <Receipt className="h-4 w-4" />
                          ) : (
                            <CalendarClock className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.detail}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Admin Chip */}
        <Link
          href="/settings"
          className="flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white py-1.5 pr-3 pl-1.5 transition-colors hover:border-blue-200 hover:bg-blue-50/30"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
            <Users className="h-4 w-4" />
          </div>
          <div className="hidden text-left md:block">
            <p className="text-xs font-semibold text-slate-800">Admin Desk</p>
            <p className="text-[10px] text-slate-500">Hospital Ops</p>
          </div>
        </Link>
      </div>
    </header>
  );
}
