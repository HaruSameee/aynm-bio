"use client";

import { useEffect, useRef } from "react";

import styles from "./ocean.module.css";

/**
  小魚の群れ（boids）。親の区画いっぱいの canvas に描く。
  - 分離・整列・結合の3つのきまりで群れ、区画の端に近づくとやさしく向きを変える
  - 同じ区画にいるサメ（data-swimmer）の近く、体長の 0.6 倍より内側に入ると逃げる。
    逃げる強さはサメの data-threat（ホホジロ 1.0、ジンベエ 0.35 など）で決まり、数秒で群れに戻る
  - 文章の段（data-col）の後ろでは、逃げる勢いを弱めて読む邪魔をしない
  - 赤い海では生き物がいないので、群れも消える
*/

type Fish = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 体長（px） */
  len: number;
  /** 濃さ（--ink に対する割合） */
  alpha: number;
  /** 尾を振る位相と速さ */
  phase: number;
  beat: number;
  /** 驚いている度合い（0〜1）。速く泳げるようになり、数秒で 0 に戻る */
  panic: number;
};

type Threat = { x: number; y: number; r: number; k: number };

const NEIGHBOR = 52;
const SEPARATE = 15;
const CRUISE = 34;
const MAX_SPEED = 52;
const PANIC_SPEED = 150;
const MAX_STEER = 70;
const MAX_FLEE = 900;
const EDGE = 70;
/** 驚きがおさまるまでの時定数（秒） */
const CALM = 1.6;

export default function School({ wide = 60, narrow = 30 }: { wide?: number; narrow?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const g = canvas?.getContext("2d");
    if (!canvas || !host || !g) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = window.matchMedia("(max-width: 560px)").matches ? narrow : wide;

    let W = 0;
    let H = 0;
    let color = "#0b2a44";
    let red = false;
    let visible = false;
    let raf = 0;
    let prev = 0;
    let fish: Fish[] = [];
    /** サメごとの前のフレームの位置。進む向きを知るのに使う */
    const last = new WeakMap<Element, { x: number; dir: number }>();

    function readColor() {
      if (!canvas) return;
      color = getComputedStyle(canvas).getPropertyValue("--ink").trim() || color;
      red = !!canvas.closest("[data-sea='red']");
    }

    function spawn() {
      // 2つの小さなかたまりから始めると、最初から群れに見える
      const seeds = [
        { x: W * (0.25 + Math.random() * 0.2), y: H * (0.3 + Math.random() * 0.2) },
        { x: W * (0.55 + Math.random() * 0.2), y: H * (0.55 + Math.random() * 0.2) },
      ];
      const dir = Math.random() < 0.5 ? -1 : 1;
      fish = Array.from({ length: count }, (_, i) => {
        const s = seeds[i % seeds.length];
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * 60;
        return {
          x: s.x + Math.cos(a) * d * 1.6,
          y: s.y + Math.sin(a) * d,
          vx: dir * CRUISE * (0.8 + Math.random() * 0.4),
          vy: (Math.random() - 0.5) * 10,
          len: 9 + Math.random() * 6,
          alpha: 0.12 + Math.random() * 0.04,
          phase: Math.random() * Math.PI * 2,
          beat: 7 + Math.random() * 4,
          panic: 0,
        };
      });
    }

    function size() {
      if (!canvas || !host || !g) return;
      const r = host.getBoundingClientRect();
      const nw = Math.max(1, r.width);
      const nh = Math.max(1, r.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(nw * dpr);
      canvas.height = Math.round(nh * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!fish.length) {
        W = nw;
        H = nh;
        spawn();
      } else {
        // 区画の大きさが変わったら、位置を同じ割合のところへ移す
        for (const f of fish) {
          f.x *= nw / W;
          f.y *= nh / H;
        }
        W = nw;
        H = nh;
      }
    }

    /** サメの位置と、文章の段の範囲（どちらも canvas の座標） */
    function look() {
      if (!host) return { threats: [] as Threat[], col: null as DOMRect | null };
      const base = host.getBoundingClientRect();
      const threats: Threat[] = [];
      host.querySelectorAll<HTMLElement>("[data-swimmer]").forEach((el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        if (r.width < 1) return;
        const x = r.left + r.width / 2 - base.left;
        // 進む向きを前のフレームとの差から求め、怖い範囲を頭の側へ少しずらす。
        // 体の中心からの円のままだと、大きいサメほど鼻先の前がほとんど範囲に入らない
        const p = last.get(el);
        const dir = p && Math.abs(x - p.x) > 0.01 ? Math.sign(x - p.x) : (p?.dir ?? 0);
        last.set(el, { x, dir });
        threats.push({
          x: x + dir * r.width * 0.2,
          y: r.top + r.height / 2 - base.top,
          r: r.width * 0.6,
          k: Number(el.dataset.threat ?? 0.7),
        });
      });
      const c = host.querySelector<HTMLElement>("[data-col]")?.getBoundingClientRect() ?? null;
      const col = c ? new DOMRect(c.left - base.left, c.top - base.top, c.width, c.height) : null;
      return { threats, col };
    }

    function step(dt: number) {
      const { threats, col } = look();
      const n = fish.length;
      const calm = Math.exp(-dt / CALM);
      for (let i = 0; i < n; i++) {
        const f = fish[i];
        let ax = 0;
        let ay = 0;
        let cx = 0;
        let cy = 0;
        let avx = 0;
        let avy = 0;
        let sx = 0;
        let sy = 0;
        let near = 0;
        // 3つのきまり（全ての組を見る。60匹ほどなので O(n²) で足りる）
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const o = fish[j];
          const dx = o.x - f.x;
          const dy = o.y - f.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > NEIGHBOR * NEIGHBOR) continue;
          near++;
          cx += o.x;
          cy += o.y;
          avx += o.vx;
          avy += o.vy;
          if (d2 < SEPARATE * SEPARATE && d2 > 0.01) {
            const d = Math.sqrt(d2);
            sx -= (dx / d) * (SEPARATE - d);
            sy -= (dy / d) * (SEPARATE - d);
          }
        }
        if (near) {
          ax += (cx / near - f.x) * 0.9; // 結合
          ay += (cy / near - f.y) * 0.9;
          ax += (avx / near - f.vx) * 1.6; // 整列
          ay += (avy / near - f.vy) * 1.6;
        }
        ax += sx * 9; // 分離
        ay += sy * 9;
        const steer = Math.hypot(ax, ay);
        if (steer > MAX_STEER) {
          ax *= MAX_STEER / steer;
          ay *= MAX_STEER / steer;
        }

        // 区画の端ではやさしく内側へ
        if (f.x < EDGE) ax += (EDGE - f.x) * 1.4;
        else if (f.x > W - EDGE) ax -= (f.x - (W - EDGE)) * 1.4;
        if (f.y < EDGE) ay += (EDGE - f.y) * 1.4;
        else if (f.y > H - EDGE) ay -= (f.y - (H - EDGE)) * 1.4;

        // サメから逃げる。近いほど強く、文章の後ろでは弱め
        const behindCol = col && f.x > col.left && f.x < col.right && f.y > col.top && f.y < col.bottom;
        const fleeMax = MAX_FLEE * (behindCol ? 0.35 : 1);
        for (const t of threats) {
          const dx = f.x - t.x;
          const dy = f.y - t.y;
          const d = Math.hypot(dx, dy);
          if (d >= t.r || d < 0.01) continue;
          const s = (1 - d / t.r) * t.k;
          ax += (dx / d) * fleeMax * s;
          ay += (dy / d) * fleeMax * s;
          f.panic = Math.max(f.panic, Math.min(1, s * 1.5));
        }
        f.panic *= calm;

        f.vx += ax * dt;
        f.vy += ay * dt;
        // 小魚はおもに横へ泳ぐ。縦の速さは抑えるが、逃げているあいだは上下にも逃げられる
        f.vy *= 1 - Math.min(1, dt * 1.2 * (1 - f.panic));
        const speed = Math.hypot(f.vx, f.vy);
        const top = MAX_SPEED + (PANIC_SPEED - MAX_SPEED) * f.panic;
        if (speed > top) {
          f.vx *= top / speed;
          f.vy *= top / speed;
        } else if (speed < CRUISE * 0.6) {
          const k = (CRUISE * 0.6) / Math.max(speed, 0.01);
          f.vx *= k;
          f.vy *= k;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
      }
    }

    function draw(t: number) {
      if (!g) return;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      g.restore();
      g.fillStyle = color;
      for (const f of fish) {
        const a = Math.atan2(f.vy, f.vx);
        const c = Math.cos(a);
        const s = Math.sin(a);
        const L = f.len;
        // 驚いているほど尾を速く振る
        const swing = Math.sin(t * f.beat * (1 + f.panic) + f.phase) * 0.35;
        g.globalAlpha = f.alpha;
        g.save();
        g.transform(c, s, -s, c, f.x, f.y);
        g.beginPath();
        g.ellipse(0, 0, L * 0.5, L * 0.17, 0, 0, Math.PI * 2);
        g.fill();
        // 三角の尾びれ。付け根を中心に左右へ振る
        g.translate(-L * 0.42, 0);
        g.rotate(swing);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(-L * 0.32, -L * 0.2);
        g.lineTo(-L * 0.32, L * 0.2);
        g.closePath();
        g.fill();
        g.restore();
      }
      g.globalAlpha = 1;
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      step(dt);
      draw(now / 1000);
      raf = requestAnimationFrame(frame);
    }

    function run() {
      cancelAnimationFrame(raf);
      raf = 0;
      if (reduce || red || !visible || document.hidden) return;
      prev = performance.now();
      raf = requestAnimationFrame(frame);
    }

    readColor();
    size();
    if (reduce) {
      // 動きを減らす設定では、群れた形で1回だけ描く
      for (let i = 0; i < 120; i++) step(1 / 30);
      draw(0);
    }

    const ro = new ResizeObserver(() => {
      size();
      if (reduce || !raf) draw(performance.now() / 1000);
    });
    ro.observe(host);

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      run();
    });
    io.observe(host);

    const onVisibility = () => run();
    document.addEventListener("visibilitychange", onVisibility);

    // 赤い海に切り替わったら、群れが消えるのを待ってから止める
    let seaTimer = 0;
    const onSea = () => {
      window.clearTimeout(seaTimer);
      readColor();
      if (!red) run();
      seaTimer = window.setTimeout(() => {
        readColor();
        run();
      }, 2600);
    };
    window.addEventListener("aynm:sea", onSea);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("aynm:sea", onSea);
      window.clearTimeout(seaTimer);
    };
  }, [wide, narrow]);

  return <canvas aria-hidden="true" className={styles.school} ref={ref} />;
}
