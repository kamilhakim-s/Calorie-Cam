import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { AnalyzeMealBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/ai/analyze-meal", async (req, res): Promise<void> => {
  const parsed = AnalyzeMealBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { imageBase64, mimeType } = parsed.data;

  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType};base64,${imageBase64}`,
            },
          },
          {
            type: "text",
            text: `Analyze this meal photo and provide a calorie estimate. Respond with a JSON object in this exact format:
{
  "mealName": "short descriptive name of the meal",
  "estimatedCalories": <total calorie estimate as integer>,
  "confidence": "low" | "medium" | "high",
  "description": "1-2 sentence description of what you see",
  "items": [
    { "name": "food item name", "calories": <integer>, "portion": "portion description like '1 cup' or '200g'" }
  ]
}

Be realistic and accurate with calorie estimates. Only include clearly identifiable foods. Return only the JSON, no other text.`,
          },
        ],
      },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "{}";

  let analysis: unknown;
  try {
    analysis = JSON.parse(content);
  } catch {
    res.status(500).json({ error: "Failed to parse AI response" });
    return;
  }

  res.json(analysis);
});

export default router;
