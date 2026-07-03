"use client";

import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";

interface DashboardData {
  month: string;
  companyName: string;
  totalWorkers: number;
  totalLaborers: number;
  totalEmployees: number;
  totalPayroll: number;
  totalOvertimeCost: number;
  averageSalary: number;
  highestSalary: number;
  lowestSalary: number;
  totalWorkedDays: number;
  payrollByType: { worker: number; laborer: number };
  overtimeByType: { worker: number; laborer: number };
  employees: Array<{
    id: number;
    name: string;
    employeeCode: string;
    type: string;
    workedDays: number;
    overtimeHours: number;
    regularPay: number;
    overtimePay: number;
    totalSalary: number;
  }>;
}

const PIE_COLORS = ["#22c55e", "#8b5cf6"];

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, [month]);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard?month=${month}`);
      const json = await res.json();
      setData(json);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-3 text-slate-400">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
            Loading dashboard...
          </div>
        </div>
      </div>
    );
  }

  const payrollByTypeData = [
    { name: "Workers", value: data.payrollByType.worker },
    { name: "Laborers", value: data.payrollByType.laborer },
  ];

  const topEarners = [...data.employees]
    .sort((a, b) => b.totalSalary - a.totalSalary)
    .slice(0, 5);

  const barChartData = data.employees.slice(0, 10).map((e) => ({
    name: e.name.length > 10 ? e.name.substring(0, 10) + "…" : e.name,
    "Regular Pay": e.regularPay,
    "Overtime Pay": e.overtimePay,
  }));

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title">Dashboard</h1>
          <p className="section-subtitle">Payroll overview and analytics</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="input-modern w-auto"
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="stat-card group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center group-hover:bg-emerald-100 transition-colors">
              <span className="text-lg">👷</span>
            </div>
            <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md uppercase">Active</span>
          </div>
          <p className="text-3xl font-bold text-slate-900 tracking-tight">{data.totalWorkers}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Workers</p>
        </div>

        <div className="stat-card group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center group-hover:bg-violet-100 transition-colors">
              <span className="text-lg">🔧</span>
            </div>
            <span className="text-[10px] font-semibold text-violet-600 bg-violet-50 px-2 py-1 rounded-md uppercase">Active</span>
          </div>
          <p className="text-3xl font-bold text-slate-900 tracking-tight">{data.totalLaborers}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Laborers</p>
        </div>

        <div className="stat-card group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
              <span className="text-lg">💰</span>
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 tracking-tight">{data.totalPayroll.toLocaleString()}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Total Payroll (MAD)</p>
        </div>

        <div className="stat-card group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center group-hover:bg-amber-100 transition-colors">
              <span className="text-lg">⏰</span>
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900 tracking-tight">{data.totalOvertimeCost.toLocaleString()}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Total Overtime (MAD)</p>
        </div>
      </div>

      {/* Second Row Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-5 text-white">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Avg Salary</p>
          <p className="text-xl font-bold mt-2">{data.averageSalary.toLocaleString()} <span className="text-sm text-slate-400">MAD</span></p>
        </div>
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-2xl p-5 text-white">
          <p className="text-xs font-medium text-emerald-200 uppercase tracking-wider">Highest</p>
          <p className="text-xl font-bold mt-2">{data.highestSalary.toLocaleString()} <span className="text-sm text-emerald-200">MAD</span></p>
        </div>
        <div className="bg-gradient-to-br from-rose-500 to-rose-600 rounded-2xl p-5 text-white">
          <p className="text-xs font-medium text-rose-200 uppercase tracking-wider">Lowest</p>
          <p className="text-xl font-bold mt-2">{data.lowestSalary.toLocaleString()} <span className="text-sm text-rose-200">MAD</span></p>
        </div>
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-5 text-white">
          <p className="text-xs font-medium text-blue-200 uppercase tracking-wider">Worked Days</p>
          <p className="text-xl font-bold mt-2">{data.totalWorkedDays} <span className="text-sm text-blue-200">total</span></p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Pie Chart */}
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-6">Payroll by Employee Type</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={payrollByTypeData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={100}
                paddingAngle={4}
                dataKey="value"
                stroke="none"
              >
                {payrollByTypeData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${Number(value).toLocaleString()} MAD`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart */}
        <div className="card p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-6">Salary Breakdown</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={barChartData} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" height={60} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(value) => `${Number(value).toLocaleString()} MAD`} />
              <Legend iconType="circle" iconSize={8} />
              <Bar dataKey="Regular Pay" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Overtime Pay" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Earners */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Top Earners</h3>
          <span className="text-xs text-slate-400 font-medium">{data.month}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full table-modern">
            <thead>
              <tr>
                <th>Employee</th>
                <th className="text-center">Type</th>
                <th className="text-center">Days</th>
                <th className="text-center">OT Hrs</th>
                <th className="text-right">Regular</th>
                <th className="text-right">Overtime</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {topEarners.map((emp, idx) => (
                <tr key={emp.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${idx === 0 ? 'bg-amber-100 text-amber-700' : idx === 1 ? 'bg-slate-200 text-slate-600' : idx === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>
                        {idx + 1}
                      </div>
                      <span className="font-medium text-slate-900">{emp.name}</span>
                    </div>
                  </td>
                  <td className="text-center">
                    <span className={emp.type === "worker" ? "badge-worker" : "badge-laborer"}>
                      {emp.type === "worker" ? "Worker" : "Laborer"}
                    </span>
                  </td>
                  <td className="text-center text-slate-600">{emp.workedDays}</td>
                  <td className="text-center text-slate-600">{emp.overtimeHours}</td>
                  <td className="text-right text-slate-600">{emp.regularPay.toLocaleString()}</td>
                  <td className="text-right text-slate-600">{emp.overtimePay.toLocaleString()}</td>
                  <td className="text-right font-semibold text-emerald-600">{emp.totalSalary.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
