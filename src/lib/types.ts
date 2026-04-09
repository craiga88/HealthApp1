export interface Category {
  id: number;
  name: string;
  description: string;
  default_weight: number;
  icon: string;
  sort_order: number;
}

export interface Weighting {
  category_id: number;
  weight: number;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
}

export interface CategoryScore {
  category_id: number;
  score: number;
  weight: number;
  name: string;
  icon: string;
}

export interface MonthlyScore {
  id: number;
  year: number;
  month: number;
  total_score: number;
  created_at: string;
  category_scores: CategoryScore[];
}

export interface Insight {
  category_id: number;
  name: string;
  icon: string;
  score: number;
  weight: number;
  opportunity: number;
  potential_points: number;
  suggestions: string[];
}

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600";
  if (score >= 60) return "text-amber-500";
  return "text-rose-500";
}

export function scoreBg(score: number): string {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-amber-400";
  return "bg-rose-500";
}
