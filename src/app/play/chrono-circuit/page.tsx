"use client";

import { useState } from "react";

const LEVELS: boolean[][] = [
  [false, true, false, true, true, true, false, true, false],
  [true, false, true, false, false, false, true, false, true],
  [false, false, true, true, false, true, true, false, false],
];

export default function ChronoCircuitGame() {
  const [level, setLevel] = useState(0);
  const [grid, setGrid] = useState<boolean[]>([...LEVELS[0]]);
  const [moves, setMoves] = useState(0);

  const solved = grid.every(Boolean);

  const toggle = (idx: number) => {
    if (solved) return;
    const next = [...grid];
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    const flip = (nr: number, nc: number) => {
      if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3) {
        next[nr * 3 + nc] = !next[nr * 3 + nc];
      }
    };
    flip(r, c);
    flip(r - 1, c);
    flip(r + 1, c);
    flip(r, c - 1);
    flip(r, c + 1);
    setGrid(next);
    setMoves((m) => m + 1);
  };

  const loadLevel = (idx: number) => {
    setLevel(idx);
    setGrid([...LEVELS[idx]]);
    setMoves(0);
  };

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#090c18] p-4 text-white select-none">
      <div className="mb-4 flex w-full max-w-xs items-center justify-between text-xs font-mono">
        <span className="font-bold text-emerald-400">CHRONO CIRCUIT</span>
        <span className="text-slate-300">
          LVL {level + 1}/{LEVELS.length} · MOVES {moves}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-2xl border border-violet-500/30 bg-[#10172e] p-4 shadow-xl shadow-violet-950/40">
        {grid.map((on, i) => (
          <button
            key={i}
            type="button"
            onClick={() => toggle(i)}
            className={`h-20 w-20 rounded-xl border-2 text-xs font-mono font-bold transition active:scale-95 ${
              on
                ? "border-emerald-300 bg-emerald-400/25 text-emerald-200 shadow-lg shadow-emerald-500/30"
                : "border-white/10 bg-[#0a0f21] text-slate-600 hover:border-violet-400/40"
            }`}
          >
            {on ? "ON" : "OFF"}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-3 text-xs">
        {solved ? (
          <button
            type="button"
            onClick={() => loadLevel((level + 1) % LEVELS.length)}
            className="rounded-xl bg-emerald-400 px-5 py-2 font-bold text-slate-950"
          >
            Circuit Synced! Next Chamber →
          </button>
        ) : (
          <>
            <span className="text-slate-400">Power all 9 relays simultaneously</span>
            <button
              type="button"
              onClick={() => loadLevel(level)}
              className="rounded-lg border border-white/15 px-3 py-1 text-slate-300 hover:bg-white/10"
            >
              Reset
            </button>
          </>
        )}
      </div>
    </div>
  );
}
