import { Router, type IRouter } from "express";
import { db, calorieGoalsTable } from "@workspace/db";
import { SetGoalBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/goals", async (_req, res): Promise<void> => {
  const goals = await db.select().from(calorieGoalsTable).limit(1);

  if (goals.length === 0) {
    const [goal] = await db
      .insert(calorieGoalsTable)
      .values({ dailyCalories: 2000 })
      .returning();
    res.json({ ...goal, updatedAt: goal.updatedAt.toISOString() });
    return;
  }

  const goal = goals[0];
  res.json({ ...goal, updatedAt: goal.updatedAt.toISOString() });
});

router.put("/goals", async (req, res): Promise<void> => {
  const parsed = SetGoalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db.select().from(calorieGoalsTable).limit(1);

  if (existing.length === 0) {
    const [goal] = await db
      .insert(calorieGoalsTable)
      .values({ dailyCalories: parsed.data.dailyCalories })
      .returning();
    res.json({ ...goal, updatedAt: goal.updatedAt.toISOString() });
  } else {
    const [goal] = await db
      .update(calorieGoalsTable)
      .set({ dailyCalories: parsed.data.dailyCalories, updatedAt: new Date() })
      .returning();
    res.json({ ...goal, updatedAt: goal.updatedAt.toISOString() });
  }
});

export default router;
