// Loads the preprocessed brain (see prep/build_data.py).

export class DataMissingError extends Error {}

async function bin(name, Ctor) {
  const r = await fetch(`data/${name}`);
  if (!r.ok) throw new DataMissingError(name);
  return new Ctor(await r.arrayBuffer());
}

export async function loadBrain() {
  const r = await fetch("data/meta.json");
  if (!r.ok) throw new DataMissingError("meta.json");
  const meta = await r.json();
  const [pos, group, indptr, indices, weights] = await Promise.all([
    bin("pos.bin", Float32Array),
    bin("group.bin", Uint8Array),
    bin("indptr.bin", Uint32Array),
    bin("indices.bin", Uint32Array),
    bin("weights.bin", Int16Array),
  ]);
  if (group.length !== meta.n || indptr.length !== meta.n + 1) throw new DataMissingError("size mismatch");
  return { meta, pos, group, net: { n: meta.n, indptr, indices, weights } };
}
