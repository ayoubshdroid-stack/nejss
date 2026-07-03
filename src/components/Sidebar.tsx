"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

const navSections = [
  {
    title: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: "📊" },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/workers", label: "Workers", icon: "👷" },
      { href: "/laborers", label: "Laborers", icon: "🔧" },
    ],
  },
  {
    title: "Payroll",
    items: [
      { href: "/attendance", label: "Attendance", icon: "📅" },
      { href: "/payroll", label: "Payroll", icon: "💰" },
      { href: "/payslip", label: "Payslip", icon: "🧾" },
    ],
  },
  {
    title: "Reports",
    items: [
      { href: "/search", label: "Search", icon: "🔍" },
      { href: "/report", label: "Reports", icon: "📋" },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/settings", label: "Settings", icon: "⚙️" },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [companyName, setCompanyName] = useState("PayrollPro");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => setCompanyName(s.companyName || "PayrollPro"))
      .catch(() => {});
  }, []);

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 bg-white border-r border-slate-200 flex flex-col">
      {/* Logo */}
      <div className="px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-emerald-200">
            P
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 tracking-tight">{companyName}</h1>
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-widest">Payroll System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.title} className="mb-5">
            <p className="px-3 mb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
              {section.title}
            </p>
            {section.items.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 mb-0.5 ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center text-xs font-bold text-slate-500">
            A
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-700">Admin</p>
            <p className="text-[10px] text-slate-400">Manager</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
