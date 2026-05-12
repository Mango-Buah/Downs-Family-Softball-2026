import Link from "next/link";
import { ArrowRight, ClipboardList, Gauge, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function HomePage() {
  return (
    <AppShell>
      <section className="dark-surface text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
          <div className="flex flex-col justify-center">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-score">64-team group-to-bracket pools</p>
            <h1 className="mt-4 max-w-3xl text-5xl font-black tracking-tight sm:text-6xl">Run a bracket pool without the spreadsheet work.</h1>
            <p className="mt-5 max-w-2xl text-lg text-slate-300">
              Create a pool, invite friends, pick winners from 16 four-team groups, and let the leaderboard score every bracket automatically.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/create-pool" className="inline-flex items-center gap-2 rounded bg-score px-5 py-3 font-black text-ink hover:bg-emerald-300">
                Create Pool <ArrowRight size={18} />
              </Link>
              <Link href="/join" className="rounded border border-white/25 px-5 py-3 font-black text-white hover:bg-white/10">
                Join Pool
              </Link>
              <Link href="/my-brackets" className="rounded border border-white/25 px-5 py-3 font-black text-white hover:bg-white/10">
                View My Brackets
              </Link>
            </div>
          </div>
          <div className="rounded border border-white/15 bg-white/8 p-5 shadow-panel backdrop-blur">
            <div className="grid grid-cols-4 gap-4">
              {["Groups", "R16", "QF", "Final"].map((round, column) => (
                <div key={round} className="space-y-4 pt-[var(--offset)]" style={{ "--offset": `${column * 24}px` } as React.CSSProperties}>
                  <div className="text-xs font-black uppercase text-slate-400">{round}</div>
                  {Array.from({ length: Math.max(1, 8 / 2 ** column) }).map((_, index) => (
                    <div key={index} className="rounded border border-white/10 bg-white/10 p-2">
                      <div className="mb-1 h-7 rounded bg-white/20" />
                      <div className="h-7 rounded bg-score/80" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-4 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        {[
          { icon: Users, title: "Private pools", copy: "Use invite codes and optional passwords to control access." },
          { icon: ClipboardList, title: "Clean bracket picks", copy: "Participants pick 16 group winners, then advance teams through the knockout rounds." },
          { icon: Gauge, title: "Automatic scoring", copy: "Round values are centralized and easy to adjust later." }
        ].map((item) => (
          <div key={item.title} className="rounded border border-slate-200 bg-white p-5 shadow-panel">
            <item.icon className="text-score" size={28} />
            <h2 className="mt-4 text-lg font-black text-ink">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.copy}</p>
          </div>
        ))}
      </section>
    </AppShell>
  );
}
