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
  広い画面と狭い画面で波打ち際の位置を変える（狭い画面では台地を広くして槍を立てる）。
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

/**
  砂に突き立った赤い槍。2本の筋が螺旋にねじれて柄になり、先は二股に分かれる。
  自前の図形で、本編の絵は使っていない。二股の穂先を砂に刺し、ねじれた柄の端を空に向けている。
*/
const LANCE = (() => {
  const cx = 20;
  const amp = 4.2;
  const period = 24;
  const bottom = 300;
  // ねじれの終わりで2本がちょうど左右に開くよう、周期の 1/4 ずれた高さで止める
  const top = bottom - period * 8.25;
  const prong = 5.6;
  const tipBase = 26;
  const f = (v: number) => +v.toFixed(1);
  const back: string[] = [];
  const front: string[] = [];
  for (const sign of [1, -1]) {
    let seg = "";
    let wasFront: boolean | null = null;
    for (let y = bottom; y >= top - 0.01; y -= 1) {
      const t = ((bottom - y) / period) * 2 * Math.PI;
      const x = cx + sign * amp * Math.sin(t);
      const isFront = sign * Math.cos(t) > 0;
      if (wasFront !== null && isFront !== wasFront) {
        (wasFront ? front : back).push(seg + `L${f(x)},${f(y)}`);
        seg = "";
      }
      seg += `${seg ? "L" : "M"}${f(x)},${f(y)}`;
      wasFront = isFront;
    }
    (wasFront ? front : back).push(seg);
  }
  // 二股: ねじれの終わりから少し開いて、まっすぐ伸びる（描いたあと上下を反転するので、実際は下向きの穂先）
  const prongs = [1, -1].map(
    (sign) =>
      `M${f(cx + sign * amp)},${f(top)} C${f(cx + sign * amp)},${f(top - 10)} ${f(cx + sign * prong)},${f(top - 14)} ${f(cx + sign * prong)},${f(top - 24)} L${f(cx + sign * prong)},${tipBase}`,
  );
  const tips = [1, -1]
    .map((sign) => {
      const x = cx + sign * prong;
      return `M${f(x - 1.9)},${tipBase} L${f(x + 1.9)},${tipBase} L${f(x + sign * 0.6)},3 Z`;
    })
    .join(" ");
  return { back: back.join(" "), front: [...front, ...prongs].join(" "), tips };
})();

function Lance() {
  return (
    <svg aria-hidden="true" className={styles.lance} viewBox="0 0 40 300">
      {/* 二股の穂先を砂に刺し、ねじれた柄の端を空に向ける（上下を反転して描く） */}
      <g transform="translate(0 300) scale(1 -1)">
        <path className={styles.lanceBack} d={LANCE.back} fill="none" />
        <path className={styles.lanceFront} d={LANCE.front} fill="none" />
        <path className={styles.lanceTip} d={LANCE.tips} />
      </g>
      <path className={styles.lanceMound} d="M0,300 C8,288 14,289 20,290 C26,289 32,288 40,300 Z" />
    </svg>
  );
}

/** 水面の上、水深10mより浅いところの浜辺 */
export default function Beach() {
  return (
    <div className={styles.beach} data-waterline="">
      <Shore variant="wide" />
      <Shore variant="narrow" />
      <div className={styles.object}>
        <RedSeaToggle />
        <Lance />
      </div>
    </div>
  );
}
