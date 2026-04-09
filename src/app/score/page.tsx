"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Weighting, MONTH_NAMES, scoreColor } from "@/lib/types";

interface ScoreEntry {
  category_id: number;
  score: number;
  weight: number;
  name: string;
  icon: string;
  description: string;
}

export default function ScorePage() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const now = new Date();
  const [year] = useState(now.getFullYear());
  const [month] = useState(now.getMonth() + 1);

  const fetchData = useCallback(async () => {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) { router.push("/login"); return; }
    const { user } = await meRes.json();
    setUserName(user.name);

    const wRes = await fetch("/api/weightings");
    if (!wRes.ok) { router.push("/setup"); return; }
    const { weightings }: { weightings: Weighting[] } = await wRes.json();

    setScores(
      weightings.map((w) => ({
        category_id: w.category_id,
        score: 50,
        weight: w.weight,
        name: w.name,
        icon: w.icon,
        description: w.description,
      }))
    );
    setLoading(false);
  }, [router]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function updateScore(category_id: number, value: number) {
    setScores((prev) =>
      prev.map((s) => (s.category_id === category_id ? { ...s, score: value } : s))
    );
  }

  const projectedTotal = scores.reduce((sum, s) => sum + (s.score * s.weight) / 100, 0);

  async function handleSubmit() {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          month,
          category_scores: scores.map((s) => ({
            category_id: s.category_id,
            score: s.score,
            weight: s.weight,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save scores");
      } else {
        router.push(`/dashboard?scored=1&year=${year}&month=${month}`);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400">Loading…</div>
      </div>
    );
  }

  const scoreLabel = (s: number) => {
    if (s >= 80) return "Thriving";
    if (s >= 60) return "Good";
    if (s >= 40) return "Fair";
    if (s >= 20) return "Struggling";
    return "Critical";
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userName={userName} />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">
            Score {MONTH_NAMES[month - 1]} {year}
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Rate yourself honestly from 0 to 100 in each life category.
          </p>
        </div>

        {/* Projected score banner */}
        <div className="mb-6 p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-xs text-indigo-400 uppercase font-semibold tracking-wide">Projected Score</div>
            <div className={`text-3xl font-bold mt-0.5 ${scoreColor(projectedTotal)}`}>
              {projectedTotal.toFixed(1)}
            </div>
          </div>
          <div className="text-xs text-slate-400 text-right max-w-[140px]">
            Your weighted total based on current inputs
          </div>
        </div>

        {/* Category scoring */}
        <div className="space-y-4 mb-8">
          {scores.map((s) => (
            <div key={s.category_id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{s.icon}</span>
                  <div>
                    <div className="font-semibold text-slate-800 text-sm">{s.name}</div>
                    <div className="text-xs text-slate-400">{s.description}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-bold text-xl ${scoreColor(s.score)}`}>{s.score}</div>
                  <div className="text-xs text-slate-400">{scoreLabel(s.score)}</div>
                  <div className="text-xs text-slate-300">Weight: {s.weight}%</div>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={s.score}
                onChange={(e) => updateScore(s.category_id, parseInt(e.target.value))}
                className="w-full h-2 rounded-full cursor-pointer"
              />
              <div className="flex justify-between text-xs text-slate-300 mt-1">
                <span>0 — Critical</span>
                <span>50 — Fair</span>
                <span>100 — Thriving</span>
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-colors text-lg shadow-sm"
        >
          {submitting ? "Saving…" : `Submit ${MONTH_NAMES[month - 1]} Score`}
        </button>
      </main>
    </div>
  );
}
