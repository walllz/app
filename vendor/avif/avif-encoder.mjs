/* vendor/avif/avif-encoder.mjs (Wallzz admin, v2.24.0)
   Browsers cannot write AVIF from a canvas, so the admin encodes it with the single-thread WebAssembly build of libavif
   (avif_enc.mjs + avif_enc.wasm, taken from @jsquash/avif 2.1.1 = Squoosh codecs, Apache-2.0, see LICENSE-jsquash.txt).
   Single-thread on purpose: the multi-thread build needs cross-origin isolation (COOP/COEP), which GitHub Pages cannot send.
   Used only by admin.html (dynamic import); the public app never loads these files.
   encodeAvif(imageData, quality, speed) -> Blob('image/avif'). Throws when WebAssembly or the codec is unavailable. */
let mod = null;
export function avifReady(opts) {
  if (!mod) {
    mod = import('./avif_enc.mjs').then((m) => m.default(Object.assign({ locateFile: (p) => new URL(p, import.meta.url).href }, opts || {})));
    mod.catch(() => { mod = null; });
  }
  return mod;
}
export async function encodeAvif(img, quality = 58, speed = 8) {
  const m = await avifReady();
  const out = m.encode(new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.byteLength), img.width, img.height, {
    quality, qualityAlpha: -1, denoiseLevel: 0, tileColsLog2: 0, tileRowsLog2: 0, speed, subsample: 1,
    chromaDeltaQ: false, sharpness: 0, tune: 0, enableSharpYUV: false, bitDepth: 8, lossless: false,
  });
  if (!out || !out.length) throw new Error('AVIF encoding failed');
  return new Blob([new Uint8Array(out)], { type: 'image/avif' });
}
