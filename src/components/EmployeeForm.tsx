"use client";

import { useState } from "react";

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

interface EmployeeFormProps {
  employeeType: "worker" | "laborer";
  employee?: Employee | null;
  onClose: () => void;
  onSave: () => void;
}

export default function EmployeeForm({ employeeType, employee, onClose, onSave }: EmployeeFormProps) {
  const [employeeCode, setEmployeeCode] = useState(employee?.employeeCode || "");
  const [name, setName] = useState(employee?.name || "");
  const [phone, setPhone] = useState(employee?.phone || "");
  const [position, setPosition] = useState(employee?.position || "");
  const [startDate, setStartDate] = useState(employee?.startDate || "");
  const [status, setStatus] = useState(employee?.status || "Active");
  const [cinNumber, setCinNumber] = useState(employee?.cinNumber || "");
  const [cnssNumber, setCnssNumber] = useState(employee?.cnssNumber || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isWorker = employeeType === "worker";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body = {
        employeeCode,
        name,
        phone: phone || null,
        position: position || null,
        startDate: startDate || null,
        status,
        type: employeeType,
        cinNumber: cinNumber || null,
        cnssNumber: cnssNumber || null,
      };
      if (employee) {
        const res = await fetch(`/api/employees/${employee.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!res.ok) { const d = await res.json(); setError(d.error || "Failed to update"); setSaving(false); return; }
      } else {
        const res = await fetch("/api/employees", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!res.ok) { const d = await res.json(); setError(d.error || "Failed to create"); setSaving(false); return; }
      }
      onSave();
    } catch (error) {
      console.error("Error saving employee:", error);
      setError("Network error");
    } finally {
      setSaving(false);
    }
  };

  const Field = ({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) => (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className={`px-6 py-5 sticky top-0 z-10 ${isWorker ? "bg-gradient-to-r from-emerald-500 to-emerald-600" : "bg-gradient-to-r from-violet-500 to-violet-600"}`}>
          <h2 className="text-lg font-semibold text-white">
            {employee ? "Edit" : "Add"} {isWorker ? "Worker" : "Laborer"}
          </h2>
          <p className="text-sm text-white/70 mt-0.5">{isWorker ? "عمال" : "خدام"}</p>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl font-medium">{error}</div>}

          <div className="grid grid-cols-2 gap-4">
            <Field label="Employee ID" required>
              <input type="text" value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} required className="input-modern font-mono" placeholder={isWorker ? "W-001" : "L-001"} />
            </Field>
            <Field label="Full Name" required>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="input-modern" placeholder="Full name" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="CIN Number">
              <input type="text" value={cinNumber} onChange={(e) => setCinNumber(e.target.value)} className="input-modern font-mono" placeholder="XX123456" />
            </Field>
            <Field label="CNSS Number">
              <input type="text" value={cnssNumber} onChange={(e) => setCnssNumber(e.target.value)} className="input-modern font-mono" placeholder="0000000000" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Phone">
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-modern" placeholder="06XXXXXXXX" />
            </Field>
            <Field label="Position">
              <input type="text" value={position} onChange={(e) => setPosition(e.target.value)} className="input-modern" placeholder="e.g. Mason" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Start Date">
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-modern" />
            </Field>
            <Field label="Status">
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="select-modern">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </Field>
          </div>

          <div className="flex gap-3 pt-3">
            <button type="submit" disabled={saving} className={`flex-1 text-white py-2.5 rounded-xl font-medium text-sm transition-all ${saving ? "opacity-50" : ""}`} style={{background: isWorker ? "linear-gradient(to right, #22c55e, #16a34a)" : "linear-gradient(to right, #8b5cf6, #7c3aed)"}}>
              {saving ? "Saving..." : employee ? "Update" : "Add Employee"}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
