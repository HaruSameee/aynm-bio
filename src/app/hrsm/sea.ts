/* 青い海と赤い海の切り替えで、サーバー側とブラウザ側の両方から使う値 */

/** 海の色が切り替わったときに window へ流すイベント名 */
export const SEA_EVENT = "aynm:sea";
export const SEA_KEY = "aynm-sea";

/**
  ページの最初に流す小さなスクリプト。保存されている海の色を、描画の前に反映する。
  こうしないと、赤い海を選んだ人がリロードしたときに一瞬だけ青い海が見える。
*/
export const SEA_BOOT = `try{if(localStorage.getItem("${SEA_KEY}")==="red")document.currentScript.parentElement.setAttribute("data-sea","red")}catch(e){}`;
