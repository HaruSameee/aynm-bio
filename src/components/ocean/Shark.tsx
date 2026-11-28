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
};

export function Shark({ s }: { s: Swimmer }) {
  const shape = SHARKS[s.kind];
  const style = {
    "--w": s.w,
    "--y": s.y,
    "--dur": `${s.dur}s`,
    "--at": `${s.at}s`,
    "--fill": s.fill,
    "--blur": s.blur ? `${s.blur}px` : undefined,
    "--still": s.still ?? "22vw",
    "--bob": `${(3.6 + (s.dur % 7) * 0.4).toFixed(1)}s`,
  } as CSSProperties;

  const cls = [
    styles.swimmer,
    s.reverse ? styles.rev : "",
    s.blur ? styles.far : "",
    s.wideOnly ? styles.wideOnly : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span aria-hidden="true" className={cls} style={style}>
      <svg className={styles.fish} viewBox={`0 0 ${shape.w} ${shape.h}`}>
        <path d={shape.d} fillRule="evenodd" />
        {shape.riders ? <path d={shape.riders} /> : null}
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
