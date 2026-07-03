import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const result = await db.select().from(settings).limit(1);
    if (result.length === 0) {
      // Create default settings
      const created = await db.insert(settings).values({}).returning();
      return NextResponse.json(created[0]);
    }
    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      companyName,
      companyAddress,
      companyPhone,
      companyEmail,
      workerDailyWage,
      workerOvertimeRate,
      laborerDailyWage,
      laborerOvertimeRate,
      currency,
      workingHoursPerDay,
      weekendDay1,
      weekendDay2,
      firstHalfEndDay,
    } = body;

    // Check if settings exist
    const existing = await db.select().from(settings).limit(1);

    if (existing.length === 0) {
      // Create new settings
      const created = await db.insert(settings).values({
        companyName: companyName || "PayrollPro Company",
        companyAddress: companyAddress || null,
        companyPhone: companyPhone || null,
        companyEmail: companyEmail || null,
        workerDailyWage: String(workerDailyWage || 150),
        workerOvertimeRate: String(workerOvertimeRate || 16.66),
        laborerDailyWage: String(laborerDailyWage || 100),
        laborerOvertimeRate: String(laborerOvertimeRate || 11.11),
        currency: currency || "MAD",
        workingHoursPerDay: String(workingHoursPerDay || 8),
        weekendDay1: String(weekendDay1 ?? 5),
        weekendDay2: String(weekendDay2 ?? 6),
        firstHalfEndDay: firstHalfEndDay || 15,
      }).returning();
      return NextResponse.json(created[0]);
    }

    // Update existing settings
    const result = await db.update(settings)
      .set({
        ...(companyName !== undefined && { companyName }),
        ...(companyAddress !== undefined && { companyAddress }),
        ...(companyPhone !== undefined && { companyPhone }),
        ...(companyEmail !== undefined && { companyEmail }),
        ...(workerDailyWage !== undefined && { workerDailyWage: String(workerDailyWage) }),
        ...(workerOvertimeRate !== undefined && { workerOvertimeRate: String(workerOvertimeRate) }),
        ...(laborerDailyWage !== undefined && { laborerDailyWage: String(laborerDailyWage) }),
        ...(laborerOvertimeRate !== undefined && { laborerOvertimeRate: String(laborerOvertimeRate) }),
        ...(currency !== undefined && { currency }),
        ...(workingHoursPerDay !== undefined && { workingHoursPerDay: String(workingHoursPerDay) }),
        ...(weekendDay1 !== undefined && { weekendDay1: String(weekendDay1) }),
        ...(weekendDay2 !== undefined && { weekendDay2: String(weekendDay2) }),
        ...(firstHalfEndDay !== undefined && { firstHalfEndDay }),
        updatedAt: new Date(),
      })
      .where(eq(settings.id, existing[0].id))
      .returning();

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
