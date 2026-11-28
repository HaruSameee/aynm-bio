import type { ReactNode } from "react";

import { Sharks, Sunlight, type Swimmer } from "@/components/ocean/Shark";
import ocean from "@/components/ocean/ocean.module.css";

import { novelFontClass } from "./fonts";
import styles from "./novel.module.css";

/** 本文の邪魔にならないよう、遠くを淡く泳がせる */
const sea: ReadonlyArray<Swimmer> = [
  { kind: "whale", w: "min(80vw, 520px)", y: "16%", dur: 120, at: -64, color: "#020c1c", alpha: 0.3, blur: 1.5, still: "40vw", wave: 1, slope: 2 },
  { kind: "hammerhead", w: "64px", y: "50%", dur: 48, at: -14, color: "#020c1c", alpha: 0.4, reverse: true, still: "12vw", wave: 1, slope: 6 },
  { kind: "hammerhead", w: "52px", y: "57%", dur: 48, at: -16.5, color: "#020c1c", alpha: 0.32, reverse: true, still: "20vw", wideOnly: true, wave: 1, slope: 6 },
  { kind: "greenland", w: "min(40vw, 300px)", y: "40%", dur: 130, at: -90, color: "#020c1c", alpha: 0.26, reverse: true, blur: 1.2, still: "64vw", wideOnly: true },
  { kind: "thresher", w: "min(44vw, 280px)", y: "72%", dur: 74, at: -30, color: "#020c1c", alpha: 0.34, blur: 1, still: "58vw" },
  { kind: "lantern", w: "84px", y: "86%", dur: 52, at: -8, color: "#eef8f7", alpha: 0.04, reverse: true, still: "76vw", wideOnly: true },
];

// 背景（/hrsm と同じ海の、少し潜ったあたり）とフォントだけを受け持つ外枠
export default function NovelStage({ children }: { children: ReactNode }) {
  return (
    <div className={`${styles.stage} ${novelFontClass}`}>
      <div aria-hidden className={styles.backdrop}>
        <div className={styles.water} />
        <div className={styles.surfaceGlow} />
        <Sunlight className={styles.sunlit} />
        <Sharks list={sea} />
        <div className={ocean.snow} />
        <div className={ocean.murk} />
      </div>
      <div className={styles.stageContent}>{children}</div>
    </div>
  );
}
