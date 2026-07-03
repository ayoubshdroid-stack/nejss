"use client";

import { useState, useEffect } from "react";

interface AppSettings { id: number; companyName: string; companyAddress: string | null; companyPhone: string | null; companyEmail: string | null; workerDailyWage: string; workerOvertimeRate: string; laborerDailyWage: string; laborerOvertimeRate: string; currency: string; workingHoursPerDay: string; weekendDay1: string; weekendDay2: string; firstHalfEndDay: number; }

const DAYS: Record<string, string> = { "0": "Sunday", "1": "Monday", "2": "Tuesday", "3": "Wednesday", "4": "Thursday", "5": "Friday", "6": "Saturday" };

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [workerDailyWage, setWorkerDailyWage] = useState("150");
  const [workerOvertimeRate, setWorkerOvertimeRate] = useState("16.66");
  const [laborerDailyWage, setLaborerDailyWage] = useState("100");
  const [laborerOvertimeRate, setLaborerOvertimeRate] = useState("11.11");
  const [currency, setCurrency] = useState("MAD");
  const [workingHoursPerDay, setWorkingHoursPerDay] = useState("8");
  const [weekendDay1, setWeekendDay1] = useState("5");
  const [weekendDay2, setWeekendDay2] = useState("6");
  const [firstHalfEndDay, setFirstHalfEndDay] = useState(15);

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((s) => {
      setCompanyName(s.companyName || ""); setCompanyAddress(s.companyAddress || ""); setCompanyPhone(s.companyPhone || ""); setCompanyEmail(s.companyEmail || "");
      setWorkerDailyWage(s.workerDailyWage || "150"); setWorkerOvertimeRate(s.workerOvertimeRate || "16.66");
      setLaborerDailyWage(s.laborerDailyWage || "100"); setLaborerOvertimeRate(s.laborerOvertimeRate || "11.11");
      setCurrency(s.currency || "MAD"); setWorkingHoursPerDay(s.workingHoursPerDay || "8");
      setWeekendDay1(s.weekendDay1 || "5"); setWeekendDay2(s.weekendDay2 || "6"); setFirstHalfEndDay(s.firstHalfEndDay || 15);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true); setSaved(false);
    await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName, companyAddress: companyAddress || null, companyPhone: companyPhone || null, companyEmail: companyEmail || null, workerDailyWage, workerOvertimeRate, laborerDailyWage, laborerOvertimeRate, currency, workingHoursPerDay, weekendDay1, weekendDay2, firstHalfEndDay }) });
    setSaving(false); setSaved(true); setTimeout(() => setSaved(false), 3000);
  };

  if (loading) return <div className="p-8 flex items-center justify-center h-64 text-slate-400">Loading...</div>;

  const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-[10px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title">Settings</h1>
          <p className="section-subtitle">Configure your payroll system</p>
        </div>
        <div className="flex items-center gap-3">
          {saved && <span className="text-emerald-600 text-xs font-semibold flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-lg">✓ Saved</span>}
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>

      {/* Company */}
      <div className="card mb-6 overflow-hidden">
        <div className="card-header"><h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">🏢 Company</h3></div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Company Name"><input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="input-modern" placeholder="Company name" /></Field>
            <Field label="Phone"><input type="text" value={companyPhone} onChange={(e) => setCompanyPhone(e.target.value)} className="input-modern" placeholder="+212 XXX XXX XXX" /></Field>
          </div>
          <Field label="Address"><input type="text" value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} className="input-modern" placeholder="Company address" /></Field>
          <Field label="Email"><input type="email" value={companyEmail} onChange={(e) => setCompanyEmail(e.target.value)} className="input-modern" placeholder="hr@company.ma" /></Field>
        </div>
      </div>

      {/* Workers */}
      <div className="card mb-6 overflow-hidden">
        <div className="px-6 py-4 border-b border-emerald-100 bg-emerald-50/50">
          <h3 className="text-xs font-semibold text-emerald-800 uppercase tracking-wider flex items-center gap-2">👷 Workers (عمال) Rates</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Daily Wage" hint="Per worked day">
              <div className="relative"><input type="number" value={workerDailyWage} onChange={(e) => setWorkerDailyWage(e.target.value)} className="input-modern pr-16" min="0" step="0.01" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{currency}/day</span></div>
            </Field>
            <Field label="Overtime Rate" hint="Per overtime hour">
              <div className="relative"><input type="number" value={workerOvertimeRate} onChange={(e) => setWorkerOvertimeRate(e.target.value)} className="input-modern pr-14" min="0" step="0.01" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{currency}/hr</span></div>
            </Field>
          </div>
          <div className="mt-4 p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
            <p className="text-xs text-emerald-700 font-medium">Monthly estimate (22 days): <strong>{(parseFloat(workerDailyWage || "0") * 22).toLocaleString()} {currency}</strong></p>
          </div>
        </div>
      </div>

      {/* Laborers */}
      <div className="card mb-6 overflow-hidden">
        <div className="px-6 py-4 border-b border-violet-100 bg-violet-50/50">
          <h3 className="text-xs font-semibold text-violet-800 uppercase tracking-wider flex items-center gap-2">🔧 Laborers (خدام) Rates</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Daily Wage" hint="Per worked day">
              <div className="relative"><input type="number" value={laborerDailyWage} onChange={(e) => setLaborerDailyWage(e.target.value)} className="input-modern pr-16" min="0" step="0.01" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{currency}/day</span></div>
            </Field>
            <Field label="Overtime Rate" hint="Per overtime hour">
              <div className="relative"><input type="number" value={laborerOvertimeRate} onChange={(e) => setLaborerOvertimeRate(e.target.value)} className="input-modern pr-14" min="0" step="0.01" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{currency}/hr</span></div>
            </Field>
          </div>
          <div className="mt-4 p-3 bg-violet-50/50 rounded-xl border border-violet-100">
            <p className="text-xs text-violet-700 font-medium">Monthly estimate (22 days): <strong>{(parseFloat(laborerDailyWage || "0") * 22).toLocaleString()} {currency}</strong></p>
          </div>
        </div>
      </div>

      {/* General */}
      <div className="card mb-6 overflow-hidden">
        <div className="card-header"><h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">⚙️ General</h3></div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Currency">
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="select-modern"><option value="MAD">MAD (Dirham)</option><option value="USD">USD</option><option value="EUR">EUR</option><option value="GBP">GBP</option></select>
            </Field>
            <Field label="Working Hours / Day"><input type="number" value={workingHoursPerDay} onChange={(e) => setWorkingHoursPerDay(e.target.value)} className="input-modern" min="1" max="24" step="0.5" /></Field>
            <Field label="1st Half Ends On Day" hint="Default: 15">
              <input type="number" value={firstHalfEndDay} onChange={(e) => setFirstHalfEndDay(parseInt(e.target.value) || 15)} className="input-modern" min="1" max="28" />
            </Field>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Weekend Day 1"><select value={weekendDay1} onChange={(e) => setWeekendDay1(e.target.value)} className="select-modern">{Object.entries(DAYS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Weekend Day 2"><select value={weekendDay2} onChange={(e) => setWeekendDay2(e.target.value)} className="select-modern">{Object.entries(DAYS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          </div>
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
            <p className="text-xs text-amber-700 font-medium">Weekend: {DAYS[weekendDay1]} & {DAYS[weekendDay2]} • Morocco default: Friday & Saturday</p>
          </div>
        </div>
      </div>

      {/* Danger */}
      <div className="card border-red-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-red-100 bg-red-50/50">
          <h3 className="text-xs font-semibold text-red-700 uppercase tracking-wider flex items-center gap-2">⚠️ Danger Zone</h3>
        </div>
        <div className="p-6 flex items-center justify-between">
          <div><p className="text-sm text-slate-700 font-medium">Reset to defaults</p><p className="text-xs text-slate-400 mt-0.5">This cannot be undone</p></div>
          <button onClick={async () => { if (!confirm("Reset all settings?")) return; await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyName: "PayrollPro Company", companyAddress: "", companyPhone: "", companyEmail: "", workerDailyWage: "150", workerOvertimeRate: "16.66", laborerDailyWage: "100", laborerOvertimeRate: "11.11", currency: "MAD", workingHoursPerDay: "8", weekendDay1: "5", weekendDay2: "6", firstHalfEndDay: 15 }) }); window.location.reload(); }} className="btn-danger">Reset</button>
        </div>
      </div>
    </div>
  );
}
