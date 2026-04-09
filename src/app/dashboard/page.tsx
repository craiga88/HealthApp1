"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import ScoreChart from "@/components/ScoreChart";
import { MonthlyScore, Insight, MONTH_NAMES, scoreColor, scoreBg } from "@/lib/types";

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [userName, setUserName] = useState("");
  const [scores, setScores] = useState<MonthlyScore[]>([]);
  const [insights, setInsights] = useState<Insight[] | null>(null);
  const [selectedScore, setSelectedScore] = useState<MonthlyScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const scored = searchParams.get("scored");
  const scoredYear = parseInt(searchParams.get("year") ?? "0");
  const scoredMonth = parseInt(searchParams.get("month") ?? "0");

  const fetchInsights = useCallback(async (year: number, month: number) => {
    setLoadingInsights(true);
    const res = await fetch(`/api/insights?year=${year}&month=${month}`);
    if (res.ok) {
      const data = await res.json();
      setInsights(data.insights);
    }
    setLoadingInsights(false);
  }, []);

  const fetchData = useCallback(async () => {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) { router.push("/login"); return; }
    const { user } = await meRes.json();
    setUserName(user.name);

    const sRes = await fetch("/api/scores");
    if (sRes.ok) {
      const { scores: data }: { scores: MonthlyScore[] } = await sRes.json();
      setScores(data);

      if (data.length > 0) {
        const latest = data[0];
        setSelectedScore(latest);
        if (scored === "1" && scoredYear && scoredMonth) {
          const justScored = data.find((s) => s.year === scoredYear && s.month === scoredMonth);
          if (justScored) {
            setSelectedScore(justScored);
            fetchInsights(justScored.year, justScored.month);
          }
        }
      }
    }
    setLoading(false);
  }, [router, scored, scoredYear, scoredMonth, fetchInsights]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400">Loading…</div>
      </div>
    );
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const hasCurrentMonth = scores.some((s) => s.year === currentYear && s.month === currentMonth);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userName={userName} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8">

        {/* Welcome + CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Welcome back, {userName.split(" ")[0]} 👋
            </h1>
            <p className="text-slate-500 text-sm mt-1">Your quality of life at a glance.</p>
          </div>
          {!hasCurrentMonth && (
            <button
              onClick={() => router.push("/score")}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2.5 rounded-lg transition-colors text-sm shadow-sm"
            >
              + Score {MONTH_NAMES[currentMonth - 1]} {currentYear}
            </button>
          )}
        </div>

        {scores.length === 0 ? (
          /* Empty state */
          <div className="text-center py-20 bg-white rounded-2xl border border-slate-100 shadow-sm">
            <div className="text-5xl mb-4">🌱</div>
            <h2 className="text-xl font-semibold text-slate-700 mb-2">No scores yet</h2>
            <p className="text-slate-400 mb-6 text-sm max-w-sm mx-auto">
              Start tracking your quality of life. Score yourself for the first time this month.
            </p>
            <button
              onClick={() => router.push("/score")}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
            >
              Score This Month
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column: chart + history */}
            <div className="lg:col-span-2 space-y-6">

              {/* Score trend chart */}
              {scores.length > 1 && (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                  <h2 className="font-semibold text-slate-700 mb-4">Score Trend</h2>
                  <ScoreChart scores={scores} />
                  <div className="flex gap-4 mt-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-emerald-500 inline-block"></span> Thriving (80+)</span>
                    <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-amber-400 inline-block"></span> Good (60+)</span>
                  </div>
                </div>
              )}

              {/* Monthly history cards */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                <h2 className="font-semibold text-slate-700 mb-4">Monthly Scores</h2>
                <div className="space-y-2">
                  {scores.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSelectedScore(s);
                        setInsights(null);
                      }}
                      className={`w-full flex items-center justify-between p-3 rounded-lg border transition-colors text-left ${
                        selectedScore?.id === s.id
                          ? "border-indigo-200 bg-indigo-50"
                          : "border-slate-100 hover:bg-slate-50"
                      }`}
                    >
                      <div className="font-medium text-slate-700 text-sm">
                        {MONTH_NAMES[s.month - 1]} {s.year}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-2 rounded-full ${scoreBg(s.total_score)}`}
                            style={{ width: `${s.total_score}%` }}
                          />
                        </div>
                        <span className={`font-bold text-sm w-10 text-right ${scoreColor(s.total_score)}`}>
                          {s.total_score.toFixed(1)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right column: selected month breakdown + insights */}
            {selectedScore && (
              <div className="space-y-6">
                {/* Score breakdown */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-slate-700">
                      {MONTH_NAMES[selectedScore.month - 1]} {selectedScore.year}
                    </h2>
                    <span className={`text-2xl font-bold ${scoreColor(selectedScore.total_score)}`}>
                      {selectedScore.total_score.toFixed(1)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {[...selectedScore.category_scores]
                      .sort((a, b) => b.score - a.score)
                      .map((cs) => (
                        <div key={cs.category_id} className="flex items-center gap-2">
                          <span className="text-base w-6 text-center">{cs.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between text-xs mb-0.5">
                              <span className="text-slate-600 truncate">{cs.name}</span>
                              <span className={`font-semibold ml-2 ${scoreColor(cs.score)}`}>{cs.score}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-1.5 rounded-full ${scoreBg(cs.score)}`}
                                style={{ width: `${cs.score}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                  <button
                    onClick={() => fetchInsights(selectedScore.year, selectedScore.month)}
                    disabled={loadingInsights}
                    className="mt-4 w-full text-sm border border-indigo-200 text-indigo-600 hover:bg-indigo-50 font-medium py-2 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {loadingInsights ? "Loading…" : "💡 Show Improvement Insights"}
                  </button>
                </div>

                {/* Insights panel */}
                {insights && insights.length > 0 && (
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100 shadow-sm p-6">
                    <h2 className="font-semibold text-slate-700 mb-1">Top Opportunities</h2>
                    <p className="text-xs text-slate-400 mb-4">
                      Focus here to move the needle most on your total score.
                    </p>
                    <div className="space-y-4">
                      {insights.map((insight, i) => (
                        <div key={insight.category_id} className="bg-white rounded-xl p-4 border border-white/80 shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xl">{insight.icon}</span>
                            <div className="flex-1">
                              <div className="font-semibold text-slate-800 text-sm">{insight.name}</div>
                              <div className="text-xs text-slate-400">
                                Score: <span className={`font-bold ${scoreColor(insight.score)}`}>{insight.score}</span>
                                {" · "}
                                <span className="text-indigo-500 font-medium">+{insight.potential_points} pts potential</span>
                              </div>
                            </div>
                            <span className="text-slate-300 font-bold text-lg">#{i + 1}</span>
                          </div>
                          <ul className="space-y-1.5 mt-2">
                            {insight.suggestions.map((s, si) => (
                              <li key={si} className="text-xs text-slate-600 flex gap-1.5">
                                <span className="text-indigo-400 mt-0.5">→</span>
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-slate-400">Loading…</div>}>
      <DashboardContent />
    </Suspense>
  );
}
