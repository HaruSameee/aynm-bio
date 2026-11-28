"use client";

import { useEffect, useState } from "react";

import styles from "./hrsm.module.css";
import { SEA_EVENT, SEA_KEY } from "./sea";

function oceanRoot() {
  return document.querySelector<HTMLElement>("[data-ocean]");
}

/** ゴルゴダオブジェクトの横に立てる、海を赤くするボタン */
export default function RedSeaToggle() {
  const [red, setRed] = useState(false);

  useEffect(() => {
    const root = oceanRoot();
    if (!root) return;
    // ページ内の移動でこのページに来たときは最初のスクリプトが走らないので、ここでも反映する
    try {
      if (root.dataset.sea !== "red" && localStorage.getItem(SEA_KEY) === "red") {
        root.dataset.sea = "red";
        window.dispatchEvent(new Event(SEA_EVENT));
      }
    } catch {
      // 読めなければ青い海のまま
    }
    setRed(root.dataset.sea === "red");
  }, []);

  function flip() {
    const root = oceanRoot();
    if (!root) return;
    const next = !red;
    if (next) root.dataset.sea = "red";
    else delete root.dataset.sea;
    try {
      if (next) localStorage.setItem(SEA_KEY, "red");
      else localStorage.removeItem(SEA_KEY);
    } catch {
      // 保存できない環境でも、この場では切り替わる
    }
    setRed(next);
    window.dispatchEvent(new Event(SEA_EVENT));
  }

  return (
    <button aria-pressed={red} className={styles.seaToggle} onClick={flip} type="button">
      <span aria-hidden="true" className={styles.seaDot} />
      {red ? "青い海にもどす" : "海を赤くする"}
    </button>
  );
}
