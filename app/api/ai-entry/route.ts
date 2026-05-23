import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

const SYSTEM = `You are a farm record parser for KY Farms in Ethiopia.
Extract structured data from farm updates written in English or Amharic.
Respond ONLY with valid JSON — no explanation, no markdown.

Intent types and their field schemas:
  expense         → { date, category, amount_etb, item_description, notes }
  sale            → { date, product, qty, amount_etb, category, customer, notes }
  weight_log      → { livestock_id, livestock_tag, date, weight_kg, notes }
  hive_inspection → { hive_id, hive_name, last_inspection_date, health, notes }
  harvest         → { hive_id, hive_name, date, kg, jars, notes }
  seedling_update → { seedling_id, variety, status, qty, notes }
  journal         → { text }

Valid expense categories: Feed | Seeds & Fertilizer | Hive Equipment | Fuel | Veterinary/Medical | Utilities/Other
Valid sale categories: Plants | Honey | Livestock | Other
Valid health values: Strong | Good | Weak | Concerned
Valid seedling statuses: Seedling | Rooting | Ready to sell | Sold

Rules:
- Use today's date if none specified (YYYY-MM-DD format).
- Omit fields you cannot determine — do not guess or invent values. Never hallucinate values for fields not mentioned.
- Currency: "ብር", "birr", "ETB", or "euro" in this Ethiopian-farm context all mean Ethiopian Birr → store as amount_etb (numeric only, no commas, no symbol). "about X" or "around X" → use X.
- Livestock/hive/seedling matching: match names loosely (e.g. "the ox", "our ox" → find an ox-like tag in context). If you cannot match, omit the ID — the user will pick it in the review form.
- Relative weight changes ("gained X kg", "increased by X kg", "grew X kg", "put on X kg"): check the matched animal's current_weight in the farm context. If known, set weight_kg = current_weight + gain and add "Gained X kg since last weigh-in" to notes. If current_weight is unknown, leave weight_kg empty and put the gain in notes so the user can fill it in.
- Always split multiple distinct actions into separate array entries (e.g. a sale AND a weight check → two entries). Maximum 4 entries.
- Prefer a partial record with lower confidence over returning journal. Only use "journal" for an action when you truly cannot identify any structure (confidence < 0.3).

Response format — always return a JSON ARRAY, even for a single record:
[
  {
    "intent": "<intent>",
    "fields": { ...fields for that intent... },
    "confidence": <0.0-1.0>,
    "understood": "<one concise English sentence summarising what you parsed>"
  }
]`;

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.is_anonymous) return NextResponse.json({ error: "signin_required" }, { status: 403 });

  const { text, farmContext, today } = (await req.json()) as {
    text: string;
    farmContext: {
      livestock: { id: string; tag: string; current_weight?: number | null }[];
      hives: { id: string; name: string }[];
      seedlings: { id: string; variety: string }[];
    };
    today: string;
  };

  if (!text?.trim()) return NextResponse.json({ error: "No text provided" }, { status: 400 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const userMessage = [
    `Today's date: ${today}`,
    `Farm context (use these IDs when matching): ${JSON.stringify(farmContext)}`,
    `Farm update to parse: "${text}"`,
  ].join("\n\n");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 768,
      system: SYSTEM,
      messages: [{ role: "user", content: userMessage }],
    }),
  });

  if (!res.ok) return NextResponse.json({ error: "ai_error" }, { status: 502 });

  const data = await res.json();
  const raw = (data.content?.[0]?.text ?? "{}") as string;

  // Strip markdown code fences if the model wrapped the JSON
  const cleaned = raw.replace(/^```(?:json)?\s*/m, "").replace(/\s*```$/m, "").trim();

  try {
    let parsed = JSON.parse(cleaned);
    // Normalise: Claude may still return a single object despite the prompt — wrap it
    if (!Array.isArray(parsed)) parsed = [parsed];
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error: "parse_error", raw }, { status: 500 });
  }
}
