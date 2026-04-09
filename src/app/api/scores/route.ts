import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserFromRequest } from "@/lib/auth";

interface CategoryScoreInput {
  category_id: number;
  score: number;
  weight: number;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const scores = db
    .prepare(
      `SELECT ms.id, ms.year, ms.month, ms.total_score, ms.created_at,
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
       WHERE ms.user_id = ?
       GROUP BY ms.id
       ORDER BY ms.year DESC, ms.month DESC`
    )
    .all(user.userId) as Array<{
      id: number;
      year: number;
      month: number;
      total_score: number;
      created_at: string;
      category_scores: string;
    }>;

  const parsed = scores.map((s) => ({
    ...s,
    category_scores: JSON.parse(s.category_scores),
  }));

  return NextResponse.json({ scores: parsed });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { year, month, category_scores } = await req.json() as {
    year: number;
    month: number;
    category_scores: CategoryScoreInput[];
  };

  if (!year || !month || !Array.isArray(category_scores) || category_scores.length === 0) {
    return NextResponse.json({ error: "Invalid score data" }, { status: 400 });
  }

  for (const cs of category_scores) {
    if (cs.score < 0 || cs.score > 100) {
      return NextResponse.json({ error: "Each score must be between 0 and 100" }, { status: 400 });
    }
  }

  const total_score = category_scores.reduce((sum, cs) => sum + (cs.score * cs.weight) / 100, 0);

  const db = getDb();

  // Check if score already exists for this month
  const existing = db
    .prepare("SELECT id FROM monthly_scores WHERE user_id = ? AND year = ? AND month = ?")
    .get(user.userId, year, month) as { id: number } | undefined;

  if (existing) {
    return NextResponse.json({ error: "You have already scored this month. Only one entry per month is allowed." }, { status: 409 });
  }

  const insertMonth = db.prepare(
    "INSERT INTO monthly_scores (user_id, year, month, total_score) VALUES (?, ?, ?, ?)"
  );
  const insertCat = db.prepare(
    "INSERT INTO category_scores (monthly_score_id, category_id, score, weight_at_time) VALUES (?, ?, ?, ?)"
  );

  const save = db.transaction(() => {
    const result = insertMonth.run(user.userId, year, month, total_score);
    const monthlyScoreId = result.lastInsertRowid as number;
    for (const cs of category_scores) {
      insertCat.run(monthlyScoreId, cs.category_id, cs.score, cs.weight);
    }
    return monthlyScoreId;
  });

  const monthlyScoreId = save();

  return NextResponse.json({ id: monthlyScoreId, total_score, year, month }, { status: 201 });
}
