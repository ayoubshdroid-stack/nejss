"use client";

import { useState, useEffect, useCallback } from "react";

interface PayrollEntry { employeeId: number; employeeCode: string; employeeName: string; employeeType: string; firstHalf: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; total: number }; secondHalf: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; total: number }; monthly: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; totalSalary: number }; }

export default function ReportPage() {
  const [payroll, setPayroll] = useState<PayrollEntry[]>([]);
  const [month, setMonth] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"first" | "second" | "monthly">("first");

  const fetchPayroll = useCallback(async () => { setLoading(true); try { const res = await fetch(`/api/payroll?month=${month}`); setPayroll(await res.json()); } catch (e) { console.error(e); } finally { setLoading(false); } }, [month]);
  useEffect(() => { fetchPayroll(); }, [fetchPayroll]);

  const getPeriod = (e: PayrollEntry) => {
    if (activeTab === "first") return { ...e.firstHalf, total: e.firstHalf.total };
    if (activeTab === "second") return { ...e.secondHalf, total: e.secondHalf.total };
    return { ...e.monthly, total: e.monthly.totalSalary };
  };

  const gt = payroll.reduce((a, e) => { const p = getPeriod(e); a.wd += p.workedDays; a.ot += p.overtimeHours; a.reg += p.regularPay; a.otPay += p.overtimePay; a.total += p.total; return a; }, { wd: 0, ot: 0, reg: 0, otPay: 0, total: 0 });
  const monthName = new Date(parseInt(month.split("-")[0]), parseInt(month.split("-")[1]) - 1).toLocaleDateString("en-GB", { year: "numeric", month: "long" });
  const periodLabel = activeTab === "first" ? "1st Half (Days 1–15)" : activeTab === "second" ? "2nd Half (Days 16–31)" : "Full Month";

  if (loading) return <div className="p-8 flex items-center justify-center h-64 text-slate-400">Loading...</div>;

  return (
    <div className="p-8">
      <div className="no-print flex items-center justify-between mb-6">
        <div>
          <h1 className="section-title">Reports</h1>
          <p className="section-subtitle">{periodLabel} — {monthName}</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input-modern w-auto" />
          <button onClick={() => window.print()} className="btn-primary flex items-center gap-2"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>Print</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-print flex items-center gap-1 mb-6 p-1 bg-slate-100 rounded-xl w-fit">
        {[{ key: "first" as const, label: "1st Half (1–15)" }, { key: "second" as const, label: "2nd Half (16–31)" }, { key: "monthly" as const, label: "Full Month" }].map((t) => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} className={`px-5 py-2.5 rounded-lg text-sm transition-all ${activeTab === t.key ? "tab-active" : "tab-inactive"}`}>{t.label}</button>
        ))}
      </div>

      <div className="max-w-[297mm] mx-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 text-white px-8 py-6">
            <div className="flex items-center justify-between">
              <div><h2 className="text-xl font-bold tracking-tight">PAYROLLPRO</h2><p className="text-slate-400 text-xs mt-1">Payroll Management System</p></div>
              <div className="text-right"><h3 className="text-base font-semibold">PAYROLL REPORT</h3><p className="text-slate-400 text-xs mt-1">{periodLabel}</p><p className="text-slate-500 text-[10px]">{monthName}</p></div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-0 border-b border-slate-100">
            {[["Employees", payroll.length], ["Worked Days", gt.wd], ["Overtime", `${Math.round(gt.ot * 100) / 100} hrs`], ["Total Payroll", `${Math.round(gt.total * 100) / 100} MAD`]].map(([l, v], i) => (
              <div key={l as string} className={`px-6 py-4 ${i < 3 ? "border-r border-slate-100" : ""}`}><p className="text-[10px] font-semibold text-slate-400 uppercase">{l}</p><p className="text-lg font-bold text-slate-900 mt-1">{v}</p></div>
            ))}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full table-modern">
              <thead><tr><th>#</th><th>Employee Name</th><th className="text-center">Type</th><th className="text-center">Days</th><th className="text-center">OT Hrs</th><th className="text-right">Regular</th><th className="text-right">Overtime</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {payroll.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-16 text-slate-400">No data</td></tr>
                ) : payroll.map((e, i) => {
                  const p = getPeriod(e);
                  return (
                <tr key={e.employeeId}>
                  <td className="text-slate-400">{i + 1}</td>
                  <td className="font-medium text-slate-900">{e.employeeCode ? <span className="font-mono text-xs text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded mr-2">{e.employeeCode}</span> : null}{e.employeeName}</td>
                  <td className="text-center"><span className={e.employeeType === "worker" ? "badge-worker" : "badge-laborer"}>{e.employeeType === "worker" ? "Worker" : "Laborer"}</span></td>
                      <td className="text-center text-slate-600">{p.workedDays}</td>
                      <td className="text-center text-slate-600">{p.overtimeHours}</td>
                      <td className="text-right text-slate-600">{p.regularPay.toLocaleString()} MAD</td>
                      <td className="text-right text-slate-600">{p.overtimePay.toLocaleString()} MAD</td>
                      <td className="text-right font-semibold text-emerald-600">{p.total.toLocaleString()} MAD</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-800 text-white">
                  <td className="px-5 py-4 text-sm font-bold" colSpan={3}>GRAND TOTAL</td>
                  <td className="px-5 py-4 text-sm text-center font-bold">{gt.wd}</td>
                  <td className="px-5 py-4 text-sm text-center font-bold">{Math.round(gt.ot * 100) / 100}</td>
                  <td className="px-5 py-4 text-sm text-right font-bold">{Math.round(gt.reg * 100) / 100} MAD</td>
                  <td className="px-5 py-4 text-sm text-right font-bold">{Math.round(gt.otPay * 100) / 100} MAD</td>
                  <td className="px-5 py-4 text-sm text-right font-bold text-emerald-300">{Math.round(gt.total * 100) / 100} MAD</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Signatures */}
          <div className="px-8 py-6 border-t border-slate-100">
            <div className="grid grid-cols-3 gap-8">
              {[["Prepared By", ""], ["Reviewed By", ""], ["Approved By", ""]].map(([l, sub]) => (
                <div key={l} className="text-center"><div className="border-b-2 border-slate-200 pb-2 mb-2 h-12"></div><p className="text-sm font-medium text-slate-700">{l}</p>{sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}</div>
              ))}
            </div>
          </div>

          <div className="px-8 py-3 bg-slate-50 border-t border-slate-100"><p className="text-[10px] text-slate-400 text-center">Generated {new Date().toLocaleDateString("en-GB")} • PayrollPro System • {periodLabel}</p></div>
        </div>
      </div>
    </div>
  );
}
