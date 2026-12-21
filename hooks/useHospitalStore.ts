"use client";

import { useCallback, useMemo } from "react";
import {
  INITIAL_APPOINTMENTS,
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  INITIAL_INVOICES,
  INITIAL_PATIENTS,
  INITIAL_SETTINGS,
  INITIAL_STAFF,
} from "@/data/mockData";
import { useHospitalResource } from "@/hooks/useHospitalResource";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import type {
  Appointment,
  Department,
  Doctor,
  HospitalSettings,
  Invoice,
  Patient,
  StaffMember,
} from "@/types/hospital";
import { STORAGE_KEYS, clearHospitalStorage } from "@/utils/storage";

export function useHospitalStore() {
  const patients = useHospitalResource<Patient>(
    STORAGE_KEYS.PATIENTS,
    INITIAL_PATIENTS
  );
  const doctors = useHospitalResource<Doctor>(
    STORAGE_KEYS.DOCTORS,
    INITIAL_DOCTORS
  );
  const appointments = useHospitalResource<Appointment>(
    STORAGE_KEYS.APPOINTMENTS,
    INITIAL_APPOINTMENTS
  );
  const departments = useHospitalResource<Department>(
    STORAGE_KEYS.DEPARTMENTS,
    INITIAL_DEPARTMENTS
  );
  const staff = useHospitalResource<StaffMember>(
    STORAGE_KEYS.STAFF,
    INITIAL_STAFF
  );
  const invoices = useHospitalResource<Invoice>(
    STORAGE_KEYS.INVOICES,
    INITIAL_INVOICES
  );
  const settings = useLocalStorageState<HospitalSettings>(
    STORAGE_KEYS.SETTINGS,
    INITIAL_SETTINGS
  );

  const metrics = useMemo(() => {
    const totalPatients = patients.items.length;
    const admittedPatients = patients.items.filter(
      (p) => p.status === "Admitted"
    ).length;
    const criticalPatients = patients.items.filter(
      (p) => p.status === "Critical"
    ).length;

    const availableDoctors = doctors.items.filter(
      (d) => d.availability === "Available"
    ).length;

    const scheduledAppointments = appointments.items.filter(
      (a) =>
        a.status === "Scheduled" ||
        a.status === "Checked In" ||
        a.status === "In Progress"
    ).length;

    const totalBeds = departments.items.reduce(
      (acc, dept) => acc + dept.totalBeds,
      0
    );
    const occupiedBeds = departments.items.reduce(
      (acc, dept) => acc + dept.occupiedBeds,
      0
    );
    const bedOccupancyRate =
      totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    const onDutyStaff = staff.items.filter(
      (member) => member.status === "On Duty"
    ).length;

    const totalBilled = invoices.items.reduce(
      (acc, inv) => acc + inv.totalAmount,
      0
    );
    const collectedRevenue = invoices.items.reduce(
      (acc, inv) => acc + inv.paidAmount,
      0
    );
    const outstandingBalance = Math.max(0, totalBilled - collectedRevenue);
    const overdueInvoices = invoices.items.filter(
      (inv) => inv.status === "Overdue"
    ).length;

    return {
      totalPatients,
      admittedPatients,
      criticalPatients,
      totalDoctors: doctors.items.length,
      availableDoctors,
      totalAppointments: appointments.items.length,
      scheduledAppointments,
      totalDepartments: departments.items.length,
      totalBeds,
      occupiedBeds,
      bedOccupancyRate,
      totalStaff: staff.items.length,
      onDutyStaff,
      totalBilled,
      collectedRevenue,
      outstandingBalance,
      overdueInvoices,
    };
  }, [
    patients.items,
    doctors.items,
    appointments.items,
    departments.items,
    staff.items,
    invoices.items,
  ]);

  const resetAllData = useCallback(() => {
    clearHospitalStorage();
    patients.resetItems();
    doctors.resetItems();
    appointments.resetItems();
    departments.resetItems();
    staff.resetItems();
    invoices.resetItems();
    settings.resetValue();
  }, [patients, doctors, appointments, departments, staff, invoices, settings]);

  const isHydrated =
    patients.isHydrated &&
    doctors.isHydrated &&
    appointments.isHydrated &&
    departments.isHydrated &&
    staff.isHydrated &&
    invoices.isHydrated &&
    settings.isHydrated;

  return {
    patients,
    doctors,
    appointments,
    departments,
    staff,
    invoices,
    settings,
    metrics,
    resetAllData,
    isHydrated,
  };
}
