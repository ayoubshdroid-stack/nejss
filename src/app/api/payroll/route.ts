import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees, settings } from "@/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month"); // format: YYYY-MM
    const employeeId = searchParams.get("employeeId");

    if (!month) {
      return NextResponse.json({ error: "Month parameter is required (YYYY-MM)" }, { status: 400 });
    }

    const year = parseInt(month.split("-")[0]);
    const m = parseInt(month.split("-")[1]);
    const firstDay = `${year}-${String(m).padStart(2, "0")}-01`;
    const lastDay = `${year}-${String(m).padStart(2, "0")}-${new Date(year, m, 0).getDate()}`;

    // Fetch settings for rates
    const settingsData = await db.select().from(settings).limit(1);
    const s = settingsData[0] || {};
    const firstHalfEndDay = s.firstHalfEndDay || 15;
    const midDay = `${year}-${String(m).padStart(2, "0")}-${String(firstHalfEndDay).padStart(2, "0")}`;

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

    // Get all active employees
    const allEmployees = employeeId
      ? await db.select().from(employees).where(and(eq(employees.id, parseInt(employeeId)), eq(employees.status, "Active")))
      : await db.select().from(employees).where(eq(employees.status, "Active"));

    // Get attendance for the month
    const attendanceRecords = await db.select()
      .from(attendance)
      .where(and(
        gte(attendance.date, firstDay),
        lte(attendance.date, lastDay),
        ...(employeeId ? [eq(attendance.employeeId, parseInt(employeeId))] : [])
      ));

    const payroll = allEmployees.map((emp) => {
      const empAttendance = attendanceRecords.filter((a) => a.employeeId === emp.id);
      const rates = RATES[emp.type as keyof typeof RATES] || RATES.worker;

      // First half (1 to firstHalfEndDay)
      const firstHalfAttendance = empAttendance.filter((a) => a.date <= midDay);
      const firstHalfWorkedDays = firstHalfAttendance.filter((a) => a.worked).length;
      const firstHalfOvertimeHours = firstHalfAttendance.reduce((sum, a) => sum + parseFloat(a.overtimeHours || "0"), 0);
      const firstHalfRegularPay = firstHalfWorkedDays * rates.dailyWage;
      const firstHalfOvertimePay = Math.round(firstHalfOvertimeHours * rates.overtimeRate * 100) / 100;
      const firstHalfTotal = firstHalfRegularPay + firstHalfOvertimePay;

      // Second half (firstHalfEndDay+1 to end)
      const secondHalfAttendance = empAttendance.filter((a) => a.date > midDay);
      const secondHalfWorkedDays = secondHalfAttendance.filter((a) => a.worked).length;
      const secondHalfOvertimeHours = secondHalfAttendance.reduce((sum, a) => sum + parseFloat(a.overtimeHours || "0"), 0);
      const secondHalfRegularPay = secondHalfWorkedDays * rates.dailyWage;
      const secondHalfOvertimePay = Math.round(secondHalfOvertimeHours * rates.overtimeRate * 100) / 100;
      const secondHalfTotal = secondHalfRegularPay + secondHalfOvertimePay;

      // Monthly totals
      const totalWorkedDays = firstHalfWorkedDays + secondHalfWorkedDays;
      const totalOvertimeHours = Math.round((firstHalfOvertimeHours + secondHalfOvertimeHours) * 100) / 100;
      const totalRegularPay = firstHalfRegularPay + secondHalfRegularPay;
      const totalOvertimePay = Math.round((firstHalfOvertimePay + secondHalfOvertimePay) * 100) / 100;
      const totalSalary = totalRegularPay + totalOvertimePay;

      return {
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        employeeName: emp.name,
        employeeType: emp.type,
        phone: emp.phone,
        position: emp.position,
        cinNumber: emp.cinNumber,
        cnssNumber: emp.cnssNumber,
        firstHalf: {
          workedDays: firstHalfWorkedDays,
          overtimeHours: Math.round(firstHalfOvertimeHours * 100) / 100,
          regularPay: firstHalfRegularPay,
          overtimePay: firstHalfOvertimePay,
          total: Math.round(firstHalfTotal * 100) / 100,
        },
        secondHalf: {
          workedDays: secondHalfWorkedDays,
          overtimeHours: Math.round(secondHalfOvertimeHours * 100) / 100,
          regularPay: secondHalfRegularPay,
          overtimePay: secondHalfOvertimePay,
          total: Math.round(secondHalfTotal * 100) / 100,
        },
        monthly: {
          workedDays: totalWorkedDays,
          overtimeHours: totalOvertimeHours,
          regularPay: totalRegularPay,
          overtimePay: totalOvertimePay,
          totalSalary: Math.round(totalSalary * 100) / 100,
        },
      };
    });

    return NextResponse.json(payroll);
  } catch (error) {
    console.error("Error calculating payroll:", error);
    return NextResponse.json({ error: "Failed to calculate payroll" }, { status: 500 });
  }
}
