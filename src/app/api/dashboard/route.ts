import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees, settings } from "@/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month"); // format: YYYY-MM

    const now = new Date();
    const currentMonth = month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    const year = parseInt(currentMonth.split("-")[0]);
    const m = parseInt(currentMonth.split("-")[1]);
    const firstDay = `${year}-${String(m).padStart(2, "0")}-01`;
    const lastDay = `${year}-${String(m).padStart(2, "0")}-${new Date(year, m, 0).getDate()}`;

    // Fetch settings
    const settingsData = await db.select().from(settings).limit(1);
    const s = settingsData[0] || {};
    const RATES = {
      worker: {
        dailyWage: parseFloat(s.workerDailyWage || "150"),
        overtimeRate: parseFloat(s.workerOvertimeRate || "16.66"),
      },
      laborer: {
        dailyWage: parseFloat(s.laborerDailyWage || "100"),
        overtimeRate: parseFloat(s.laborerOvertimeRate || "11.11"),
      },
    };

    // Count employees by type
    const totalWorkers = (await db.select().from(employees).where(and(eq(employees.type, "worker"), eq(employees.status, "Active")))).length;
    const totalLaborers = (await db.select().from(employees).where(and(eq(employees.type, "laborer"), eq(employees.status, "Active")))).length;

    // Get all active employees
    const allEmployees = await db.select().from(employees).where(eq(employees.status, "Active"));

    // Get attendance for the month
    const attendanceRecords = await db.select()
      .from(attendance)
      .where(and(
        gte(attendance.date, firstDay),
        lte(attendance.date, lastDay)
      ));

    // Calculate payroll for each employee
    const payrollData = allEmployees.map((emp) => {
      const empAttendance = attendanceRecords.filter((a) => a.employeeId === emp.id);
      const rates = RATES[emp.type as keyof typeof RATES] || RATES.worker;

      const workedDays = empAttendance.filter((a) => a.worked).length;
      const overtimeHours = empAttendance.reduce((sum, a) => sum + parseFloat(a.overtimeHours || "0"), 0);
      const regularPay = workedDays * rates.dailyWage;
      const overtimePay = Math.round(overtimeHours * rates.overtimeRate * 100) / 100;
      const totalSalary = regularPay + overtimePay;

      return {
        id: emp.id,
        name: emp.name,
        type: emp.type,
        workedDays,
        overtimeHours: Math.round(overtimeHours * 100) / 100,
        regularPay,
        overtimePay,
        totalSalary: Math.round(totalSalary * 100) / 100,
      };
    });

    const totalPayroll = payrollData.reduce((sum, p) => sum + p.totalSalary, 0);
    const totalOvertimeCost = payrollData.reduce((sum, p) => sum + p.overtimePay, 0);
    const totalWorkedDays = payrollData.reduce((sum, p) => sum + p.workedDays, 0);
    const salaries = payrollData.map((p) => p.totalSalary);
    const averageSalary = salaries.length > 0 ? totalPayroll / salaries.length : 0;
    const highestSalary = salaries.length > 0 ? Math.max(...salaries) : 0;
    const lowestSalary = salaries.length > 0 ? Math.min(...salaries.filter((s2) => s2 > 0)) : 0;

    const workerPayroll = payrollData.filter((p) => p.type === "worker").reduce((sum, p) => sum + p.totalSalary, 0);
    const laborerPayroll = payrollData.filter((p) => p.type === "laborer").reduce((sum, p) => sum + p.totalSalary, 0);
    const workerOvertime = payrollData.filter((p) => p.type === "worker").reduce((sum, p) => sum + p.overtimePay, 0);
    const laborerOvertime = payrollData.filter((p) => p.type === "laborer").reduce((sum, p) => sum + p.overtimePay, 0);

    return NextResponse.json({
      month: currentMonth,
      companyName: s.companyName || "PayrollPro Company",
      totalWorkers,
      totalLaborers,
      totalEmployees: totalWorkers + totalLaborers,
      totalPayroll: Math.round(totalPayroll * 100) / 100,
      totalOvertimeCost: Math.round(totalOvertimeCost * 100) / 100,
      averageSalary: Math.round(averageSalary * 100) / 100,
      highestSalary: Math.round(highestSalary * 100) / 100,
      lowestSalary: Math.round(lowestSalary * 100) / 100,
      totalWorkedDays,
      payrollByType: {
        worker: Math.round(workerPayroll * 100) / 100,
        laborer: Math.round(laborerPayroll * 100) / 100,
      },
      overtimeByType: {
        worker: Math.round(workerOvertime * 100) / 100,
        laborer: Math.round(laborerOvertime * 100) / 100,
      },
      employees: payrollData,
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard data" }, { status: 500 });
  }
}
