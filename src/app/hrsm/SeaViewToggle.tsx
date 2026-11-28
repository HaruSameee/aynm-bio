"use client";

import { useEffect, useRef, useState } from "react";

import { Shark, type Swimmer } from "@/components/ocean/Shark";

import styles from "./hrsm.module.css";

/**
  押したときにやってくるメガロドンの大きさ。高さは形の縦横比（300:132）から出す。
  水の空きの高さをほぼ埋める大きさにするので、横幅は画面より長くなることが多い（PCで約1,700px）。
*/
const RATIO = 132 / 300;
const MAX_W = () => Math.min(window.innerWidth * 2.4, 1900);
const MIN_W = 360;
/** 横切る速さ（px/秒）。大きいほど時間をかけて通る */
const SPEED = 75;

/** 浜辺の絵の水面（高さの56%）が、いま画面のどこにあるか。DiveEffects と同じ求め方 */
function waterline() {
  const r = document.querySelector<HTMLElement>("[data-waterline]")?.getBoundingClientRect();
  return r ? Math.max(0, r.top + r.height * 0.56) : 0;
}

/** 浜辺の絵（砂の断面）の下端が、いま画面のどこにあるか。浜辺が画面の上に流れていれば 0 */
function beachBottom() {
  const r = document.querySelector<HTMLElement>("[data-waterline]")?.getBoundingClientRect();
  return r ? Math.max(0, r.bottom) : 0;
}

/** 画面のまんなかが、水深200m（つくったもの）より深いところか */
function inDeepWater() {
  const main = document.querySelector("[data-ocean] main");
  const center = window.innerHeight / 2;
  const parts = main ? Array.from(main.children) : [];
  const here = parts.findIndex((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= center && r.bottom > center;
  });
  // 0 水面, 1 外洋, 2 表層, 3 外洋, 4 中深層 から先は暗い水
  return here >= 4;
}

/**
  いまいる深さに合わせたメガロドン。浅い明るい水では濃い影、深い暗い水では淡い白い影。
  浜辺の砂より下の水に体が収まるよう、大きさと高さを合わせる。top は砂の下端の画面上の位置。
*/
function visitor(top: number): Swimmer {
  const vh = window.innerHeight;
  const room = vh - top;
  const w = Math.max(MIN_W, Math.min(MAX_W(), (room * 0.9) / RATIO));
  const h = w * RATIO;
  // 収まるなら空きの少し上寄りに。収まらなければ画面の下に寄せる
  const y = room >= h ? top + (room - h) * 0.45 : Math.max(top, vh - h * 0.95);
  const deep = inDeepWater();
  return {
    kind: "megalodon",
    w: `${Math.round(w)}px`,
    y: `${Math.round(y)}px`,
    // 画面の右外から左外まで（約1.1画面幅 + 体長）を一定の速さで
    dur: Math.round((window.innerWidth * 1.1 + w) / SPEED),
    at: 0,
    color: deep ? "var(--foam)" : "var(--ink)",
    alpha: deep ? 0.18 : 0.34,
    blur: 0.8,
    still: "10vw",
    wave: 1.2,
    slope: 3,
    threat: 1,
  };
}

/**
  水面0mのあたり（浜辺の砂が画面の下半分にある）で押したときは、砂の下端が画面の3割の高さに来るまで
  少しだけ潜る。空と砂ばかりで海がほとんど見えず、メガロドンの通る水もないため。戻り先の砂の下端の位置を返す。
*/
function diveToWater(): number {
  const vh = window.innerHeight;
  const bottom = beachBottom();
  if (bottom <= vh * 0.55) return bottom;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: bottom - vh * 0.3, behavior: reduce ? "auto" : "smooth" });
  return vh * 0.3;
}

/**
  文字を消して海だけを眺めるボタン。画面の左下にずっといる。
  押すたびに、メガロドンが必ず1匹、画面を横切りにやってくる。水面0mで押すと、海が見えるところまで少し潜る。
  もう一度押すか Esc で文字がもどる。リロードすると文字のある状態にもどる（保存はしない）。
*/
export default function SeaViewToggle() {
  const [viewing, setViewing] = useState(false);
  const [arrival, setArrival] = useState<{ n: number; s: Swimmer } | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>("[data-ocean]");
    if (!root) return;
    if (viewing) root.dataset.view = "sea";
    else delete root.dataset.view;
  }, [viewing]);

  useEffect(() => {
    if (!viewing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewing(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewing]);

  // メガロドンは画面に貼りついて泳ぐので、スクロールで水面が動いたら水より上を隠す線も動かす
  useEffect(() => {
    if (!arrival) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      overlay.current?.style.setProperty("--waterline", `${Math.round(waterline())}px`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [arrival]);

  function flip() {
    if (!viewing) {
      const top = diveToWater();
      setArrival((a) => ({ n: (a?.n ?? 0) + 1, s: visitor(top) }));
    }
    setViewing(!viewing);
  }

  return (
    <>
      {arrival ? (
        <div aria-hidden="true" className={styles.visitor} ref={overlay}>
          <Shark key={arrival.n} s={arrival.s} />
        </div>
      ) : null}
      <button aria-pressed={viewing} className={styles.viewToggle} onClick={flip} type="button">
        <svg aria-hidden="true" className={styles.viewIcon} viewBox="0 0 24 24">
          {viewing ? (
            <path d="M5 7h14M5 12h14M5 17h9" />
          ) : (
            <path d="M2 9c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 15c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" />
          )}
        </svg>
        {viewing ? "文字をもどす" : "海を見る"}
      </button>
    </>
  );
}
