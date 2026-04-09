"use client";

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";
import { MonthlyScore, MONTH_NAMES } from "@/lib/types";

interface Props {
  scores: MonthlyScore[];
}

export default function ScoreChart({ scores }: Props) {
  const data = [...scores]
    .sort((a, b) => a.year - b.year || a.month - b.month)
    .map((s) => ({
      label: `${MONTH_NAMES[s.month - 1].slice(0, 3)} ${s.year}`,
      score: Math.round(s.total_score * 10) / 10,
    }));

  if (data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#94a3b8" }} />
        <Tooltip
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }}
          formatter={(v) => [`${v}`, "Score"]}
        />
        <ReferenceLine y={80} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1} />
        <ReferenceLine y={60} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={1} />
        <Line
          type="monotone"
          dataKey="score"
          stroke="#4f46e5"
          strokeWidth={2.5}
          dot={{ fill: "#4f46e5", r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
