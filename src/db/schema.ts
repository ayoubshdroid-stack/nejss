import { pgTable, serial, text, date, boolean, numeric, timestamp, integer } from "drizzle-orm/pg-core";

export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  employeeCode: text("employee_code").notNull(), // Custom fixed ID like W-001, L-001
  name: text("name").notNull(),
  phone: text("phone"),
  position: text("position"),
  startDate: date("start_date"),
  status: text("status").notNull().default("Active"),
  type: text("type").notNull().default("worker"), // "worker" or "laborer"
  cinNumber: text("cin_number"), // National Identity Card
  cnssNumber: text("cnss_number"), // Social Security Number
  createdAt: timestamp("created_at").defaultNow(),
});

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  worked: boolean("worked").notNull().default(false),
  overtimeHours: numeric("overtime_hours").notNull().default("0"),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  companyName: text("company_name").notNull().default("PayrollPro Company"),
  companyAddress: text("company_address"),
  companyPhone: text("company_phone"),
  companyEmail: text("company_email"),
  workerDailyWage: numeric("worker_daily_wage").notNull().default("150"),
  workerOvertimeRate: numeric("worker_overtime_rate").notNull().default("16.66"),
  laborerDailyWage: numeric("laborer_daily_wage").notNull().default("100"),
  laborerOvertimeRate: numeric("laborer_overtime_rate").notNull().default("11.11"),
  currency: text("currency").notNull().default("MAD"),
  workingHoursPerDay: numeric("working_hours_per_day").notNull().default("8"),
  weekendDay1: text("weekend_day1").notNull().default("5"),
  weekendDay2: text("weekend_day2").notNull().default("6"),
  firstHalfEndDay: integer("first_half_end_day").notNull().default(15),
  updatedAt: timestamp("updated_at").defaultNow(),
});
