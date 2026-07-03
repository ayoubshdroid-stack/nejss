import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await db.select().from(employees).where(eq(employees.id, parseInt(id)));
    if (result.length === 0) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("Error fetching employee:", error);
    return NextResponse.json({ error: "Failed to fetch employee" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { employeeCode, name, phone, position, startDate, status, type, cinNumber, cnssNumber } = body;

    // Check if new employee code conflicts with existing
    if (employeeCode) {
      const existing = await db.select().from(employees).where(eq(employees.employeeCode, employeeCode));
      if (existing.length > 0 && existing[0].id !== parseInt(id)) {
        return NextResponse.json({ error: "Employee code already exists" }, { status: 409 });
      }
    }

    const result = await db.update(employees)
      .set({
        ...(employeeCode !== undefined && { employeeCode }),
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone }),
        ...(position !== undefined && { position }),
        ...(startDate !== undefined && { startDate }),
        ...(status !== undefined && { status }),
        ...(type !== undefined && { type }),
        ...(cinNumber !== undefined && { cinNumber }),
        ...(cnssNumber !== undefined && { cnssNumber }),
      })
      .where(eq(employees.id, parseInt(id)))
      .returning();

    if (result.length === 0) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("Error updating employee:", error);
    return NextResponse.json({ error: "Failed to update employee" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await db.delete(employees).where(eq(employees.id, parseInt(id))).returning();
    if (result.length === 0) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Employee deleted successfully" });
  } catch (error) {
    console.error("Error deleting employee:", error);
    return NextResponse.json({ error: "Failed to delete employee" }, { status: 500 });
  }
}
