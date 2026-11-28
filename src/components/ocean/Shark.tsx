import { useId, type CSSProperties } from "react";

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
  /** 体の色（不透明な色。重ねた切れ目が濃くならないよう、透明度は alpha で別に付ける） */
  color: string;
  /** 体の濃さ（0〜1）。水の色に溶けるよう薄めにする */
  alpha: number;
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
  /** 小魚の群れがどれだけ怖がるか（0〜1）。ホホジロ 1.0、ジンベエ 0.35 など。省略すると 0.7 */
  threat?: number;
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

/** 尾を振るリズムのずれ（秒、負の値）。種類と速さから決まるので、群れは揃って振る */
function phase(s: Swimmer, beat: number) {
  let h = Math.round(s.dur * 7);
  for (const c of s.kind) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return -beat * (1 + (h % 100) / 100);
}

const sec = (v: number) => `${+v.toFixed(3)}s`;

export function Shark({ s }: { s: Swimmer }) {
  const shape = SHARKS[s.kind];
  const { wave, slope } = drift(s);
  const { mid, tail, y } = shape.joints;
  const beat = shape.beat;
  const lag = beat * (shape.view === "top" ? 0.16 : 0.15);
  const at = phase(s, beat);
  const id = `shark${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const style = {
    "--w": s.w,
    "--y": s.y,
    "--dur": `${s.dur}s`,
    "--at": `${s.at}s`,
    "--fill": s.color,
    "--blur": s.blur ? `${s.blur}px` : undefined,
    "--still": s.still ?? "22vw",
    // 体全体のゆったりした上下は、尾のリズムの3.5倍
    "--bob": sec(beat * 3.5),
    "--wave": wave,
    "--slope": slope,
    // 進む向きの傾き（度）: 波の分は 2π·wave、全体の分は slope を道のりで割る
    "--wave-tilt": +(((2 * Math.PI * wave) / PATH_VW) * DEG).toFixed(2),
    "--slope-tilt": +((slope / PATH_VW) * DEG).toFixed(2),
    // 尾びれ。関節の座標は viewBox の単位（SVG の中では px と同じ）
    "--mid-x": mid,
    "--tail-x": tail,
    "--joint-y": y,
    "--beat-half": sec(beat / 2),
    "--beat-quarter": sec(beat / 4),
    "--beat-at": sec(at),
    "--beat-at-tail": sec(at + lag),
  } as CSSProperties;

  const cls = [
    styles.swimmer,
    s.reverse ? styles.rev : "",
    s.blur ? styles.far : "",
    s.wideOnly ? styles.wideOnly : "",
    s.rare ? styles.rare : "",
    styles[shape.view],
  ]
    .filter(Boolean)
    .join(" ");

  // 同じ形を3回描き、前・胴の後ろ・尾に切る。曲げても関節の線は動かないので、重なりは継ぎ目が見えない程度の薄さでいい。
  // 厚く重ねると、重なった部分だけ曲がり方が違って段になり、尾が途切れて見える
  const lap = 1.5;
  const span = { y: -shape.h, height: shape.h * 3 };
  // 口と牙は体の影に切り込む。evenodd なので、口の形で穴があき、その中の牙の形がまた体の色で埋まる
  const d = [shape.d, shape.mouth, shape.teeth].filter(Boolean).join(" ");
  const body = (part: "f" | "r" | "t") => (
    <path clipPath={`url(#${id}${part})`} d={d} fillRule="evenodd" />
  );

  return (
    <span aria-hidden="true" className={cls} data-swimmer="" data-threat={s.threat ?? 0.7} style={style}>
      <svg className={styles.fish} viewBox={`0 0 ${shape.w} ${shape.h}`}>
        <defs>
          <clipPath id={`${id}f`}>
            <rect x={-shape.w} width={shape.w + mid + lap} {...span} />
          </clipPath>
          <clipPath id={`${id}r`}>
            <rect x={mid - lap} width={tail - mid + lap * 2} {...span} />
          </clipPath>
          <clipPath id={`${id}t`}>
            <rect x={tail - lap} width={shape.w * 2} {...span} />
          </clipPath>
        </defs>
        <g opacity={s.alpha}>
          <g className={styles.front}>
            {body("f")}
            {shape.riders ? <path d={shape.riders} /> : null}
            <g className={styles.rear}>
              {body("r")}
              <g className={styles.tail}>
                <g className={styles.squash}>{body("t")}</g>
              </g>
            </g>
          </g>
        </g>
        {/* 発光は体の透明度に引っぱられないよう外に出し、前の部分と一緒に動かす */}
        {shape.glow ? (
          <g className={styles.front}>
            <path className={styles.glow} d={shape.glow} />
          </g>
        ) : null}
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
