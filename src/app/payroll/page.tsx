"use client";

import { useState, useEffect, useCallback } from "react";

interface PayrollEntry {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  employeeType: string;
  firstHalf: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; total: number };
  secondHalf: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; total: number };
  monthly: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; totalSalary: number };
}

export default function PayrollPage() {
  const [payroll, setPayroll] = useState<PayrollEntry[]>([]);
  const [month, setMonth] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"first" | "second" | "monthly">("monthly");
  const [filterType, setFilterType] = useState<"all" | "worker" | "laborer">("all");

  const fetchPayroll = useCallback(async () => {
    setLoading(true);
    try { const res = await fetch(`/api/payroll?month=${month}`); setPayroll(await res.json()); } catch (e) { console.error(e); } finally { setLoading(false); }
  }, [month]);

  useEffect(() => { fetchPayroll(); }, [fetchPayroll]);

  const filtered = payroll.filter((p) => filterType === "all" || p.employeeType === filterType);

  const getPeriod = (e: PayrollEntry) => {
    if (activeTab === "first") return { ...e.firstHalf, total: e.firstHalf.total };
    if (activeTab === "second") return { ...e.secondHalf, total: e.secondHalf.total };
    return { ...e.monthly, total: e.monthly.totalSalary };
  };

  const totals = filtered.reduce((a, e) => { const p = getPeriod(e); a.wd += p.workedDays; a.ot += p.overtimeHours; a.reg += p.regularPay; a.otPay += p.overtimePay; a.total += p.total; return a; }, { wd: 0, ot: 0, reg: 0, otPay: 0, total: 0 });

  if (loading) return <div className="p-8 flex items-center justify-center h-64 text-slate-400">Loading...</div>;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-title">Payroll</h1>
          <p className="section-subtitle">Salary breakdown by period</p>
        </div>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input-modern w-auto" />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-6 p-1 bg-slate-100 rounded-xl w-fit">
        {[{ key: "first" as const, label: "1st Half (1–15)" }, { key: "second" as const, label: "2nd Half (16–31)" }, { key: "monthly" as const, label: "Full Month" }].map((t) => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} className={`px-5 py-2.5 rounded-lg text-sm transition-all ${activeTab === t.key ? "tab-active" : "tab-inactive"}`}>{t.label}</button>
        ))}
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3 mb-6">
        <span className="text-xs text-slate-500 font-medium">Filter:</span>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value as "all" | "worker" | "laborer")} className="select-modern w-auto">
          <option value="all">All Employees</option>
          <option value="worker">Workers</option>
          <option value="laborer">Laborers</option>
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full table-modern">
            <thead>
              <tr>
                <th>Employee</th>
                <th className="text-center">Type</th>
                <th className="text-center">Days</th>
                <th className="text-center">OT Hrs</th>
                <th className="text-right">Regular (MAD)</th>
                <th className="text-right">Overtime (MAD)</th>
                <th className="text-right">Total (MAD)</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-16 text-slate-400">No payroll data</td></tr>
              ) : filtered.map((e) => {
                const p = getPeriod(e);
                return (
                  <tr key={e.employeeId}>
                    <td className="font-medium text-slate-900">{e.employeeCode ? <span className="font-mono text-xs text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded mr-2">{e.employeeCode}</span> : null}{e.employeeName}</td>
                    <td className="text-center"><span className={e.employeeType === "worker" ? "badge-worker" : "badge-laborer"}>{e.employeeType === "worker" ? "Worker" : "Laborer"}</span></td>
                    <td className="text-center text-slate-600">{p.workedDays}</td>
                    <td className="text-center text-slate-600">{p.overtimeHours}</td>
                    <td className="text-right text-slate-600">{p.regularPay.toLocaleString()}</td>
                    <td className="text-right text-slate-600">{p.overtimePay.toLocaleString()}</td>
                    <td className="text-right font-semibold text-emerald-600">{p.total.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-800 text-white">
                <td className="px-5 py-4 text-sm font-bold" colSpan={2}>Grand Total</td>
                <td className="px-5 py-4 text-sm text-center font-bold">{totals.wd}</td>
                <td className="px-5 py-4 text-sm text-center font-bold">{Math.round(totals.ot * 100) / 100}</td>
                <td className="px-5 py-4 text-sm text-right font-bold">{totals.reg.toLocaleString()}</td>
                <td className="px-5 py-4 text-sm text-right font-bold">{totals.otPay.toLocaleString()}</td>
                <td className="px-5 py-4 text-sm text-right font-bold text-emerald-300">{Math.round(totals.total * 100) / 100}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
        <div className="stat-card"><p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Regular Pay</p><p className="text-2xl font-bold text-slate-900 mt-2">{totals.reg.toLocaleString()} <span className="text-sm text-slate-400">MAD</span></p></div>
        <div className="stat-card"><p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Overtime Pay</p><p className="text-2xl font-bold text-amber-600 mt-2">{totals.otPay.toLocaleString()} <span className="text-sm text-slate-400">MAD</span></p></div>
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white"><p className="text-xs font-medium text-emerald-200 uppercase tracking-wider">Total Due</p><p className="text-2xl font-bold mt-2">{Math.round(totals.total * 100) / 100} <span className="text-sm text-emerald-200">MAD</span></p></div>
      </div>
    </div>
  );
}
