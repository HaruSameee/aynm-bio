"use client";

import { useEffect, useRef } from "react";

import { Sunlight } from "@/components/ocean/Shark";
import ocean from "@/components/ocean/ocean.module.css";

import styles from "./hrsm.module.css";
import { SEA_EVENT } from "./sea";

/** 各ゾーンの見出しがこの水深に来るように、スクロール位置を水深へ写像する */
const ZONE_DEPTHS: ReadonlyArray<readonly [id: string, depth: number]> = [
  ["skills", 10],
  ["works", 200],
  ["hobbies", 1000],
  ["links", 4000],
];
const BOTTOM_DEPTH = 4200;

function zoneName(depth: number) {
  if (depth < 1) return "水面";
  if (depth < 200) return "表層";
  if (depth < 1000) return "中深層";
  if (depth < 4000) return "漸深層";
  return "深海層";
}

type Particle = { x: number; y: number; r: number; s: number; p: number; k: number };

/** 背景の光（水深で弱まる）・泡・マリンスノー・発光体（canvas）と右端の水深ゲージ */
export default function DiveEffects() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const depthRef = useRef<HTMLElement>(null);
  const zoneRef = useRef<HTMLSpanElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const murkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const depthEl = depthRef.current;
    const zoneEl = zoneRef.current;
    const ruler = rulerRef.current;
    const mark = markRef.current;
    const light = lightRef.current;
    const murk = murkRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g || !depthEl || !zoneEl || !ruler || !mark) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let INK = "#0b2a44";
    let FOAM = "#eef8f7";
    let LANTERN = "#ffe6a3";
    let FOAM_CLEAR = "rgba(238, 248, 247, 0)";
    /** 赤い海には生き物がいない。1 で青い海、0 で赤い海。泡・マリンスノー・発光体はこれに合わせて薄れる */
    let lifeTarget = 1;
    let life = 1;
    /** 海の色はトークンから読む。赤い海に切り替わったら読み直す */
    function readColors() {
      if (!canvas) return;
      const css = getComputedStyle(canvas);
      INK = css.getPropertyValue("--ink").trim() || "#0b2a44";
      FOAM = css.getPropertyValue("--foam").trim() || "#eef8f7";
      LANTERN = css.getPropertyValue("--lantern").trim() || "#ffe6a3";
      FOAM_CLEAR = /^#[0-9a-f]{6}$/i.test(FOAM) ? `${FOAM}00` : "rgba(238, 248, 247, 0)";
      lifeTarget = canvas.closest("[data-sea='red']") ? 0 : 1;
      if (reduce) life = lifeTarget;
    }
    readColors();

    let anchors: Array<[number, number]> = [[0, 0]];
    let frac = 0;
    let W = 0;
    let H = 0;

    const narrow = window.matchMedia("(max-width: 560px)").matches;

    const particles: Particle[] = Array.from({ length: narrow ? 44 : 72 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.6 + Math.random() * 1.6,
      s: 0.2 + Math.random() * 0.6,
      p: Math.random() * Math.PI * 2,
      k: Math.random(),
    }));

    /** カメラのすぐ前を漂う、ピントの合っていない大きな粒 */
    const bokeh: Particle[] = Array.from({ length: narrow ? 4 : 7 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 7 + Math.random() * 12,
      s: 0.08 + Math.random() * 0.12,
      p: Math.random() * Math.PI * 2,
      k: 0.05 + Math.random() * 0.07,
    }));

    function measure() {
      const vh = window.innerHeight;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      const at = (id: string) => {
        const el = document.getElementById(id);
        return el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - vh * 0.42) : max;
      };
      anchors = [[0, 0], ...ZONE_DEPTHS.map(([id, d]) => [at(id), d] as [number, number]), [max, BOTTOM_DEPTH]];
      for (let i = 1; i < anchors.length; i++) {
        anchors[i][0] = Math.max(anchors[i][0], anchors[i - 1][0] + 1);
      }
    }

    function depthAt(y: number) {
      for (let i = 1; i < anchors.length; i++) {
        const [y0, d0] = anchors[i - 1];
        const [y1, d1] = anchors[i];
        if (y <= y1) return d0 + (d1 - d0) * Math.max(0, (y - y0) / (y1 - y0));
      }
      return anchors[anchors.length - 1][1];
    }

    function draw(step: number) {
      if (!g) return;
      g.clearRect(0, 0, W, H);
      const t = performance.now() / 1000;
      // 2秒ほどかけて生き物が消える・戻る
      if (step) life += Math.sign(lifeTarget - life) * Math.min(Math.abs(lifeTarget - life), step / 140);
      for (const q of particles) {
        const bubble = q.k > frac * 1.15;
        if (step) {
          q.y += ((bubble ? -q.s * 1.5 : q.s * 0.45) * step) / H;
          q.x += (Math.sin(t * 0.6 + q.p) * 0.25 * step) / W;
          if (q.y < -0.03) q.y = 1.03;
          else if (q.y > 1.03) q.y = -0.03;
        }
        const px = q.x * W;
        const py = q.y * H;
        if (life <= 0) continue;
        g.beginPath();
        if (bubble) {
          // 赤い海では白い粒がマリンスノーに見えるので、泡も一緒に消す
          g.arc(px, py, q.r * 2.1, 0, Math.PI * 2);
          g.globalAlpha = 0.5 * life;
          g.fillStyle = FOAM;
          g.fill();
          g.globalAlpha = 0.2 * life;
          g.strokeStyle = INK;
          g.lineWidth = 1;
          g.stroke();
        } else if (q.k < 0.14) {
          g.arc(px, py, q.r * 1.1, 0, Math.PI * 2);
          g.globalAlpha = (0.55 + 0.35 * Math.sin(t * 1.3 + q.p)) * life;
          g.fillStyle = LANTERN;
          g.shadowColor = LANTERN;
          g.shadowBlur = 10;
          g.fill();
          g.shadowBlur = 0;
        } else {
          g.arc(px, py, q.r * 0.8, 0, Math.PI * 2);
          g.globalAlpha = 0.32 * life;
          g.fillStyle = FOAM;
          g.fill();
        }
      }
      for (const q of bokeh) {
        if (step) {
          q.y -= (q.s * step) / H;
          q.x += (Math.sin(t * 0.25 + q.p) * 0.12 * step) / W;
          if (q.y < -0.08) q.y = 1.08;
        }
        const px = q.x * W;
        const py = q.y * H;
        const glow = g.createRadialGradient(px, py, 0, px, py, q.r);
        glow.addColorStop(0, FOAM);
        glow.addColorStop(1, FOAM_CLEAR);
        // 光のにじみは生き物ではないので、赤い海でも残す
        g.globalAlpha = q.k * (1 - frac * 0.6);
        g.fillStyle = glow;
        g.beginPath();
        g.arc(px, py, q.r, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    function update() {
      if (!depthEl || !zoneEl || !ruler || !mark) return;
      const last = anchors[anchors.length - 1][0];
      const y = Math.min(Math.max(window.scrollY, 0), last);
      const d = Math.round(depthAt(y));
      frac = last > 0 ? y / last : 0;
      depthEl.textContent = d.toLocaleString("en-US");
      zoneEl.textContent = zoneName(d);
      mark.style.transform = `translateY(${frac * ruler.clientHeight}px)`;
      // 光は 250m ほどで届かなくなり、深いほど周りが沈む
      if (light) {
        light.style.opacity = String(Math.max(0, 1 - d / 250) ** 1.4);
        // 浜辺の絵では、高さの 56% のところが水面（Beach.tsx の SWELL と同じ y=112/200）
        const beach = document.querySelector<HTMLElement>("[data-waterline]");
        const r = beach?.getBoundingClientRect();
        const line = r ? Math.max(0, r.top + r.height * 0.56) : 0;
        light.style.setProperty("--waterline", `${Math.round(line)}px`);
        canvas?.style.setProperty("--waterline", `${Math.round(line)}px`);
      }
      if (murk) murk.style.opacity = String(Math.min(1, d / 700) * 0.95);
      if (reduce) draw(0);
    }

    function size() {
      if (!canvas || !g) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function relayout() {
      size();
      measure();
      update();
    }

    let raf = 0;
    let prev = 0;
    function loop(now: number) {
      const step = Math.min(48, now - prev) / 16.7;
      prev = now;
      draw(step * 0.9);
      raf = requestAnimationFrame(loop);
    }

    let alive = true;
    // 色は1秒ほどかけて移るので、終わったころにもう一度読む
    let seaTimer = 0;
    const onSea = () => {
      readColors();
      if (reduce) draw(0);
      window.clearTimeout(seaTimer);
      seaTimer = window.setTimeout(() => {
        readColors();
        if (reduce) draw(0);
      }, 1400);
    };
    window.addEventListener(SEA_EVENT, onSea);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", relayout);
    document.fonts?.ready.then(() => {
      if (alive) relayout();
    });
    relayout();

    if (reduce) {
      draw(0);
    } else {
      raf = requestAnimationFrame((t) => {
        prev = t;
        loop(t);
      });
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", relayout);
      window.removeEventListener(SEA_EVENT, onSea);
      window.clearTimeout(seaTimer);
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className={styles.light} ref={lightRef}>
        <Sunlight />
      </div>
      <div aria-hidden="true" className={styles.murk} ref={murkRef}>
        <div className={ocean.murk} />
      </div>
      <canvas aria-hidden="true" className={styles.drift} ref={canvasRef} />
      <aside aria-hidden="true" className={styles.gauge}>
        <div className={styles.chip}>
          <span>
            水深 <b ref={depthRef}>0</b> m
          </span>
          <span ref={zoneRef}>水面</span>
        </div>
        <div className={styles.ruler} ref={rulerRef}>
          <i className={styles.mark} ref={markRef} />
        </div>
      </aside>
    </>
  );
}
