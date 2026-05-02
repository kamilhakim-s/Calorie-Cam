import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const calorieGoalsTable = pgTable("calorie_goals", {
  id: serial("id").primaryKey(),
  dailyCalories: integer("daily_calories").notNull().default(2000),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCalorieGoalSchema = createInsertSchema(calorieGoalsTable).omit({ id: true, updatedAt: true });
export type InsertCalorieGoal = z.infer<typeof insertCalorieGoalSchema>;
export type CalorieGoal = typeof calorieGoalsTable.$inferSelect;
