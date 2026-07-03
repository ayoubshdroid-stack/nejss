"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import EmployeeForm from "@/components/EmployeeForm";

interface Employee {
  id: number;
  employeeCode: string;
  name: string;
  phone: string | null;
  position: string | null;
  startDate: string | null;
  status: string;
  type: string;
  cinNumber: string | null;
  cnssNumber: string | null;
}

export default function LaborersPage() {
  const [laborers, setLaborers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchLaborers = useCallback(async () => {
    try { const res = await fetch("/api/employees?type=laborer"); setLaborers(await res.json()); } catch (e) { console.error(e); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchLaborers(); }, [fetchLaborers]);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this laborer?")) return;
    await fetch(`/api/employees/${id}`, { method: "DELETE" });
    fetchLaborers();
  };

  const handleEdit = (emp: Employee) => { setEditingEmployee(emp); setShowForm(true); };
  const handleAdd = () => { setEditingEmployee(null); setShowForm(true); };
  const handleSave = () => { setShowForm(false); setEditingEmployee(null); fetchLaborers(); };

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setUploadResult(null);
    try {
      const text = await file.text();
      const lines = text.split("\n").filter((l) => l.trim());
      if (!lines.length) { setUploadResult("❌ File is empty"); setUploading(false); return; }
      let start = 0;
      if (lines[0].toLowerCase().includes("name")) start = 1;
      const items = [];
      for (let i = start; i < lines.length; i++) {
        const p = lines[i].split(",").map((v) => v.trim().replace(/^["']|["']$/g, ""));
        if (p[0]) items.push({ employeeCode: p[0], name: p[1] || "", cinNumber: p[2] || "", cnssNumber: p[3] || "", phone: p[4] || "", position: p[5] || "", startDate: p[6] || "", status: p[7] || "Active", type: "laborer" });
      }
      if (!items.length) { setUploadResult("❌ No valid data found"); setUploading(false); return; }
      let created = 0, errors = 0;
      for (const item of items) {
        try { const r = await fetch("/api/employees", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(item) }); if (r.ok) created++; else errors++; } catch { errors++; }
      }
      setUploadResult(`✅ Added ${created} laborer(s)${errors ? `, ${errors} failed` : ""}`);
      fetchLaborers();
    } catch { setUploadResult("❌ Error processing file"); }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ""; }
  };

  const filtered = laborers.filter((l) =>
    l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.employeeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (l.cinNumber && l.cinNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (l.position && l.position.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="section-title">Laborers</h1>
          <p className="section-subtitle">Manage laborers (خدام) — rates configurable in Settings</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowUpload(!showUpload)} className="btn-secondary flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>
            Upload CSV
          </button>
          <button onClick={handleAdd} className="btn-primary flex items-center gap-2" style={{background: "linear-gradient(to right, #8b5cf6, #7c3aed)"}}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
            Add Laborer
          </button>
        </div>
      </div>

      {showUpload && (
        <div className="card p-6 mb-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-2">Upload Laborers from CSV</h3>
          <p className="text-xs text-slate-500 mb-4">Format: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px] font-mono">ID, Name, CIN, CNSS, Phone, Position, StartDate, Status</code></p>
          <label className="flex flex-col items-center justify-center px-6 py-8 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-violet-300 hover:bg-violet-50/30 transition-all">
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3">
              <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
            </div>
            <p className="text-sm text-slate-600 font-medium">{uploading ? "Uploading..." : "Click to select CSV file"}</p>
            <input ref={fileInputRef} type="file" accept=".csv,.txt" onChange={handleCSVUpload} disabled={uploading} className="hidden" />
          </label>
          {uploadResult && <div className={`mt-3 p-3 rounded-xl text-sm font-medium ${uploadResult.startsWith("✅") ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{uploadResult}</div>}
          <pre className="mt-4 text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100 overflow-x-auto">{`ID,Name,CIN,CNSS,Phone,Position,Start Date,Status\nL-010,Hassan Idrissi,EF345678,2000000001,0671234567,Cleaner,2024-02-01,Active\nL-011,Karim Berrada,GH901234,2000000002,0672345678,Helper,,Active`}</pre>
        </div>
      )}

      <div className="mb-6">
        <div className="relative max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search by name, ID, CIN..." className="input-modern pl-10" />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full table-modern">
            <thead>
              <tr>
                <th>ID</th>
                <th>Full Name</th>
                <th>CIN</th>
                <th>CNSS</th>
                <th>Phone</th>
                <th>Position</th>
                <th>Start Date</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-16 text-slate-400"><div className="flex flex-col items-center gap-2"><span className="text-3xl">🔧</span><p className="text-sm">No laborers found</p></div></td></tr>
              ) : filtered.map((l) => (
                <tr key={l.id}>
                  <td className="font-mono text-xs font-semibold text-violet-600 bg-violet-50/50 rounded-l-lg">{l.employeeCode}</td>
                  <td className="font-medium text-slate-900">{l.name}</td>
                  <td className="font-mono text-xs text-slate-500">{l.cinNumber || "—"}</td>
                  <td className="font-mono text-xs text-slate-500">{l.cnssNumber || "—"}</td>
                  <td className="text-slate-500">{l.phone || "—"}</td>
                  <td className="text-slate-500">{l.position || "—"}</td>
                  <td className="text-slate-500">{l.startDate ? new Date(l.startDate).toLocaleDateString("en-GB") : "—"}</td>
                  <td className="text-center"><span className={l.status === "Active" ? "badge-active" : "badge-inactive"}>{l.status}</span></td>
                  <td className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button onClick={() => handleEdit(l)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-violet-600 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg></button>
                      <button onClick={() => handleDelete(l.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/50">
          <p className="text-xs text-slate-500 font-medium">{laborers.length} total laborers</p>
        </div>
      </div>

      {showForm && <EmployeeForm employeeType="laborer" employee={editingEmployee} onClose={() => { setShowForm(false); setEditingEmployee(null); }} onSave={handleSave} />}
    </div>
  );
}
