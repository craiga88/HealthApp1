import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const categories = db
    .prepare("SELECT id, name, description, default_weight, icon, sort_order FROM categories ORDER BY sort_order")
    .all();

  return NextResponse.json({ categories });
}
