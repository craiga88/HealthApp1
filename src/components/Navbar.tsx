"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";

interface NavbarProps {
  userName?: string;
}

export default function Navbar({ userName }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/score", label: "Score Month" },
    { href: "/setup", label: "Weightings" },
  ];

  return (
    <nav className="bg-indigo-700 text-white shadow-lg">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg tracking-tight">
          <span className="text-2xl">🌟</span>
          <span className="hidden sm:inline">Wealthiest in the World</span>
          <span className="sm:hidden">Wealthy</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-4">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-2 sm:px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                pathname === l.href
                  ? "bg-indigo-900 text-white"
                  : "text-indigo-100 hover:bg-indigo-600"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <div className="ml-2 flex items-center gap-2">
            {userName && (
              <span className="hidden sm:inline text-indigo-200 text-sm">Hi, {userName}</span>
            )}
            <button
              onClick={handleLogout}
              disabled={loading}
              className="bg-indigo-900 hover:bg-indigo-800 text-white text-sm px-3 py-1.5 rounded transition-colors disabled:opacity-50"
            >
              {loading ? "..." : "Logout"}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
