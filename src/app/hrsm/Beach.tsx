import RedSeaToggle from "./RedSeaToggle";
import styles from "./hrsm.module.css";

/** 波の山と谷を1周期 100 として、横に流せるだけの長さを用意する */
const SWELL = (() => {
  let d = "M-100,112";
  for (let i = 0; i < 12; i++) d += " q25,-4 50,0 t50,0";
  return d;
})();

/**
  水深0m。右に砂の台地があり、左へ下る斜面が水に入っていく断面。
  広い画面と狭い画面で波打ち際の位置を変える（狭い画面では台地を広くしてオブジェクトを載せる）。
*/
const SAND = {
  wide: "M260,200 C380,168 470,132 555,112 C630,94 680,80 760,76 L1000,72 L1000,200 Z",
  narrow: "M0,200 C70,172 150,132 230,112 C300,96 350,82 430,78 L1000,72 L1000,200 Z",
};

function Shore({ variant }: { variant: "wide" | "narrow" }) {
  const id = `beach-${variant}`;
  return (
    <svg
      aria-hidden="true"
      className={`${styles.shore} ${variant === "wide" ? styles.shoreWide : styles.shoreNarrow}`}
      preserveAspectRatio="none"
      viewBox="0 0 1000 200"
    >
      <defs>
        <linearGradient id={`${id}-water`} x1="0" x2="0" y1="104" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: "var(--sky-2)" }} />
          <stop offset="0.1" style={{ stopColor: "color-mix(in srgb, var(--shoal) 70%, var(--light))" }} />
          <stop offset="1" style={{ stopColor: "var(--shoal)" }} />
        </linearGradient>
        <linearGradient id={`${id}-sand`} x1="0" x2="0" y1="72" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: "var(--sand)" }} />
          <stop offset="0.35" style={{ stopColor: "var(--sand-deep)" }} />
          <stop offset="0.62" style={{ stopColor: "color-mix(in srgb, var(--sand-deep) 55%, var(--shoal))" }} />
          <stop offset="1" style={{ stopColor: "var(--shoal)" }} />
        </linearGradient>
      </defs>
      <g className={styles.swell}>
        <path d={`${SWELL} L1100,200 L-100,200 Z`} fill={`url(#${id}-water)`} />
        <path className={styles.foamLine} d={SWELL} fill="none" vectorEffect="non-scaling-stroke" />
      </g>
      <path d={SAND[variant]} fill={`url(#${id}-sand)`} />
    </svg>
  );
}

/** 十字がいくつも連なった黒いかたち。白い紋様が縦に走る。自前の図形で、本編の絵は使っていない */
function Golgotha() {
  return (
    <svg aria-hidden="true" className={styles.golgotha} viewBox="0 0 80 240">
      <g className={styles.golgothaBody}>
        <path d="M33,6 h14 v26 h20 v12 h-20 v38 h29 v12 h-29 v46 h17 v12 h-17 v80 h-14 v-80 h-17 v-12 h17 v-46 h-29 v-12 h29 v-38 h-20 v-12 h20 Z" />
        {/* 横木の端から立つ小さな十字。重なって連なって見えるように */}
        <path d="M5,78 h6 v-10 h5 v10 h0 v30 h-5 v-10 h-6 Z M64,78 h5 v-10 h6 v40 h-6 v-10 h-5 Z M17,136 h5 v-8 h5 v28 h-5 v-8 h-5 Z M53,128 h5 v28 h-5 v-8 h-5 v-12 h5 Z" />
        <path className={styles.golgothaEdge} d="M33,6 h3 v226 h-3 Z M5,82 h29 v2 h-29 Z" />
      </g>
      <g className={styles.glyphs}>
        <path d="M38.5,14 h3 v5 h-3 Z M38.5,24 h3 v2 h-3 Z M38.5,52 h3 v6 h-3 Z M38.5,62 h3 v3 h-3 Z M38.5,104 h3 v7 h-3 Z M38.5,116 h3 v2 h-3 Z M38.5,122 h3 v4 h-3 Z M38.5,168 h3 v6 h-3 Z M38.5,180 h3 v3 h-3 Z M38.5,198 h3 v5 h-3 Z" />
        <path d="M14,86.5 h4 v3 h-4 Z M22,86.5 h2 v3 h-2 Z M56,86.5 h5 v3 h-5 Z M64,86.5 h2 v3 h-2 Z M24,36.5 h3 v3 h-3 Z M53,36.5 h4 v3 h-4 Z M23,150.5 h3 v3 h-3 Z M54,150.5 h3 v3 h-3 Z" />
      </g>
      <path className={styles.golgothaMound} d="M4,240 C14,224 26,226 40,228 C54,226 66,224 76,240 Z" />
    </svg>
  );
}

/** 水面の上、水深10mより浅いところの浜辺 */
export default function Beach() {
  return (
    <div className={styles.beach}>
      <Shore variant="wide" />
      <Shore variant="narrow" />
      <div className={styles.object}>
        <RedSeaToggle />
        <Golgotha />
      </div>
    </div>
  );
}
