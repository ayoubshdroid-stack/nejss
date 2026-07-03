import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const status = searchParams.get("status");

    const conditions = [];
    if (type) conditions.push(eq(employees.type, type));
    if (status) conditions.push(eq(employees.status, status));

    const result = conditions.length > 0
      ? await db.select().from(employees).where(and(...conditions)).orderBy(desc(employees.id))
      : await db.select().from(employees).orderBy(desc(employees.id));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching employees:", error);
    return NextResponse.json({ error: "Failed to fetch employees" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { employeeCode, name, phone, position, startDate, status, type, cinNumber, cnssNumber } = body;

    if (!name || !type || !employeeCode) {
      return NextResponse.json({ error: "Employee code, name and type are required" }, { status: 400 });
    }

    // Check if employee code already exists
    const existing = await db.select().from(employees).where(eq(employees.employeeCode, employeeCode));
    if (existing.length > 0) {
      return NextResponse.json({ error: "Employee code already exists" }, { status: 409 });
    }

    const result = await db.insert(employees).values({
      employeeCode,
      name,
      phone: phone || null,
      position: position || null,
      startDate: startDate || null,
      status: status || "Active",
      type,
      cinNumber: cinNumber || null,
      cnssNumber: cnssNumber || null,
    }).returning();

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    console.error("Error creating employee:", error);
    return NextResponse.json({ error: "Failed to create employee" }, { status: 500 });
  }
}
