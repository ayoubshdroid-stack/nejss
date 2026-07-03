"use client";

import { useState, useEffect, useCallback } from "react";

interface Employee { id: number; employeeCode: string; name: string; phone: string | null; position: string | null; startDate: string | null; status: string; type: string; cinNumber: string | null; cnssNumber: string | null; }
interface PayrollData { employeeId: number; employeeCode: string; employeeName: string; employeeType: string; cinNumber: string | null; cnssNumber: string | null; firstHalf: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; total: number }; secondHalf: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; total: number }; monthly: { workedDays: number; overtimeHours: number; regularPay: number; overtimePay: number; totalSalary: number }; }

export default function SearchPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [payroll, setPayroll] = useState<PayrollData | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [month, setMonth] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; });
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetch("/api/employees").then((r) => r.json()).then(setEmployees).catch(console.error); }, []);

  const handleSearch = useCallback(async () => {
    if (!selectedId) return;
    setLoading(true);
    try {
      const [pr, er] = await Promise.all([fetch(`/api/payroll?month=${month}&employeeId=${selectedId}`), fetch(`/api/employees/${selectedId}`)]);
      const pd = await pr.json(); const ed = await er.json();
      setPayroll(Array.isArray(pd) ? pd[0] : pd); setEmployee(ed);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }, [selectedId, month]);

  useEffect(() => { if (selectedId) handleSearch(); }, [selectedId, month, handleSearch]);

  const filtered = employees.filter((e) => e.name.toLowerCase().includes(searchTerm.toLowerCase()) || e.employeeCode.toLowerCase().includes(searchTerm.toLowerCase()) || (e.cinNumber && e.cinNumber.toLowerCase().includes(searchTerm.toLowerCase())) || (e.position && e.position.toLowerCase().includes(searchTerm.toLowerCase())));

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="section-title">Employee Search</h1>
        <p className="section-subtitle">Find and view payroll details</p>
      </div>

      <div className="card p-6 mb-8">
        <div className="flex items-end gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Search</label>
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Name, ID, CIN..." className="input-modern pl-10" />
            </div>
          </div>
          <div className="min-w-[220px]">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Employee</label>
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="select-modern">
              <option value="">Select...</option>
              {filtered.map((e) => <option key={e.id} value={e.id}>{e.employeeCode} — {e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Month</label>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input-modern w-auto" />
          </div>
        </div>
      </div>

      {loading && <div className="text-center py-12 text-slate-400">Loading...</div>}

      {!loading && payroll && employee && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Employee Card */}
          <div className="card overflow-hidden">
            <div className={`px-6 py-5 ${employee.type === "worker" ? "bg-gradient-to-r from-emerald-500 to-emerald-600" : "bg-gradient-to-r from-violet-500 to-violet-600"}`}>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center text-xl">{employee.type === "worker" ? "👷" : "🔧"}</div>
                <div>
                  <h3 className="text-lg font-bold text-white">{employee.name}</h3>
                  <p className="text-sm text-white/80">{employee.type === "worker" ? "Worker (عامل)" : "Laborer (خادم)"}</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              {[["Employee ID", employee.employeeCode], ["CIN", employee.cinNumber || "—"], ["CNSS", employee.cnssNumber || "—"], ["Phone", employee.phone || "—"], ["Position", employee.position || "—"], ["Start Date", employee.startDate ? new Date(employee.startDate).toLocaleDateString("en-GB") : "—"]].map(([label, value]) => (
                <div key={label as string} className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
                  <p className="text-sm font-medium text-slate-900 font-mono">{value}</p>
                </div>
              ))}
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Status</p>
                <span className={employee.status === "Active" ? "badge-active" : "badge-inactive"}>{employee.status}</span>
              </div>
            </div>
          </div>

          {/* Payroll Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 text-white">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Monthly Summary</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[["Days Worked", payroll.monthly.workedDays, ""], ["OT Hours", payroll.monthly.overtimeHours, "text-amber-300"], ["Regular Pay", payroll.monthly.regularPay.toLocaleString(), ""], ["Total Due", payroll.monthly.totalSalary.toLocaleString(), "text-emerald-300"]].map(([l, v, c]) => (
                  <div key={l as string} className="text-center p-3 bg-white/5 rounded-xl"><p className="text-[10px] font-medium text-slate-400 uppercase">{l}</p><p className={`text-xl font-bold mt-1 ${c}`}>{v}</p>{l === "Total Due" && <p className="text-[10px] text-emerald-400">MAD</p>}</div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[{ title: "1st Half (1–15)", data: payroll.firstHalf }, { title: "2nd Half (16–31)", data: payroll.secondHalf }].map(({ title, data }) => (
                <div key={title} className="card p-5">
                  <h4 className="text-xs font-semibold text-slate-900 mb-4">{title}</h4>
                  <div className="space-y-3">
                    {[["Worked Days", data.workedDays], ["Overtime Hours", data.overtimeHours], ["Regular Pay", `${data.regularPay.toLocaleString()} MAD`], ["Overtime Pay", `${data.overtimePay.toLocaleString()} MAD`]].map(([l, v]) => (
                      <div key={l as string} className="flex justify-between"><span className="text-sm text-slate-500">{l}</span><span className="text-sm font-medium text-slate-900">{v}</span></div>
                    ))}
                    <div className="pt-3 mt-1 border-t border-slate-100 flex justify-between"><span className="text-sm font-bold text-slate-900">Total</span><span className="text-sm font-bold text-emerald-600">{data.total.toLocaleString()} MAD</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!loading && !selectedId && (
        <div className="text-center py-20 text-slate-400">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4 text-3xl">🔍</div>
          <p className="text-lg font-medium">Select an employee to view details</p>
        </div>
      )}
    </div>
  );
}
