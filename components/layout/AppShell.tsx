"use client";

import React, { useState } from "react";
import { HospitalProvider } from "@/components/HospitalProvider";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { ToastContainer } from "@/components/ui/ToastContainer";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <HospitalProvider>
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <div className="flex min-h-screen flex-col lg:pl-64">
          <TopBar onMenuClick={() => setSidebarOpen(true)} />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
        <ToastContainer />
      </div>
    </HospitalProvider>
  );
}
