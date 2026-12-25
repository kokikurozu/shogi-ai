// wasm の関数に文字列を渡し、JSON を受け取る
function call(e, name, text, ...rest) {
  const b = new TextEncoder().encode(text), p = e.alloc(b.length);
  new Uint8Array(e.memory.buffer).set(b, p);
  const a = e[name](p, b.length, ...rest);
  return JSON.parse(new TextDecoder().decode(new Uint8Array(e.memory.buffer, a, e.len())));
}
