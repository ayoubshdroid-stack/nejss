"use client";

import { useState, useEffect, useCallback } from "react";

interface Employee { id: number; employeeCode: string; name: string; phone: string | null; position: string | null; startDate: string | null; status: string; type: string; cinNumber: string | null; cnssNumber: string | null; }
interface PayrollData { employeeId: number; employeeCode: string; employeeName: string; employeeType: string; cinNumber: string | null; cnssNumber: string | null; firstHalf: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; total: number }; secondHalf: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; total: number }; monthly: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; totalSalary: number }; }
interface AppSettings { companyName: string; companyAddress: string | null; companyPhone: string | null; companyEmail: string | null; workerDailyWage: string; workerOvertimeRate: string; laborerDailyWage: string; laborerOvertimeRate: string; currency: string; }

export default function PayslipPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [payroll, setPayroll] = useState<PayrollData | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [month, setMonth] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; });

  useEffect(() => {
    fetch("/api/employees").then((r) => r.json()).then(setEmployees).catch(console.error);
    fetch("/api/settings").then((r) => r.json()).then(setAppSettings).catch(console.error);
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedId) return;
    try {
      const [pr, er] = await Promise.all([fetch(`/api/payroll?month=${month}&employeeId=${selectedId}`), fetch(`/api/employees/${selectedId}`)]);
      const pd = await pr.json(); const ed = await er.json();
      setPayroll(Array.isArray(pd) ? pd[0] : pd); setEmployee(ed);
    } catch (e) { console.error(e); }
  }, [selectedId, month]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const currency = appSettings?.currency || "MAD";
  const companyName = appSettings?.companyName || "PayrollPro Company";
  const monthName = new Date(parseInt(month.split("-")[0]), parseInt(month.split("-")[1]) - 1).toLocaleDateString("en-GB", { year: "numeric", month: "long" });

  const getRate = (type: string, field: "daily" | "overtime") => {
    if (type === "worker") return field === "daily" ? (appSettings?.workerDailyWage || "150") : (appSettings?.workerOvertimeRate || "16.66");
    return field === "daily" ? (appSettings?.laborerDailyWage || "100") : (appSettings?.laborerOvertimeRate || "11.11");
  };

  const empCode = employee?.employeeCode || payroll?.employeeCode || "";
  const empCin = employee?.cinNumber || payroll?.cinNumber || null;
  const empCnss = employee?.cnssNumber || payroll?.cnssNumber || null;

  return (
    <div className="p-8">
      <div className="no-print flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title">Payslip</h1>
          <p className="section-subtitle">Generate professional payslips</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="select-modern w-auto min-w-[240px]">
            <option value="">Select Employee...</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeCode} — {e.name}</option>)}
          </select>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input-modern w-auto" />
          {payroll && <button onClick={() => window.print()} className="btn-primary flex items-center gap-2"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/></svg>Print</button>}
        </div>
      </div>

      {!selectedId && (
        <div className="text-center py-20 text-slate-400">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4 text-3xl">🧾</div>
          <p className="text-lg font-medium">Select an employee to generate a payslip</p>
        </div>
      )}

      {payroll && employee && (
        <div className="max-w-[210mm] mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 text-white px-10 py-8">
            <div className="flex items-center justify-between">
              <div><h2 className="text-xl font-bold tracking-tight">{companyName}</h2><p className="text-slate-400 text-xs mt-1">{appSettings?.companyAddress || ""}</p></div>
              <div className="text-right"><div className="inline-flex items-center gap-2 bg-white/10 px-4 py-2 rounded-xl"><span className="text-xs font-medium text-slate-300">PAYSLIP</span><span className="text-xs text-slate-400">•</span><span className="text-xs text-slate-300">{monthName}</span></div></div>
            </div>
          </div>

          {/* Employee Info */}
          <div className="px-10 py-5 border-b border-slate-100 bg-slate-50/30">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-3">
              {[["Employee", `${empCode} — ${employee.name}`], ["Type", employee.type === "worker" ? "👷 Worker (عامل)" : "🔧 Laborer (خادم)"], ["Position", employee.position || "—"], ["CIN", empCin || "—"], ["CNSS", empCnss || "—"], ["Phone", employee.phone || "—"]].map(([l, v]) => (
                <div key={l as string}><p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{l}</p><p className="text-sm font-semibold text-slate-900 mt-0.5">{v}</p></div>
              ))}
            </div>
          </div>

          {/* Salary Breakdown */}
          <div className="px-10 py-6">
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-4">Salary Breakdown</h4>
            <table className="w-full">
              <thead><tr className="bg-slate-50"><th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase rounded-l-lg">Description</th><th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Days/Hours</th><th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase">Rate</th><th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase rounded-r-lg">Amount</th></tr></thead>
              <tbody>
                <tr className="border-b border-slate-50"><td className="px-4 py-4 text-sm text-slate-700">Regular Work</td><td className="px-4 py-4 text-sm text-center font-medium">{payroll.monthly.workedDays} days</td><td className="px-4 py-4 text-sm text-center text-slate-500">{getRate(employee.type, "daily")} {currency}/day</td><td className="px-4 py-4 text-sm text-right font-medium">{payroll.monthly.regularPay.toLocaleString()}</td></tr>
                <tr className="border-b border-slate-50"><td className="px-4 py-4 text-sm text-slate-700">Overtime</td><td className="px-4 py-4 text-sm text-center font-medium">{payroll.monthly.overtimeHours} hrs</td><td className="px-4 py-4 text-sm text-center text-slate-500">{getRate(employee.type, "overtime")} {currency}/hr</td><td className="px-4 py-4 text-sm text-right font-medium">{payroll.monthly.overtimePay.toLocaleString()}</td></tr>
                <tr className="bg-emerald-50"><td className="px-4 py-4 text-sm font-bold text-emerald-800" colSpan={3}>TOTAL SALARY</td><td className="px-4 py-4 text-sm font-bold text-emerald-800 text-right">{payroll.monthly.totalSalary.toLocaleString()} {currency}</td></tr>
              </tbody>
            </table>
          </div>

          {/* Half Breakdown */}
          <div className="px-10 py-6 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-4">Payment Schedule</h4>
            <div className="grid grid-cols-2 gap-6">
              {[{ title: "First Half (1–15)", data: payroll.firstHalf }, { title: "Second Half (16–31)", data: payroll.secondHalf }].map(({ title, data }) => (
                <div key={title} className="border border-slate-200 rounded-xl p-4">
                  <h5 className="text-xs font-semibold text-slate-500 uppercase mb-3">{title}</h5>
                  <div className="space-y-2">
                    {[["Worked Days", data.workedDays], ["OT Hours", data.overtimeHours], ["Regular", `${data.regularPay.toLocaleString()} MAD`], ["Overtime", `${data.overtimePay.toLocaleString()} MAD`]].map(([l, v]) => (
                      <div key={l as string} className="flex justify-between text-sm"><span className="text-slate-500">{l}</span><span className="font-medium">{v}</span></div>
                    ))}
                    <div className="pt-2 mt-2 border-t border-slate-100 flex justify-between text-sm font-bold"><span>Total</span><span className="text-emerald-600">{data.total.toLocaleString()} MAD</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Signatures */}
          <div className="px-10 py-8 border-t border-slate-100">
            <div className="grid grid-cols-3 gap-8">
              {[["Date", new Date().toLocaleDateString("en-GB")], ["Manager Signature", "Authorized Signatory"], ["Employee Signature", employee.name]].map(([label, sub]) => (
                <div key={label} className="text-center"><div className="border-b-2 border-slate-200 pb-2 mb-2 h-16"></div><p className="text-sm font-medium text-slate-700">{label}</p><p className="text-xs text-slate-400 mt-1">{sub}</p></div>
              ))}
            </div>
          </div>

          <div className="px-10 py-4 bg-slate-50 border-t border-slate-100"><p className="text-[10px] text-slate-400 text-center">Computer-generated by {companyName}. For discrepancies, contact HR within 5 business days.</p></div>
        </div>
      )}
    </div>
  );
}
