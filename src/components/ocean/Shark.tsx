import type { CSSProperties } from "react";

import styles from "./ocean.module.css";
import { SHARKS, type SharkKind } from "./sharks";

/** 背景を横切る1匹ぶんの設定 */
export type Swimmer = {
  kind: SharkKind;
  /** 横幅（CSS の長さ） */
  w: string;
  /** 親の中での上端の位置 */
  y: string;
  /** 画面を横切るのにかかる秒数 */
  dur: number;
  /** 開始のずらし（秒。負の値で途中から泳いでいる） */
  at: number;
  /** 体の色（水の色に溶けるよう半透明で） */
  fill: string;
  /** true なら左から右へ */
  reverse?: boolean;
  /** 遠くにいるものは少しぼかす（px） */
  blur?: number;
  /** 動きを減らす設定のときに止めておく横位置 */
  still?: string;
  /** 狭い画面では出さない */
  wideOnly?: boolean;
  /** まれにしか通らない（周期の4割で横切り、残りは画面の外） */
  rare?: boolean;
  /** 上下にゆれる波の大きさ（vw）。省略すると1匹ごとに少しずつ違う値 */
  wave?: number;
  /** 横切るあいだに全体で上下する量（vw）。正なら画面の左ほど低い。省略すると1匹ごとに違う値 */
  slope?: number;
};

/** 画面を横切る道のりのおおよその長さ（vw）。上下の動きから体の傾きを出すのに使う */
const PATH_VW = 115;
const DEG = 180 / Math.PI;

/** 指定がないときの上下の動き。設定から決まる値なので、描くたびに変わらない */
function drift(s: Swimmer) {
  let h = Math.round(s.dur * 7 + Math.abs(s.at) * 13);
  for (const c of s.kind) h = (h * 31 + c.charCodeAt(0)) % 9973;
  const wave = s.wave ?? 0.8 + (h % 7) * 0.2;
  const slope = s.slope ?? (3 + (h % 8)) * ((h >> 3) % 2 ? 1 : -1);
  return { wave, slope };
}

export function Shark({ s }: { s: Swimmer }) {
  const shape = SHARKS[s.kind];
  const { wave, slope } = drift(s);
  const style = {
    "--w": s.w,
    "--y": s.y,
    "--dur": `${s.dur}s`,
    "--at": `${s.at}s`,
    "--fill": s.fill,
    "--blur": s.blur ? `${s.blur}px` : undefined,
    "--still": s.still ?? "22vw",
    "--bob": `${(3.6 + (s.dur % 7) * 0.4).toFixed(1)}s`,
    "--wave": wave,
    "--slope": slope,
    // 進む向きの傾き（度）: 波の分は 2π·wave、全体の分は slope を道のりで割る
    "--wave-tilt": +(((2 * Math.PI * wave) / PATH_VW) * DEG).toFixed(2),
    "--slope-tilt": +((slope / PATH_VW) * DEG).toFixed(2),
  } as CSSProperties;

  const cls = [
    styles.swimmer,
    s.reverse ? styles.rev : "",
    s.blur ? styles.far : "",
    s.wideOnly ? styles.wideOnly : "",
    s.rare ? styles.rare : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span aria-hidden="true" className={cls} style={style}>
      <svg className={styles.fish} viewBox={`0 0 ${shape.w} ${shape.h}`}>
        <path d={shape.d} fillRule="evenodd" />
        {shape.riders ? <path d={shape.riders} /> : null}
        {shape.mouth ? <path className={styles.mouth} d={shape.mouth} /> : null}
        {shape.teeth ? <path className={styles.teeth} d={shape.teeth} /> : null}
        {shape.glow ? <path className={styles.glow} d={shape.glow} /> : null}
      </svg>
    </span>
  );
}

export function Sharks({ list }: { list: ReadonlyArray<Swimmer> }) {
  return (
    <>
      {list.map((s, i) => (
        <Shark key={`${s.kind}-${i}`} s={s} />
      ))}
    </>
  );
}

/** 水中の光（光の筋とコースティクス）。親が position を持つこと */
export function Sunlight({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`${styles.sunlight} ${className ?? ""}`}>
      <div className={styles.rays} />
      <div className={styles.caustics} />
    </div>
  );
}
