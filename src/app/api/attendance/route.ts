import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees } from "@/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get("employeeId");
    const month = searchParams.get("month"); // format: YYYY-MM
    const startDate = searchParams.get("startDate"); // format: YYYY-MM-DD
    const endDate = searchParams.get("endDate"); // format: YYYY-MM-DD

    if (employeeId && month) {
      const year = parseInt(month.split("-")[0]);
      const m = parseInt(month.split("-")[1]);
      const firstDay = `${year}-${String(m).padStart(2, "0")}-01`;
      const lastDay = `${year}-${String(m).padStart(2, "0")}-${new Date(year, m, 0).getDate()}`;

      const result = await db.select()
        .from(attendance)
        .where(and(
          eq(attendance.employeeId, parseInt(employeeId)),
          gte(attendance.date, firstDay),
          lte(attendance.date, lastDay)
        ))
        .orderBy(attendance.date);
      return NextResponse.json(result);
    }

    if (month) {
      const year = parseInt(month.split("-")[0]);
      const m = parseInt(month.split("-")[1]);
      const firstDay = `${year}-${String(m).padStart(2, "0")}-01`;
      const lastDay = `${year}-${String(m).padStart(2, "0")}-${new Date(year, m, 0).getDate()}`;

      const result = await db.select({
        id: attendance.id,
        employeeId: attendance.employeeId,
        date: attendance.date,
        worked: attendance.worked,
        overtimeHours: attendance.overtimeHours,
        employeeName: employees.name,
        employeeType: employees.type,
      })
        .from(attendance)
        .innerJoin(employees, eq(attendance.employeeId, employees.id))
        .where(and(
          gte(attendance.date, firstDay),
          lte(attendance.date, lastDay)
        ))
        .orderBy(attendance.employeeId, attendance.date);
      return NextResponse.json(result);
    }

    if (startDate && endDate) {
      const result = await db.select({
        id: attendance.id,
        employeeId: attendance.employeeId,
        date: attendance.date,
        worked: attendance.worked,
        overtimeHours: attendance.overtimeHours,
        employeeName: employees.name,
        employeeType: employees.type,
      })
        .from(attendance)
        .innerJoin(employees, eq(attendance.employeeId, employees.id))
        .where(and(
          gte(attendance.date, startDate),
          lte(attendance.date, endDate)
        ))
        .orderBy(attendance.employeeId, attendance.date);
      return NextResponse.json(result);
    }

    const result = await db.select({
      id: attendance.id,
      employeeId: attendance.employeeId,
      date: attendance.date,
      worked: attendance.worked,
      overtimeHours: attendance.overtimeHours,
      employeeName: employees.name,
      employeeType: employees.type,
    })
      .from(attendance)
      .innerJoin(employees, eq(attendance.employeeId, employees.id))
      .orderBy(attendance.employeeId, attendance.date);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching attendance:", error);
    return NextResponse.json({ error: "Failed to fetch attendance" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Support batch upsert
    if (Array.isArray(body)) {
      const results = [];
      for (const item of body) {
        const { employeeId, date, worked, overtimeHours } = item;
        if (!employeeId || !date) continue;

        // Check if record exists
        const existing = await db.select().from(attendance)
          .where(and(eq(attendance.employeeId, employeeId), eq(attendance.date, date)));

        if (existing.length > 0) {
          // Update existing
          const result = await db.update(attendance)
            .set({
              worked: worked !== undefined ? worked : existing[0].worked,
              overtimeHours: overtimeHours !== undefined ? String(overtimeHours) : existing[0].overtimeHours,
            })
            .where(eq(attendance.id, existing[0].id))
            .returning();
          results.push(result[0]);
        } else {
          // Insert new
          const result = await db.insert(attendance).values({
            employeeId,
            date,
            worked: worked || false,
            overtimeHours: String(overtimeHours || 0),
          }).returning();
          results.push(result[0]);
        }
      }
      return NextResponse.json(results, { status: 201 });
    }

    // Single upsert
    const { employeeId, date, worked, overtimeHours } = body;

    if (!employeeId || !date) {
      return NextResponse.json({ error: "Employee ID and date are required" }, { status: 400 });
    }

    const existing = await db.select().from(attendance)
      .where(and(eq(attendance.employeeId, employeeId), eq(attendance.date, date)));

    if (existing.length > 0) {
      const result = await db.update(attendance)
        .set({
          worked: worked !== undefined ? worked : existing[0].worked,
          overtimeHours: overtimeHours !== undefined ? String(overtimeHours) : existing[0].overtimeHours,
        })
        .where(eq(attendance.id, existing[0].id))
        .returning();
      return NextResponse.json(result[0]);
    }

    const result = await db.insert(attendance).values({
      employeeId,
      date,
      worked: worked || false,
      overtimeHours: String(overtimeHours || 0),
    }).returning();

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    console.error("Error creating/updating attendance:", error);
    return NextResponse.json({ error: "Failed to create/update attendance" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get("employeeId");
    const month = searchParams.get("month");

    if (employeeId && month) {
      const year = parseInt(month.split("-")[0]);
      const m = parseInt(month.split("-")[1]);
      const firstDay = `${year}-${String(m).padStart(2, "0")}-01`;
      const lastDay = `${year}-${String(m).padStart(2, "0")}-${new Date(year, m, 0).getDate()}`;

      await db.delete(attendance).where(and(
        eq(attendance.employeeId, parseInt(employeeId)),
        gte(attendance.date, firstDay),
        lte(attendance.date, lastDay)
      ));
      return NextResponse.json({ message: "Attendance records deleted" });
    }

    return NextResponse.json({ error: "Employee ID and month are required" }, { status: 400 });
  } catch (error) {
    console.error("Error deleting attendance:", error);
    return NextResponse.json({ error: "Failed to delete attendance" }, { status: 500 });
  }
}
