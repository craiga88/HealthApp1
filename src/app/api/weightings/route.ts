import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUserFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const weightings = db
    .prepare(
      `SELECT uw.category_id, uw.weight, c.name, c.description, c.icon, c.sort_order
       FROM user_weightings uw
       JOIN categories c ON c.id = uw.category_id
       WHERE uw.user_id = ?
       ORDER BY c.sort_order`
    )
    .all(user.userId);

  return NextResponse.json({ weightings });
}

export async function PUT(req: NextRequest) {
  const user = await getSessionUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { weightings } = await req.json() as { weightings: { category_id: number; weight: number }[] };

  if (!Array.isArray(weightings) || weightings.length === 0) {
    return NextResponse.json({ error: "Invalid weightings" }, { status: 400 });
  }

  const total = weightings.reduce((sum, w) => sum + w.weight, 0);
  if (Math.abs(total - 100) > 0.01) {
    return NextResponse.json({ error: `Weightings must sum to 100% (currently ${total.toFixed(1)}%)` }, { status: 400 });
  }

  const db = getDb();
  const upsert = db.prepare(
    `INSERT INTO user_weightings (user_id, category_id, weight, updated_at)
     VALUES (?, ?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT (user_id, category_id) DO UPDATE SET weight = excluded.weight, updated_at = excluded.updated_at`
  );

  const updateAll = db.transaction(() => {
    for (const w of weightings) {
      upsert.run(user.userId, w.category_id, w.weight);
    }
  });
  updateAll();

  return NextResponse.json({ ok: true });
}
