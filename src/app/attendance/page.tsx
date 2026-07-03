"use client";

import { useState, useEffect, useCallback } from "react";

interface Employee { id: number; employeeCode: string; name: string; type: string; status: string; }
interface AttendanceRecord { id: number; employeeId: number; date: string; worked: boolean; overtimeHours: string; }

const DEFAULT_RATES = {
  worker: { dailyWage: 150, overtimeRate: 16.66 },
  laborer: { dailyWage: 100, overtimeRate: 11.11 },
};

export default function AttendancePage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendanceData, setAttendanceData] = useState<Record<string, Record<string, { worked: boolean; overtimeHours: string }>>>({});
  const [month, setMonth] = useState(() => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`; });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [RATES, setRates] = useState(DEFAULT_RATES);
  const [viewMode, setViewMode] = useState<"month" | "day">("month");
  const [selectedDay, setSelectedDay] = useState<number>(new Date().getDate());

  // Assistant states
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [fillRangeStart, setFillRangeStart] = useState(1);
  const [fillRangeEnd, setFillRangeEnd] = useState(15);
  const [copyFromDay, setCopyFromDay] = useState(1);
  const [copyToDay, setCopyToDay] = useState(2);
  const [templateWorked, setTemplateWorked] = useState(true);
  const [templateOvertime, setTemplateOvertime] = useState("0");
  const [selectedEmployees, setSelectedEmployees] = useState<Set<number>>(new Set());
  const [filterType, setFilterType] = useState<"all" | "worker" | "laborer">("all");

  const year = parseInt(month.split("-")[0]);
  const monthNum = parseInt(month.split("-")[1]);
  const daysInMonth = new Date(year, monthNum, 0).getDate();

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((s) => {
      setRates({ worker: { dailyWage: parseFloat(s.workerDailyWage || "150"), overtimeRate: parseFloat(s.workerOvertimeRate || "16.66") }, laborer: { dailyWage: parseFloat(s.laborerDailyWage || "100"), overtimeRate: parseFloat(s.laborerOvertimeRate || "11.11") } });
    }).catch(() => {});
  }, []);

  const fetchEmployees = useCallback(async () => {
    try { const res = await fetch("/api/employees"); const data = await res.json(); setEmployees(data.filter((e: Employee) => e.status === "Active")); } catch (e) { console.error(e); }
  }, []);

  const fetchAttendance = useCallback(async () => {
    try {
      const res = await fetch(`/api/attendance?month=${month}`);
      const data: AttendanceRecord[] = await res.json();
      const organized: Record<string, Record<string, { worked: boolean; overtimeHours: string }>> = {};
      data.forEach((r) => { if (!organized[r.employeeId]) organized[r.employeeId] = {}; organized[r.employeeId][r.date] = { worked: r.worked, overtimeHours: r.overtimeHours }; });
      setAttendanceData(organized);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }, [month]);

  useEffect(() => { setLoading(true); fetchEmployees(); fetchAttendance(); }, [month, fetchEmployees, fetchAttendance]);

  const handleWorkedChange = (eid: number, day: number, worked: boolean) => {
    const ds = `${year}-${String(monthNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setAttendanceData((p) => ({ ...p, [eid]: { ...p[eid], [ds]: { worked, overtimeHours: p[eid]?.[ds]?.overtimeHours || "0" } } }));
  };

  const handleOvertimeChange = (eid: number, day: number, hours: string) => {
    const ds = `${year}-${String(monthNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setAttendanceData((p) => ({ ...p, [eid]: { ...p[eid], [ds]: { worked: p[eid]?.[ds]?.worked || false, overtimeHours: hours } } }));
  };

  const setDayData = (eid: number, day: number, worked: boolean, overtimeHours: string) => {
    const ds = `${year}-${String(monthNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setAttendanceData((p) => ({ ...p, [eid]: { ...p[eid], [ds]: { worked, overtimeHours } } }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const records = [];
      for (const emp of employees) {
        for (let day = 1; day <= daysInMonth; day++) {
          const ds = `${year}-${String(monthNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const r = attendanceData[emp.id]?.[ds];
          if (r) records.push({ employeeId: emp.id, date: ds, worked: r.worked, overtimeHours: r.overtimeHours || "0" });
        }
      }
      for (let i = 0; i < records.length; i += 50) {
        await fetch("/api/attendance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(records.slice(i, i + 50)) });
      }
      alert("Attendance saved successfully!");
      fetchAttendance();
    } catch { alert("Error saving attendance."); }
    finally { setSaving(false); }
  };

  // ============ ASSISTANT ACTIONS ============

  const getTargetEmployees = () => {
    let emps = employees;
    if (filterType !== "all") emps = emps.filter((e) => e.type === filterType);
    if (selectedEmployees.size > 0) emps = emps.filter((e) => selectedEmployees.has(e.id));
    return emps;
  };

  const actionFillRange = () => {
    const emps = getTargetEmployees();
    for (const emp of emps) {
      for (let d = fillRangeStart; d <= Math.min(fillRangeEnd, daysInMonth); d++) {
        setDayData(emp.id, d, templateWorked, templateOvertime);
      }
    }
  };

  const actionFillWorkdays = () => {
    const emps = getTargetEmployees();
    for (const emp of emps) {
      for (let d = fillRangeStart; d <= Math.min(fillRangeEnd, daysInMonth); d++) {
        const dow = new Date(year, monthNum - 1, d).getDay();
        const isWeekend = dow === 5 || dow === 6; // Fri/Sat
        if (!isWeekend) {
          setDayData(emp.id, d, templateWorked, templateOvertime);
        }
      }
    }
  };

  const actionClearRange = () => {
    const emps = getTargetEmployees();
    for (const emp of emps) {
      for (let d = fillRangeStart; d <= Math.min(fillRangeEnd, daysInMonth); d++) {
        setDayData(emp.id, d, false, "0");
      }
    }
  };

  const actionCopyDay = () => {
    const emps = getTargetEmployees();
    for (const emp of emps) {
      const fromDs = `${year}-${String(monthNum).padStart(2, "0")}-${String(copyFromDay).padStart(2, "0")}`;
      const fromData = attendanceData[emp.id]?.[fromDs];
      if (fromData) {
        setDayData(emp.id, copyToDay, fromData.worked, fromData.overtimeHours);
      }
    }
  };

  const actionFillAllMonth = () => {
    const emps = getTargetEmployees();
    for (const emp of emps) {
      for (let d = 1; d <= daysInMonth; d++) {
        const dow = new Date(year, monthNum - 1, d).getDay();
        const isWeekend = dow === 5 || dow === 6;
        if (!isWeekend) {
          const ds = `${year}-${String(monthNum).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const existing = attendanceData[emp.id]?.[ds];
          if (!existing || !existing.worked) {
            setDayData(emp.id, d, true, "0");
          }
        }
      }
    }
  };

  const toggleEmployee = (id: number) => {
    setSelectedEmployees((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAllEmployees = () => {
    if (selectedEmployees.size === employees.length) {
      setSelectedEmployees(new Set());
    } else {
      setSelectedEmployees(new Set(employees.map((e) => e.id)));
    }
  };

  const calcStats = (eid: number) => {
    const d = attendanceData[eid] || {};
    let wd = 0, ot = 0;
    for (let day = 1; day <= daysInMonth; day++) { const ds = `${year}-${String(monthNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`; if (d[ds]?.worked) wd++; ot += parseFloat(d[ds]?.overtimeHours || "0"); }
    return { workedDays: wd, totalOvertimeHours: Math.round(ot * 100) / 100 };
  };

  const calcSalary = (emp: Employee) => {
    const s = calcStats(emp.id);
    const r = RATES[emp.type as keyof typeof RATES] || RATES.worker;
    const reg = s.workedDays * r.dailyWage;
    const otPay = Math.round(s.totalOvertimeHours * r.overtimeRate * 100) / 100;
    return { ...s, regularSalary: reg, overtimeSalary: otPay, totalSalary: Math.round((reg + otPay) * 100) / 100 };
  };

  if (loading) return <div className="p-8 flex items-center justify-center h-64 text-slate-400">Loading...</div>;

  const filteredEmployees = filterType === "all" ? employees : employees.filter((e) => e.type === filterType);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="section-title">Attendance</h1>
          <p className="section-subtitle">Daily work and overtime tracking</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input-modern w-auto" />
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
            {saving ? "Saving..." : "Save All"}
          </button>
        </div>
      </div>

      {/* View Mode + Assistant Toggle */}
      <div className="flex items-center gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button onClick={() => setViewMode("month")} className={`px-4 py-2 rounded-lg text-sm transition-all ${viewMode === "month" ? "tab-active" : "tab-inactive"}`}>📅 Month View</button>
          <button onClick={() => setViewMode("day")} className={`px-4 py-2 rounded-lg text-sm transition-all ${viewMode === "day" ? "tab-active" : "tab-inactive"}`}>📆 Day View</button>
        </div>
        <button onClick={() => setAssistantOpen(!assistantOpen)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${assistantOpen ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
          🪄 Attendance Assistant
        </button>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-xs text-slate-400">Filter:</span>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value as "all" | "worker" | "laborer")} className="select-modern w-auto text-xs py-1.5">
            <option value="all">All</option>
            <option value="worker">Workers</option>
            <option value="laborer">Laborers</option>
          </select>
        </div>
      </div>

      {/* ============ ATTENDANCE ASSISTANT ============ */}
      {assistantOpen && (
        <div className="card p-6 mb-6 border-2 border-emerald-200 bg-emerald-50/20">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">🪄 Attendance Assistant</h3>
            <span className="text-[10px] text-slate-400 font-medium">Time-saving tools for bulk entry</span>
          </div>

          {/* Employee Selector */}
          <div className="mb-5 p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Apply to</h4>
              <button onClick={selectAllEmployees} className="text-xs text-emerald-600 font-medium hover:text-emerald-700">
                {selectedEmployees.size === employees.length ? "Deselect All" : "Select All"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {employees.map((e) => (
                <button
                  key={e.id}
                  onClick={() => toggleEmployee(e.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedEmployees.has(e.id)
                      ? e.type === "worker" ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300" : "bg-violet-100 text-violet-700 ring-1 ring-violet-300"
                      : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                  }`}
                >
                  {selectedEmployees.has(e.id) ? "✓" : ""} {e.employeeCode} {e.name}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 mt-2">
              {selectedEmployees.size === 0 ? "No employees selected — actions will apply to ALL" : `${selectedEmployees.size} employee(s) selected`}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Quick Fill: All Present for Workdays */}
            <div className="p-4 bg-white rounded-xl border border-slate-200">
              <h4 className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-3">⚡ Quick: Fill All Workdays</h4>
              <p className="text-[11px] text-slate-500 mb-3">Mark everyone present for all workdays in the month (skips Fri & Sat). Only fills empty days.</p>
              <button onClick={actionFillAllMonth} className="w-full btn-primary text-xs py-2">Fill All Workdays Present</button>
            </div>

            {/* Fill Range */}
            <div className="p-4 bg-white rounded-xl border border-slate-200">
              <h4 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-3">📅 Fill Day Range</h4>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-slate-500">Days</span>
                <input type="number" value={fillRangeStart} onChange={(e) => setFillRangeStart(parseInt(e.target.value) || 1)} min={1} max={daysInMonth} className="input-modern w-16 text-center text-xs py-1.5" />
                <span className="text-xs text-slate-400">to</span>
                <input type="number" value={fillRangeEnd} onChange={(e) => setFillRangeEnd(parseInt(e.target.value) || 1)} min={1} max={daysInMonth} className="input-modern w-16 text-center text-xs py-1.5" />
              </div>
              <div className="flex items-center gap-2 mb-3">
                <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input type="checkbox" checked={templateWorked} onChange={(e) => setTemplateWorked(e.target.checked)} className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-500" />
                  Present
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-500">OT:</span>
                  <input type="number" value={templateOvertime} onChange={(e) => setTemplateOvertime(e.target.value)} min="0" step="0.5" className="input-modern w-14 text-center text-xs py-1" />
                  <span className="text-[10px] text-slate-400">hrs</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={actionFillRange} className="flex-1 btn-primary text-xs py-2">Fill All Days</button>
                <button onClick={actionFillWorkdays} className="flex-1 text-xs py-2 px-3 rounded-xl font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors">Workdays Only</button>
              </div>
            </div>

            {/* Copy Day */}
            <div className="p-4 bg-white rounded-xl border border-slate-200">
              <h4 className="text-xs font-semibold text-violet-700 uppercase tracking-wider mb-3">📋 Copy Day</h4>
              <p className="text-[11px] text-slate-500 mb-3">Copy attendance from one day to another</p>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-slate-500">From</span>
                <select value={copyFromDay} onChange={(e) => setCopyFromDay(parseInt(e.target.value))} className="select-modern w-auto text-xs py-1.5">
                  {Array.from({ length: daysInMonth }, (_, i) => <option key={i + 1} value={i + 1}>Day {i + 1}</option>)}
                </select>
                <span className="text-xs text-slate-400">→</span>
                <span className="text-xs text-slate-500">To</span>
                <select value={copyToDay} onChange={(e) => setCopyToDay(parseInt(e.target.value))} className="select-modern w-auto text-xs py-1.5">
                  {Array.from({ length: daysInMonth }, (_, i) => <option key={i + 1} value={i + 1}>Day {i + 1}</option>)}
                </select>
              </div>
              <button onClick={actionCopyDay} className="w-full text-xs py-2 px-3 rounded-xl font-medium bg-violet-50 text-violet-700 hover:bg-violet-100 transition-colors">Copy Attendance</button>
            </div>
          </div>

          {/* Clear / Danger */}
          <div className="mt-4 flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Clear range:</span>
              <span className="text-xs text-slate-500 font-medium">Days {fillRangeStart}–{fillRangeEnd}</span>
            </div>
            <button onClick={actionClearRange} className="text-xs py-1.5 px-3 rounded-lg font-medium bg-red-50 text-red-600 hover:bg-red-100 transition-colors">Clear Range (Absent)</button>
          </div>
        </div>
      )}

      {/* ============ DAY VIEW ============ */}
      {viewMode === "day" && (
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-sm font-medium text-slate-700">Day:</span>
            <div className="flex items-center gap-1">
              <button onClick={() => setSelectedDay(Math.max(1, selectedDay - 1))} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
              </button>
              <select value={selectedDay} onChange={(e) => setSelectedDay(parseInt(e.target.value))} className="select-modern w-auto text-center">
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const d = i + 1;
                  const dow = new Date(year, monthNum - 1, d).getDay();
                  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
                  const isWeekend = dow === 5 || dow === 6;
                  return <option key={d} value={d} className={isWeekend ? "text-red-500" : ""}>Day {d} ({dayNames[dow]}){isWeekend ? " — Weekend" : ""}</option>;
                })}
              </select>
              <button onClick={() => setSelectedDay(Math.min(daysInMonth, selectedDay + 1))} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>
            <span className="text-xs text-slate-400">
              {new Date(year, monthNum - 1, selectedDay).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
            </span>
          </div>

          {/* Day Quick Actions */}
          <div className="flex items-center gap-2 mb-4">
            <button onClick={() => filteredEmployees.forEach((e) => handleWorkedChange(e.id, selectedDay, true))} className="btn-primary text-xs py-2">✓ All Present</button>
            <button onClick={() => filteredEmployees.forEach((e) => handleWorkedChange(e.id, selectedDay, false))} className="btn-danger text-xs py-2">✗ All Absent</button>
            <button onClick={() => {
              const ot = prompt("Enter overtime hours for all employees on this day:", "0");
              if (ot !== null) filteredEmployees.forEach((e) => { handleWorkedChange(e.id, selectedDay, true); handleOvertimeChange(e.id, selectedDay, ot); });
            }} className="text-xs py-2 px-3 rounded-xl font-medium bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">⏰ Set Same OT for All</button>
          </div>

          {/* Day Grid */}
          <div className="card overflow-hidden">
            <table className="w-full table-modern">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th className="text-center">ID</th>
                  <th className="text-center">Present?</th>
                  <th className="text-center">Overtime Hours</th>
                  <th className="text-right">Day Pay</th>
                  <th className="text-right">OT Pay</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-16 text-slate-400">No employees</td></tr>
                ) : filteredEmployees.map((emp) => {
                  const ds = `${year}-${String(monthNum).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;
                  const rec = attendanceData[emp.id]?.[ds];
                  const isWorked = rec?.worked || false;
                  const otHrs = rec?.overtimeHours || "0";
                  const r = RATES[emp.type as keyof typeof RATES] || RATES.worker;
                  const dayPay = isWorked ? r.dailyWage : 0;
                  const otPay = Math.round(parseFloat(otHrs || "0") * r.overtimeRate * 100) / 100;

                  return (
                    <tr key={emp.id} className={isWorked ? "bg-emerald-50/30" : ""}>
                      <td className="font-medium text-slate-900">{emp.name}</td>
                      <td className="text-center"><span className={emp.type === "worker" ? "badge-worker" : "badge-laborer"}>{emp.employeeCode}</span></td>
                      <td className="text-center">
                        <button
                          onClick={() => handleWorkedChange(emp.id, selectedDay, !isWorked)}
                          className={`inline-flex items-center justify-center w-16 py-2 rounded-xl text-sm font-semibold transition-all ${
                            isWorked
                              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              : "bg-red-50 text-red-400 hover:bg-red-100"
                          }`}
                        >
                          {isWorked ? "✓ Present" : "✗ Absent"}
                        </button>
                      </td>
                      <td className="text-center">
                        <input
                          type="number"
                          value={otHrs === "0" ? "" : otHrs}
                          onChange={(e) => handleOvertimeChange(emp.id, selectedDay, e.target.value)}
                          placeholder="0"
                          min="0" max="24" step="0.5"
                          className="input-modern w-20 text-center text-sm py-1.5"
                        />
                      </td>
                      <td className="text-right font-medium text-slate-700">{dayPay > 0 ? dayPay.toLocaleString() : "—"}</td>
                      <td className="text-right font-medium text-amber-600">{otPay > 0 ? otPay.toLocaleString() : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============ MONTH VIEW ============ */}
      {viewMode === "month" && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-max">
              <thead>
                <tr className="bg-slate-50/80">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase sticky left-0 bg-slate-50 z-10 min-w-[150px]">Employee</th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-slate-500 uppercase min-w-[50px]">Type</th>
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const d = i + 1;
                    const dow = new Date(year, monthNum - 1, d).getDay();
                    const isWeekend = dow === 5 || dow === 6;
                    return (
                      <th key={d} className={`px-0.5 py-2 text-center min-w-[40px] ${isWeekend ? "bg-red-50/80" : ""}`}>
                        <div className={`text-[9px] font-bold ${isWeekend ? "text-red-400" : "text-slate-400"}`}>{d}</div>
                      </th>
                    );
                  })}
                  <th className="px-3 py-3 text-center text-xs font-semibold text-emerald-600 uppercase bg-emerald-50/80 min-w-[45px]">Days</th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-amber-600 uppercase bg-amber-50/80 min-w-[45px]">OT</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase bg-slate-50/80 min-w-[80px]">Regular</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase bg-slate-50/80 min-w-[80px]">OT Pay</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold text-emerald-600 uppercase bg-emerald-50/80 min-w-[90px]">Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.length === 0 ? (
                  <tr><td colSpan={daysInMonth + 7} className="text-center py-16 text-slate-400">No active employees</td></tr>
                ) : filteredEmployees.map((emp) => {
                  const sal = calcSalary(emp);
                  return (
                    <tr key={emp.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                      <td className="px-4 py-2 text-sm sticky left-0 bg-white z-10 border-r border-slate-100">
                        <div className="font-medium text-slate-900">{emp.name}</div>
                        <div className="text-[10px] text-emerald-600 font-mono">{emp.employeeCode}</div>
                      </td>
                      <td className="px-3 py-2 text-center"><span className={emp.type === "worker" ? "badge-worker" : "badge-laborer"}>{emp.type === "worker" ? "W" : "L"}</span></td>
                      {Array.from({ length: daysInMonth }, (_, i) => {
                        const day = i + 1;
                        const ds = `${year}-${String(monthNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                        const rec = attendanceData[emp.id]?.[ds];
                        const dow = new Date(year, monthNum - 1, day).getDay();
                        const isWeekend = dow === 5 || dow === 6;
                        return (
                          <td key={day} className={`px-0.5 py-1 ${isWeekend ? "bg-red-50/20" : ""}`}>
                            <div className="flex flex-col items-center gap-0.5">
                              <input type="checkbox" checked={rec?.worked || false} onChange={(e) => handleWorkedChange(emp.id, day, e.target.checked)} className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-500 focus:ring-emerald-400 cursor-pointer" />
                              <input type="number" value={rec?.overtimeHours === "0" ? "" : rec?.overtimeHours || ""} onChange={(e) => handleOvertimeChange(emp.id, day, e.target.value)} placeholder="—" min="0" max="24" step="0.5" className="w-8 text-[9px] text-center bg-slate-50 border border-slate-200 rounded py-0.5 focus:ring-1 focus:ring-amber-400 focus:border-amber-400 outline-none" />
                            </div>
                          </td>
                        );
                      })}
                      <td className="px-3 py-2 text-center text-sm font-bold text-emerald-600 bg-emerald-50/50">{sal.workedDays}</td>
                      <td className="px-3 py-2 text-center text-sm font-bold text-amber-600 bg-amber-50/50">{sal.totalOvertimeHours}</td>
                      <td className="px-3 py-2 text-right text-sm text-slate-600">{sal.regularSalary.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right text-sm text-slate-600">{sal.overtimeSalary.toLocaleString()}</td>
                      <td className="px-3 py-2 text-right text-sm font-bold text-emerald-600 bg-emerald-50/50">{sal.totalSalary.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
