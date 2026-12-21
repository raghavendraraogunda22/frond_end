"use client";

import React, { useMemo, useState } from "react";
import { WEEKLY_PATIENT_FLOW } from "@/data/mockData";

type MetricFilter = "all" | "inpatients" | "outpatients" | "emergency";

export function PatientFlowChart() {
  const [activeMetric, setActiveMetric] = useState<MetricFilter>("all");
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const maxTotal = useMemo(() => {
    return Math.max(
      ...WEEKLY_PATIENT_FLOW.map((item) => {
        if (activeMetric === "inpatients") return item.inpatients;
        if (activeMetric === "outpatients") return item.outpatients;
        if (activeMetric === "emergency") return item.emergency;
        return item.inpatients + item.outpatients + item.emergency;
      }),
      1
    );
  }, [activeMetric]);

  const totals = useMemo(() => {
    return WEEKLY_PATIENT_FLOW.reduce(
      (acc, d) => ({
        inpatients: acc.inpatients + d.inpatients,
        outpatients: acc.outpatients + d.outpatients,
        emergency: acc.emergency + d.emergency,
      }),
      { inpatients: 0, outpatients: 0, emergency: 0 }
    );
  }, []);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Weekly Patient Volume
          </h2>
          <p className="text-xs text-slate-500">
            Inpatient admissions, outpatient visits &amp; emergency intake
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "outpatients", label: "Outpatient" },
              { id: "inpatients", label: "Inpatient" },
              { id: "emergency", label: "Emergency" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveMetric(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                activeMetric === tab.id
                  ? "bg-white text-blue-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend Summary */}
      <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-50/80 p-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
          <div>
            <p className="text-slate-500">Outpatients</p>
            <p className="font-bold text-slate-900 tabular-nums">
              {totals.outpatients}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
          <div>
            <p className="text-slate-500">Inpatients</p>
            <p className="font-bold text-slate-900 tabular-nums">
              {totals.inpatients}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <div>
            <p className="text-slate-500">Emergency</p>
            <p className="font-bold text-slate-900 tabular-nums">
              {totals.emergency}
            </p>
          </div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="mt-6 grid h-52 grid-cols-7 items-end gap-2 sm:gap-4">
        {WEEKLY_PATIENT_FLOW.map((point) => {
          const showOut =
            activeMetric === "all" || activeMetric === "outpatients";
          const showIn =
            activeMetric === "all" || activeMetric === "inpatients";
          const showEm = activeMetric === "all" || activeMetric === "emergency";

          const total =
            (showOut ? point.outpatients : 0) +
            (showIn ? point.inpatients : 0) +
            (showEm ? point.emergency : 0);

          const totalHeightPct = Math.max(8, Math.round((total / maxTotal) * 100));
          const isHovered = hoveredDay === point.day;

          return (
            <div
              key={point.day}
              onMouseEnter={() => setHoveredDay(point.day)}
              onMouseLeave={() => setHoveredDay(null)}
              className="relative flex h-full flex-col items-center justify-end gap-2"
            >
              {isHovered && (
                <div className="absolute -top-2 z-10 w-28 -translate-y-full rounded-xl border border-slate-200 bg-slate-900 px-2.5 py-2 text-[11px] text-white shadow-lg">
                  <p className="font-semibold">{point.day} Intake</p>
                  <p className="text-blue-200">Out: {point.outpatients}</p>
                  <p className="text-sky-200">In: {point.inpatients}</p>
                  <p className="text-amber-200">ER: {point.emergency}</p>
                </div>
              )}

              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {total}
              </span>

              <div
                className="flex w-full max-w-[38px] flex-col-reverse overflow-hidden rounded-t-xl bg-slate-100 transition-all duration-300"
                style={{ height: `${totalHeightPct}%` }}
              >
                {showOut && (
                  <div
                    className="w-full bg-blue-600 transition-all"
                    style={{
                      height: `${Math.round((point.outpatients / total) * 100)}%`,
                    }}
                  />
                )}
                {showIn && (
                  <div
                    className="w-full bg-sky-400 transition-all"
                    style={{
                      height: `${Math.round((point.inpatients / total) * 100)}%`,
                    }}
                  />
                )}
                {showEm && (
                  <div
                    className="w-full bg-amber-400 transition-all"
                    style={{
                      height: `${Math.round((point.emergency / total) * 100)}%`,
                    }}
                  />
                )}
              </div>

              <span className="text-xs font-medium text-slate-600">
                {point.day}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
