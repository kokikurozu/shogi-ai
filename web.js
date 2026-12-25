"use strict";
// ブラウザ版: 局面の判定はこの画面で、AI の思考は別スレッド（worker.js）で動かす
window.Web = (() => {
  let net, worker, job, pct = 0, ready = false;
  const V = document.currentScript.dataset.v, old = "このブラウザではAIを動かせません。新しいChrome、Edge、Firefox、Safari（16.4以降）で開いてください。";
  const get = async u => { const r = await fetch(u + "?v=" + V); if (!r.ok) throw Error("AIのデータを読み込めませんでした。ページを読み込み直してください。"); return r };
  const code = get("shogi.wasm").then(r => r.arrayBuffer()).then(b => WebAssembly.compile(b).catch(() => { throw Error(old) }));
  const main = code.then(m => WebAssembly.instantiate(m, {env: {now: () => performance.now()}})).then(i => i.exports);
  const loadNet = async () => {
    if (!window.DecompressionStream) throw Error(old);
    const r = await get("nn8.dat"), size = 12933737; let n = 0;
    const count = new TransformStream({transform(c, k) { n += c.length; const p = Math.min(99, Math.floor(n / size * 100)); if (p != pct) { pct = p; show() } k.enqueue(c) }});
    const b = await new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    ready = true; show(); return b;
  };
  const load = () => { net = loadNet(); net.catch(() => {}) };
  load();
  const wait = () => ready ? "" : `AIを読み込んでいます（${pct}%）`;
  // 読み込みの進み具合だけを書き換える
  const show = () => { const s = document.querySelector("#status"); if (s && s.firstChild && /^AI(を読み込んで|が考えて)います/.test(s.firstChild.data)) s.firstChild.data = wait() || "AIが考えています" };
  const kill = () => { worker?.terminate(); worker = null };
  async function think(q) {
    const my = job = {}, [m, b] = await Promise.all([code, net.catch(e => { load(); throw e })]);
    if (job != my) return {best: null};
    if (!worker) { worker = new Worker("worker.js?v=" + V); worker.postMessage({m, b}) }
    return new Promise((ok, ng) => {
      my.cancel = () => ok({best: null});
      worker.onmessage = e => { job = null; e.data.error ? ng(Error(e.data.error)) : ok(e.data) };
      worker.onerror = e => { e.preventDefault(); job = null; kill(); ng(Error("AIが止まりました。「待った」か「新しい対局」でやり直してください。")) };
      worker.postMessage({q, seed: Math.floor(Math.random() * 2 ** 48)});
    });
  }
  return {
    wait,
    async api(p, q) {
      const r = p == "think" ? await think(q) : call(await main, "state", q.moves);
      if (r.error) throw Error(r.error); return r;
    },
    stop() { const j = job; job = null; if (j?.cancel) { kill(); j.cancel() } },
  };
})();
