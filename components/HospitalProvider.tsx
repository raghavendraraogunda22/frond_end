"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useHospitalStore } from "@/hooks/useHospitalStore";

export type ToastTone = "success" | "info" | "warning" | "error";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

type HospitalStoreType = ReturnType<typeof useHospitalStore>;

interface HospitalContextValue extends HospitalStoreType {
  toasts: ToastItem[];
  showToast: (title: string, description?: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
}

const HospitalContext = createContext<HospitalContextValue | null>(null);

export function HospitalProvider({ children }: { children: React.ReactNode }) {
  const store = useHospitalStore();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, description?: string, tone: ToastTone = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      const timer = setTimeout(() => {
        dismissToast(id);
      }, 3600);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  return (
    <HospitalContext.Provider
      value={{
        ...store,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </HospitalContext.Provider>
  );
}

export function useHospital(): HospitalContextValue {
  const context = useContext(HospitalContext);
  if (!context) {
    throw new Error("useHospital must be used inside HospitalProvider");
  }
  return context;
}
