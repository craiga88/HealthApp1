import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "wealth.db");

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    initSchema(_db);
    seedCategories(_db);
  }
  return _db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      default_weight REAL NOT NULL,
      icon TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_weightings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      weight REAL NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id),
      UNIQUE (user_id, category_id)
    );

    CREATE TABLE IF NOT EXISTS monthly_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      total_score REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE (user_id, year, month)
    );

    CREATE TABLE IF NOT EXISTS category_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      monthly_score_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      score REAL NOT NULL,
      weight_at_time REAL NOT NULL,
      FOREIGN KEY (monthly_score_id) REFERENCES monthly_scores(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );
  `);
}

const CATEGORIES = [
  {
    name: "Physical Health & Fitness",
    description: "Exercise, activity levels, energy, and physical vitality",
    default_weight: 15,
    icon: "💪",
    sort_order: 1,
    suggestions: [
      "Aim for 30 minutes of moderate exercise at least 5 days a week",
      "Take the stairs instead of the elevator and walk during lunch breaks",
      "Schedule a preventative health check-up with your doctor",
      "Track your daily steps with a goal of 8,000–10,000 per day",
    ],
  },
  {
    name: "Mental & Emotional Wellbeing",
    description: "Stress levels, happiness, emotional resilience, and mindfulness",
    default_weight: 15,
    icon: "🧠",
    sort_order: 2,
    suggestions: [
      "Start a 10-minute daily meditation practice using an app like Headspace or Calm",
      "Journal for 5 minutes each morning to process thoughts and set intentions",
      "Speak to a therapist or counsellor — even one session can open new perspectives",
      "Identify one chronic stressor in your life and make a plan to address it",
    ],
  },
  {
    name: "Relationships & Social Connection",
    description: "Quality of friendships, family bonds, and sense of belonging",
    default_weight: 12,
    icon: "🤝",
    sort_order: 3,
    suggestions: [
      "Schedule a regular catch-up with a friend you haven't spoken to recently",
      "Put your phone away during meals and give full attention to the people you're with",
      "Express gratitude to someone who has positively impacted your life",
      "Join a club, class, or community group aligned with your interests",
    ],
  },
  {
    name: "Financial Security",
    description: "Savings, debt management, income stability, and financial peace of mind",
    default_weight: 10,
    icon: "💰",
    sort_order: 4,
    suggestions: [
      "Review your monthly budget and identify one recurring expense to reduce or eliminate",
      "Set up an automatic transfer to a savings or emergency fund each pay cycle",
      "Review your superannuation / retirement contributions and consider increasing them",
      "Pay off the highest-interest debt first — even small extra payments make a big difference",
    ],
  },
  {
    name: "Career & Purpose",
    description: "Job satisfaction, sense of meaning, contribution, and professional growth",
    default_weight: 10,
    icon: "🎯",
    sort_order: 5,
    suggestions: [
      "Identify one aspect of your work that genuinely energises you and find ways to do more of it",
      "Have a candid conversation with your manager about your career development goals",
      "Volunteer for a project that stretches your skills in a new direction",
      "Reflect on your 'why' — what impact do you want your work to have?",
    ],
  },
  {
    name: "Personal Growth & Learning",
    description: "Continuous learning, skill development, and self-improvement",
    default_weight: 10,
    icon: "📚",
    sort_order: 6,
    suggestions: [
      "Read for 20 minutes a day — one good book a month adds up to 12 per year",
      "Identify a skill gap and enrol in an online course to address it",
      "Listen to educational podcasts during commutes or exercise",
      "Set a specific learning goal for the next 90 days and track your progress",
    ],
  },
  {
    name: "Recreation & Leisure",
    description: "Hobbies, play, fun, and activities that bring joy and relaxation",
    default_weight: 8,
    icon: "🎨",
    sort_order: 7,
    suggestions: [
      "Block time in your calendar for a hobby — treat it like an important meeting",
      "Try one new activity this month that you've been curious about",
      "Plan a day trip or short getaway to break your routine",
      "Limit screen time and replace one hour with a creative or physical hobby",
    ],
  },
  {
    name: "Sleep & Recovery",
    description: "Sleep quality, duration, rest, and physical recovery",
    default_weight: 8,
    icon: "😴",
    sort_order: 8,
    suggestions: [
      "Set a consistent bedtime and wake time — even on weekends",
      "Create a wind-down routine: no screens 30 minutes before bed",
      "Keep your bedroom cool, dark, and quiet for optimal sleep quality",
      "Limit caffeine after 2 pm and alcohol close to bedtime",
    ],
  },
  {
    name: "Nutrition & Diet",
    description: "Quality of food choices, hydration, and eating habits",
    default_weight: 7,
    icon: "🥗",
    sort_order: 9,
    suggestions: [
      "Drink at least 2 litres of water per day — keep a bottle visible as a reminder",
      "Add one extra serving of vegetables to at least two meals each day",
      "Meal prep on Sundays to reduce reliance on fast food during busy weekdays",
      "Reduce ultra-processed food and focus on whole, unprocessed ingredients",
    ],
  },
  {
    name: "Environment & Home",
    description: "Quality of living space, nature access, and surroundings",
    default_weight: 5,
    icon: "🏡",
    sort_order: 10,
    suggestions: [
      "Declutter one area of your home this month — a tidy space reduces mental load",
      "Spend at least 20 minutes outdoors in natural light each day",
      "Add a plant or two to your living or work space to improve air quality and mood",
      "Identify one aspect of your home environment that drains you and take steps to fix it",
    ],
  },
];

function seedCategories(db: Database.Database) {
  const count = (db.prepare("SELECT COUNT(*) as c FROM categories").get() as { c: number }).c;
  if (count > 0) return;

  const insert = db.prepare(
    "INSERT INTO categories (name, description, default_weight, icon, sort_order) VALUES (?, ?, ?, ?, ?)"
  );
  for (const cat of CATEGORIES) {
    insert.run(cat.name, cat.description, cat.default_weight, cat.icon, cat.sort_order);
  }
}

// Exported for use in insights
export const CATEGORY_SUGGESTIONS: Record<string, string[]> = Object.fromEntries(
  CATEGORIES.map((c) => [c.name, c.suggestions])
);
