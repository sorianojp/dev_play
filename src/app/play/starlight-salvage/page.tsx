"use client";

import { useEffect, useRef, useState } from "react";

export default function StarlightSalvageGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [salvage, setSalvage] = useState(0);
  const [hull, setHull] = useState(3);
  const [over, setOver] = useState(false);

  const ref = useRef({
    x: 120,
    y: 180,
    tx: 120,
    ty: 180,
    pods: [{ x: 420, y: 120 }, { x: 520, y: 260 }],
    rocks: [
      { x: 640, y: 90, vx: -2.4, r: 16 },
      { x: 780, y: 220, vx: -3.1, r: 20 },
      { x: 900, y: 300, vx: -2.7, r: 14 },
    ],
    salvage: 0,
    hull: 3,
    over: false,
  });

  const restart = () => {
    ref.current = {
      x: 120,
      y: 180,
      tx: 120,
      ty: 180,
      pods: [{ x: 420, y: 120 }, { x: 520, y: 260 }],
      rocks: [
        { x: 640, y: 90, vx: -2.4, r: 16 },
        { x: 780, y: 220, vx: -3.1, r: 20 },
        { x: 900, y: 300, vx: -2.7, r: 14 },
      ],
      salvage: 0,
      hull: 3,
      over: false,
    };
    setSalvage(0);
    setHull(3);
    setOver(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      ref.current.tx = ((e.clientX - rect.left) / rect.width) * 640;
      ref.current.ty = ((e.clientY - rect.top) / rect.height) * 360;
    };
    canvas.addEventListener("mousemove", onMove);

    let raf = 0;
    const loop = () => {
      const s = ref.current;
      ctx.fillStyle = "#070917";
      ctx.fillRect(0, 0, 640, 360);

      // Stars
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      for (let i = 0; i < 24; i++) {
        ctx.fillRect((i * 97) % 640, (i * 53) % 360, 2, 2);
      }

      if (!s.over) {
        s.x += (s.tx - s.x) * 0.12;
        s.y += (s.ty - s.y) * 0.12;

        // Pods
        for (const p of s.pods) {
          if (Math.hypot(p.x - s.x, p.y - s.y) < 28) {
            s.salvage += 100;
            setSalvage(s.salvage);
            p.x = 180 + Math.random() * 420;
            p.y = 40 + Math.random() * 280;
          }
        }

        // Rocks
        for (const r of s.rocks) {
          r.x += r.vx;
          if (r.x < -30) {
            r.x = 670 + Math.random() * 140;
            r.y = 30 + Math.random() * 300;
            r.vx = -(2.3 + Math.random() * 2.2);
          }
          if (Math.hypot(r.x - s.x, r.y - s.y) < r.r + 16) {
            s.hull -= 1;
            setHull(s.hull);
            r.x = 690;
            if (s.hull <= 0) {
              s.over = true;
              setOver(true);
            }
          }
        }
      }

      // Draw salvage pods
      for (const p of s.pods) {
        ctx.fillStyle = "#24f0d8";
        ctx.shadowColor = "#24f0d8";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Draw asteroids
      for (const r of s.rocks) {
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw salvage tugboat
      ctx.fillStyle = "#f5b82e";
      ctx.beginPath();
      ctx.moveTo(s.x + 18, s.y);
      ctx.lineTo(s.x - 14, s.y - 12);
      ctx.lineTo(s.x - 14, s.y + 12);
      ctx.closePath();
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#070917] p-3 text-white select-none">
      <div className="mb-2 flex w-full max-w-[640px] items-center justify-between text-xs font-mono">
        <span className="font-bold text-amber-400">STARLIGHT SALVAGE CO.</span>
        <div className="flex gap-4">
          <span>CREDITS: <strong className="text-cyan-300">{salvage}</strong></span>
          <span>HULL: <strong className="text-rose-400">{"♥".repeat(Math.max(0, hull))}</strong></span>
        </div>
      </div>

      <div className="relative w-full max-w-[640px] overflow-hidden rounded-xl border border-amber-400/30">
        <canvas ref={canvasRef} width={640} height={360} className="block h-auto w-full cursor-crosshair" />
        {over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 backdrop-blur-sm">
            <div className="text-2xl font-extrabold text-rose-400">HULL BREACHED</div>
            <div className="mt-1 font-mono text-sm text-slate-300">Salvage Earned: {salvage}</div>
            <button
              type="button"
              onClick={restart}
              className="mt-4 rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-slate-950"
            >
              Launch New Tug
            </button>
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-400">
        Move your cursor over the sector to collect glowing cyan salvage pods and dodge red asteroids.
      </p>
    </div>
  );
}
