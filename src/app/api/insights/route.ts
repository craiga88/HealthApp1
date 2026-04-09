import { NextRequest, NextResponse } from "next/server";
import { getDb, CATEGORY_SUGGESTIONS } from "@/lib/db";
import { getSessionUserFromRequest } from "@/lib/auth";

interface CategoryScore {
  category_id: number;
  score: number;
  weight: number;
  name: string;
  icon: string;
}

interface MonthlyScore {
  id: number;
  year: number;
  month: number;
  total_score: number;
  category_scores: string;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get("year") ?? "0");
  const month = parseInt(searchParams.get("month") ?? "0");

  if (!year || !month) {
    return NextResponse.json({ error: "year and month are required" }, { status: 400 });
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT ms.id, ms.year, ms.month, ms.total_score,
              json_group_array(json_object(
                'category_id', cs.category_id,
                'score', cs.score,
                'weight', cs.weight_at_time,
                'name', c.name,
                'icon', c.icon
              )) as category_scores
       FROM monthly_scores ms
       JOIN category_scores cs ON cs.monthly_score_id = ms.id
       JOIN categories c ON c.id = cs.category_id
       WHERE ms.user_id = ? AND ms.year = ? AND ms.month = ?
       GROUP BY ms.id`
    )
    .get(user.userId, year, month) as MonthlyScore | undefined;

  if (!row) {
    return NextResponse.json({ error: "Score not found" }, { status: 404 });
  }

  const catScores: CategoryScore[] = JSON.parse(row.category_scores);

  // Calculate the "opportunity" = how much each category could improve the total score
  // opportunity = (100 - score) * weight / 100
  const ranked = catScores
    .map((cs) => ({
      ...cs,
      opportunity: ((100 - cs.score) * cs.weight) / 100,
      potential_gain: cs.weight - (cs.score * cs.weight) / 100,
    }))
    .sort((a, b) => b.opportunity - a.opportunity);

  const top3 = ranked.slice(0, 3);

  const insights = top3.map((cs) => ({
    category_id: cs.category_id,
    name: cs.name,
    icon: cs.icon,
    score: cs.score,
    weight: cs.weight,
    opportunity: Math.round(cs.opportunity * 10) / 10,
    potential_points: Math.round(cs.potential_gain * 10) / 10,
    suggestions: (CATEGORY_SUGGESTIONS[cs.name] ?? []).slice(0, 2),
  }));

  return NextResponse.json({
    total_score: row.total_score,
    insights,
    all_categories: ranked,
  });
}
