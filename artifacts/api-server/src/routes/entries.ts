import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, calorieEntriesTable, calorieGoalsTable } from "@workspace/db";
import {
  CreateEntryBody,
  DeleteEntryParams,
  ListEntriesQueryParams,
  GetDailySummaryQueryParams,
  GetHistoryQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getTodayDate(): string {
  return new Date().toISOString().split("T")[0];
}

router.get("/entries/summary", async (req, res): Promise<void> => {
  const parsed = GetDailySummaryQueryParams.safeParse(req.query);
  const date = parsed.success && parsed.data.date ? parsed.data.date : getTodayDate();

  const entries = await db
    .select()
    .from(calorieEntriesTable)
    .where(eq(calorieEntriesTable.date, date));

  const goals = await db.select().from(calorieGoalsTable).limit(1);
  const goal = goals[0]?.dailyCalories ?? 2000;

  const totalCalories = entries.reduce((sum, e) => sum + e.calories, 0);
  const breakdown = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
  for (const entry of entries) {
    breakdown[entry.mealType as keyof typeof breakdown] += entry.calories;
  }

  res.json({
    date,
    totalCalories,
    goal,
    remaining: goal - totalCalories,
    breakdownByMeal: breakdown,
    entryCount: entries.length,
  });
});

router.get("/entries/history", async (req, res): Promise<void> => {
  const parsed = GetHistoryQueryParams.safeParse(req.query);
  const days = parsed.success && parsed.data.days ? parsed.data.days : 7;

  const goals = await db.select().from(calorieGoalsTable).limit(1);
  const goal = goals[0]?.dailyCalories ?? 2000;

  const result = await db
    .select({
      date: calorieEntriesTable.date,
      totalCalories: sql<number>`cast(sum(${calorieEntriesTable.calories}) as int)`,
      entryCount: sql<number>`cast(count(*) as int)`,
    })
    .from(calorieEntriesTable)
    .where(
      sql`${calorieEntriesTable.date} >= to_char(current_date - interval '${sql.raw(String(days - 1))} days', 'YYYY-MM-DD')`
    )
    .groupBy(calorieEntriesTable.date)
    .orderBy(calorieEntriesTable.date);

  res.json(result.map((r) => ({ ...r, goal })));
});

router.get("/entries", async (req, res): Promise<void> => {
  const parsed = ListEntriesQueryParams.safeParse(req.query);
  const date = parsed.success && parsed.data.date ? parsed.data.date : getTodayDate();

  const entries = await db
    .select()
    .from(calorieEntriesTable)
    .where(eq(calorieEntriesTable.date, date))
    .orderBy(calorieEntriesTable.createdAt);

  res.json(
    entries.map((e) => ({
      ...e,
      createdAt: e.createdAt.toISOString(),
    }))
  );
});

router.post("/entries", async (req, res): Promise<void> => {
  const parsed = CreateEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [entry] = await db
    .insert(calorieEntriesTable)
    .values(parsed.data)
    .returning();

  res.status(201).json({ ...entry, createdAt: entry.createdAt.toISOString() });
});

router.delete("/entries/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsed = DeleteEntryParams.safeParse({ id: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [deleted] = await db
    .delete(calorieEntriesTable)
    .where(eq(calorieEntriesTable.id, parsed.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
