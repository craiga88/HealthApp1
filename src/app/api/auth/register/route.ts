import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { signToken, cookieOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { name, email, password } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const result = db.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)").run(name, email, password_hash);
    const userId = result.lastInsertRowid as number;

    // Seed default weightings for this user
    const categories = db.prepare("SELECT id, default_weight FROM categories").all() as { id: number; default_weight: number }[];
    const insertWeight = db.prepare("INSERT INTO user_weightings (user_id, category_id, weight) VALUES (?, ?, ?)");
    const seedWeights = db.transaction(() => {
      for (const cat of categories) {
        insertWeight.run(userId, cat.id, cat.default_weight);
      }
    });
    seedWeights();

    const token = await signToken({ userId, email, name });
    const opts = cookieOptions();
    const res = NextResponse.json({ user: { id: userId, name, email } }, { status: 201 });
    res.cookies.set(opts.name, token, opts);
    return res;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
