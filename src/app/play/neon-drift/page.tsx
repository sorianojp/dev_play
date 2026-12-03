"use client";

import { useEffect, useRef, useState } from "react";

interface Obstacle {
  lane: number;
  y: number;
  color: string;
}

export default function NeonDriftGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const stateRef = useRef({
    lane: 1,
    obstacles: [] as Obstacle[],
    score: 0,
    speed: 4.5,
    tick: 0,
    dead: false,
  });

  const reset = () => {
    stateRef.current = {
      lane: 1,
      obstacles: [],
      score: 0,
      speed: 4.5,
      tick: 0,
      dead: false,
    };
    setScore(0);
    setGameOver(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (stateRef.current.dead) {
        if (e.key === " " || e.key === "Enter") reset();
        return;
      }
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
        stateRef.current.lane = Math.max(0, stateRef.current.lane - 1);
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
        stateRef.current.lane = Math.min(2, stateRef.current.lane + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const laneX = [200, 320, 440];

    const loop = () => {
      const s = stateRef.current;
      ctx.fillStyle = "#080618";
      ctx.fillRect(0, 0, 640, 360);

      // Highway road
      ctx.fillStyle = "#110d2b";
      ctx.fillRect(140, 0, 360, 360);

      // Neon rails
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(140, 0);
      ctx.lineTo(140, 360);
      ctx.moveTo(500, 0);
      ctx.lineTo(500, 360);
      ctx.stroke();

      // Moving lane dividers
      ctx.strokeStyle = "rgba(168, 85, 247, 0.55)";
      ctx.setLineDash([18, 18]);
      ctx.lineDashOffset = -(s.tick * s.speed * 1.4);
      ctx.beginPath();
      ctx.moveTo(260, 0);
      ctx.lineTo(260, 360);
      ctx.moveTo(380, 0);
      ctx.lineTo(380, 360);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!s.dead) {
        s.tick += 1;
        s.speed = Math.min(10.5, 4.5 + s.score * 0.0025);
        if (s.tick % 4 === 0) {
          s.score += 5;
          setScore(s.score);
        }

        const spawnEvery = Math.max(24, Math.floor(56 - s.speed * 3));
        if (s.tick % spawnEvery === 0) {
          const lane = Math.floor(Math.random() * 3);
          s.obstacles.push({
            lane,
            y: -30,
            color: Math.random() > 0.5 ? "#ff2e93" : "#f59e0b",
          });
        }

        for (const ob of s.obstacles) {
          ob.y += s.speed;
          if (ob.lane === s.lane && ob.y > 255 && ob.y < 325) {
            s.dead = true;
            setGameOver(true);
            setBest((b) => Math.max(b, s.score));
          }
        }
        s.obstacles = s.obstacles.filter((ob) => ob.y < 400);
      }

      // Draw obstacles
      for (const ob of s.obstacles) {
        const x = laneX[ob.lane];
        ctx.fillStyle = ob.color;
        ctx.shadowColor = ob.color;
        ctx.shadowBlur = 14;
        ctx.fillRect(x - 28, ob.y - 16, 56, 32);
        ctx.shadowBlur = 0;
      }

      // Draw player cyber racer
      const px = laneX[s.lane];
      ctx.fillStyle = "#00f5ff";
      ctx.shadowColor = "#00f5ff";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(px, 265);
      ctx.lineTo(px + 26, 315);
      ctx.lineTo(px, 303);
      ctx.lineTo(px - 26, 315);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#070514] text-white select-none p-3">
      <div className="mb-2 flex w-full max-w-[640px] items-center justify-between text-xs font-mono">
        <span className="text-cyan-300 font-bold">NEON DRIFT: SECTOR 9</span>
        <div className="flex gap-4">
          <span>SCORE: <strong className="text-fuchsia-400">{score}</strong></span>
          <span>BEST: <strong className="text-cyan-300">{best}</strong></span>
        </div>
      </div>

      <div className="relative w-full max-w-[640px] overflow-hidden rounded-xl border border-cyan-500/30">
        <canvas ref={canvasRef} width={640} height={360} className="block h-auto w-full" />
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 backdrop-blur-sm">
            <div className="text-2xl font-extrabold text-fuchsia-400">WIPED OUT</div>
            <div className="mt-1 font-mono text-sm text-slate-300">Score: {score}</div>
            <button
              type="button"
              onClick={reset}
              className="mt-4 rounded-xl bg-cyan-400 px-5 py-2 text-sm font-bold text-slate-950 hover:brightness-110"
            >
              Race Again (Space)
            </button>
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-400">
        <button
          type="button"
          onClick={() => {
            if (!stateRef.current.dead) {
              stateRef.current.lane = Math.max(0, stateRef.current.lane - 1);
            }
          }}
          className="rounded-lg border border-white/15 bg-white/5 px-4 py-1.5 font-semibold text-white hover:bg-white/10"
        >
          ◀ Left (A)
        </button>
        <span className="hidden sm:inline">Use ← / → or A / D to drift</span>
        <button
          type="button"
          onClick={() => {
            if (!stateRef.current.dead) {
              stateRef.current.lane = Math.min(2, stateRef.current.lane + 1);
            }
          }}
          className="rounded-lg border border-white/15 bg-white/5 px-4 py-1.5 font-semibold text-white hover:bg-white/10"
        >
          Right (D) ▶
        </button>
      </div>
    </div>
  );
}
