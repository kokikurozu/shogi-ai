importScripts("call.js" + location.search);
let e;
onmessage = async ({data: d}) => {
  if (d.m) {
    e = WebAssembly.instantiate(d.m, {env: {now: () => performance.now()}}).then(i => {
      const x = i.exports, p = x.alloc(d.b.byteLength);
      new Uint8Array(x.memory.buffer).set(new Uint8Array(d.b), p);
      if (!x.load(p, d.b.byteLength)) throw Error("AIのデータが壊れています。ページを読み込み直してください。");
      return x;
    });
    e.catch(() => {});
    return;
  }
  try { postMessage(call(await e, "think", d.q.moves, d.q.level, d.seed)) }
  catch (x) { if (x instanceof WebAssembly.RuntimeError) setTimeout(() => { throw x }); else postMessage({error: x.message}) }
};
