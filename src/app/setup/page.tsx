"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Weighting } from "@/lib/types";

export default function SetupPage() {
  const router = useRouter();
  const [userName, setUserName] = useState<string>("");
  const [weightings, setWeightings] = useState<Weighting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const total = weightings.reduce((sum, w) => sum + w.weight, 0);
  const remaining = Math.round((100 - total) * 10) / 10;

  const fetchData = useCallback(async () => {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) { router.push("/login"); return; }
    const { user } = await meRes.json();
    setUserName(user.name);

    const wRes = await fetch("/api/weightings");
    if (wRes.ok) {
      const { weightings } = await wRes.json();
      setWeightings(weightings);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function updateWeight(category_id: number, value: number) {
    setWeightings((prev) =>
      prev.map((w) => (w.category_id === category_id ? { ...w, weight: value } : w))
    );
    setSuccess(false);
  }

  function resetToDefaults() {
    setWeightings((prev) => {
      // Defaults are: Physical 15, Mental 15, Relationships 12, Financial 10, Career 10, Growth 10, Recreation 8, Sleep 8, Nutrition 7, Environment 5
      const defaults: Record<number, number> = {};
      prev.forEach((w, i) => {
        const defaultWeights = [15, 15, 12, 10, 10, 10, 8, 8, 7, 5];
        defaults[w.category_id] = defaultWeights[i] ?? 10;
      });
      return prev.map((w) => ({ ...w, weight: defaults[w.category_id] ?? w.weight }));
    });
  }

  async function handleSave() {
    setError("");
    setSuccess(false);
    if (Math.abs(total - 100) > 0.01) {
      setError(`Weightings must sum to exactly 100%. Currently: ${total.toFixed(1)}%`);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/weightings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weightings: weightings.map((w) => ({ category_id: w.category_id, weight: w.weight })) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save");
      } else {
        setSuccess(true);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-400">Loading…</div>
      </div>
    );
  }

  const isBalanced = Math.abs(total - 100) < 0.01;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userName={userName} />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Your Wealth Weightings</h1>
          <p className="text-slate-500 mt-1 text-sm">
            Decide how much each life category matters to you. Weightings must add up to 100%.
          </p>
        </div>

        {/* Total indicator */}
        <div
          className={`sticky top-0 z-10 mb-6 p-4 rounded-xl flex items-center justify-between shadow-sm ${
            isBalanced ? "bg-emerald-50 border border-emerald-200" : "bg-amber-50 border border-amber-200"
          }`}
        >
          <div>
            <span className="font-semibold text-slate-700">Total: </span>
            <span className={`font-bold text-lg ${isBalanced ? "text-emerald-600" : "text-amber-600"}`}>
              {total.toFixed(1)}%
            </span>
          </div>
          <div className="text-sm">
            {isBalanced ? (
              <span className="text-emerald-600 font-medium">✓ Balanced</span>
            ) : (
              <span className="text-amber-600 font-medium">
                {remaining > 0 ? `${remaining}% remaining` : `${Math.abs(remaining).toFixed(1)}% over`}
              </span>
            )}
          </div>
        </div>

        {/* Category sliders */}
        <div className="space-y-4 mb-6">
          {weightings.map((w) => (
            <div key={w.category_id} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{w.icon}</span>
                  <div>
                    <div className="font-semibold text-slate-800 text-sm">{w.name}</div>
                    <div className="text-xs text-slate-400">{w.description}</div>
                  </div>
                </div>
                <div className="text-right min-w-[52px]">
                  <span className="text-indigo-600 font-bold text-lg">{w.weight}%</span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={w.weight}
                onChange={(e) => updateWeight(w.category_id, parseInt(e.target.value))}
                className="w-full h-2 rounded-full cursor-pointer"
              />
              <div className="flex justify-between text-xs text-slate-300 mt-1">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm">
            ✓ Weightings saved successfully!
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={resetToDefaults}
            className="flex-1 border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium py-2.5 rounded-lg transition-colors text-sm"
          >
            Reset to Defaults
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !isBalanced}
            className="flex-2 flex-grow-[2] bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors"
          >
            {saving ? "Saving…" : "Save Weightings"}
          </button>
        </div>
      </main>
    </div>
  );
}
