const gecir = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
export const deflate = b => gecir(b, new CompressionStream('deflate'));
export const inflate = b => gecir(b, new DecompressionStream('deflate'));
