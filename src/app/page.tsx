import type { Metadata, Viewport } from "next";
import { Klee_One, Zen_Kaku_Gothic_New } from "next/font/google";

import School from "@/components/ocean/School";
import { Sharks, Sunlight, type Swimmer } from "@/components/ocean/Shark";

import styles from "./hub.module.css";

/*
  aynm.dev のトップ。ここは入口だけを置くハブで、中身はそれぞれのサイトにある。
  - 春鮫（/hrsm）… HRSM の個人サイトとブログ。このリポジトリ
  - illusion（ill.aynm.dev）… Discord コミュニティの公式サイト。別リポジトリ
*/

const hand = Klee_One({
  weight: "600",
  display: "swap",
  preload: false,
  variable: "--font-hand",
});

const body = Zen_Kaku_Gothic_New({
  weight: ["400", "500", "700"],
  display: "swap",
  preload: false,
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "aynm.dev",
  description: "HRSM（春鮫）の個人サイトと、Discord コミュニティ illusion の公式サイトへの入口。",
};

export const viewport: Viewport = {
  themeColor: "#7ccad2",
};

type Door = {
  href: string;
  name: string;
  host: string;
  text: string;
  external?: boolean;
};

const doors: ReadonlyArray<Door> = [
  {
    href: "/hrsm",
    name: "春鮫",
    host: "aynm.dev/hrsm",
    text: "HRSM の個人サイト。Rust で書いている音声処理や声質変換、つくったもの、ブログ。",
  },
  {
    href: "https://ill.aynm.dev/",
    name: "illusion",
    host: "ill.aynm.dev",
    text: "Discord の雑談サーバー illusion の公式サイト。サーバーの案内とブログ。",
    external: true,
  },
];

/** 背景を横切るサメ。文字の邪魔をしないよう薄く、数も少なめ */
const swimmers: ReadonlyArray<Swimmer> = [
  { kind: "whale", w: "min(92vw, 620px)", y: "58%", dur: 96, at: -40, color: "var(--ink)", alpha: 0.1, blur: 1, still: "38vw", wave: 1, slope: 2, threat: 0.35 },
  { kind: "white", w: "min(58vw, 340px)", y: "16%", dur: 40, at: -12, color: "var(--ink)", alpha: 0.14, reverse: true, still: "62vw", threat: 1 },
  { kind: "hammerhead", w: "76px", y: "80%", dur: 34, at: -6, color: "var(--ink)", alpha: 0.16, still: "14vw", wave: 1, slope: -5, wideOnly: true },
];

export default function HubPage() {
  return (
    <main className={`${styles.hub} ${hand.variable} ${body.variable}`}>
      <Sunlight />
      <School narrow={20} wide={40} />
      <Sharks list={swimmers} />

      <div className={styles.col} data-col="">
        <header className={styles.head}>
          <h1 className={styles.title}>aynm.dev</h1>
          <p className={styles.lead}>行き先を選んでください</p>
        </header>

        <nav aria-label="サイト" className={styles.doors}>
          {doors.map((door) => (
            <a
              className={styles.door}
              href={door.href}
              key={door.href}
              rel={door.external ? "noopener" : undefined}
            >
              <span className={styles.host}>{door.host}</span>
              <span className={styles.name}>{door.name}</span>
              <span className={styles.text}>{door.text}</span>
              <span aria-hidden="true" className={styles.arrow}>
                →
              </span>
            </a>
          ))}
        </nav>

        <footer className={styles.foot}>aynm = ayanami</footer>
      </div>
    </main>
  );
}
