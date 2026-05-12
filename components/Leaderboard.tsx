"use client";

import { Medal } from "lucide-react";
import type { LeaderboardEntry } from "@/lib/types";
import { sortLeaderboard } from "@/lib/bracket";

export function Leaderboard({ entries }: { entries: LeaderboardEntry[] }) {
  const rows = sortLeaderboard(entries);

  return (
    <div className="rounded border border-slate-200 bg-white shadow-panel">
      <div className="border-b border-slate-200 p-4">
        <h2 className="text-xl font-black text-ink">Leaderboard</h2>
        <p className="text-sm text-slate-600">Scores update from the official results entered by the pool admin.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Participant</th>
              <th className="px-4 py-3">Score</th>
              <th className="px-4 py-3">Champion Pick</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((entry, index) => (
              <tr key={entry.userId}>
                <td className="px-4 py-4 font-black text-ink">
                  <span className="inline-flex items-center gap-2">
                    {index < 3 ? <Medal className="text-gold" size={16} /> : null}
                    {index + 1}
                  </span>
                </td>
                <td className="px-4 py-4 font-bold text-slate-800">{entry.name}</td>
                <td className="px-4 py-4 text-lg font-black text-ink">{entry.score}</td>
                <td className="px-4 py-4 text-slate-700">{entry.championPick}</td>
                <td className="px-4 py-4">
                  <span className="rounded bg-slate-100 px-2 py-1 text-xs font-bold uppercase text-slate-600">{entry.status}</span>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={5}>
                  No submitted brackets yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
