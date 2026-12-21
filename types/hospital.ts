export type PatientStatus = "Admitted" | "Outpatient" | "Discharged" | "Critical";
export type Gender = "Male" | "Female" | "Other";
export type BloodGroup = "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";

export interface Patient {
  id: string;
  mrn: string;
  fullName: string;
  age: number;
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

export type DoctorAvailability =
  | "Available"
  | "In Surgery"
  | "On Rounds"
  | "Off Duty";

export interface Doctor {
  id: string;
  employeeId: string;
  fullName: string;
  specialty: string;
  department: string;
  phone: string;
  email: string;
  schedule: string;
  availability: DoctorAvailability;
  experienceYears: number;
  patientsCount: number;
  consultationFee: number;
  education: string;
}

export type AppointmentType =
  | "Consultation"
  | "Follow-up"
  | "Emergency"
  | "Procedure"
  | "Lab Review";

export type AppointmentStatus =
  | "Scheduled"
  | "Checked In"
  | "In Progress"
  | "Completed"
  | "Cancelled";

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  time: string;
  type: AppointmentType;
  status: AppointmentStatus;
  notes: string;
}

export type DepartmentStatus = "Active" | "High Capacity" | "Maintenance";

export interface Department {
  id: string;
  name: string;
  code: string;
  headDoctorName: string;
  floor: string;
  totalBeds: number;
  occupiedBeds: number;
  doctorsCount: number;
  nursesCount: number;
  status: DepartmentStatus;
  description: string;
  phoneExt: string;
}

export type StaffRole =
  | "Registered Nurse"
  | "Head Nurse"
  | "Lab Technician"
  | "Pharmacist"
  | "Radiologist"
  | "Receptionist"
  | "Paramedic";

export type StaffShift =
  | "Morning (07:00-15:00)"
  | "Evening (15:00-23:00)"
  | "Night (23:00-07:00)";

export type StaffStatus = "On Duty" | "On Break" | "Off Duty" | "On Leave";

export interface StaffMember {
  id: string;
  staffId: string;
  fullName: string;
  role: StaffRole;
  department: string;
  shift: StaffShift;
  status: StaffStatus;
  phone: string;
  email: string;
  hireDate: string;
}

export type InvoiceStatus = "Paid" | "Pending" | "Overdue" | "Partial";
export type PaymentMethod = "Insurance" | "Credit Card" | "Cash" | "Bank Transfer";

export interface InvoiceItem {
  description: string;
  amount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  department: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  status: InvoiceStatus;
}

export interface HospitalSettings {
  hospitalName: string;
  tagline: string;
  registrationCode: string;
  email: string;
  phone: string;
  address: string;
  emergencyHotline: string;
  currency: "USD" | "EUR" | "GBP";
  timezone: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  defaultTaxRate: number;
  enableAutoBackup: boolean;
  enableAppointmentReminders: boolean;
  enableCriticalAlerts: boolean;
  enableCompactTables: boolean;
}

export interface WeeklyFlowPoint {
  day: string;
  inpatients: number;
  outpatients: number;
  emergency: number;
}

export type BadgeTone =
  | "blue"
  | "emerald"
  | "amber"
  | "rose"
  | "slate"
  | "indigo";
