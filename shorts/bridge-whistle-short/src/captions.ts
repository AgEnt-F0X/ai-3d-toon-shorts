// RicksClips-style 1-2 word burned-in captions (RULEBOOK.md):
//   - Hard swaps on each word / short pair (articles "a", "the", "an", "to", "in", "of" pair with the next word)
//   - Bold white geometric sans (Arial Black / Inter Black), thick near-black outline, soft drop shadow, y = 70% height
export type WordItem = { w: string; line: number; s: number; e: number; f: number };
export type CapChunk = { text: string; s: number; e: number };

const SHORT_PAIR = new Set(["a", "an", "the", "to", "in", "of", "at", "on", "by", "it's", "so", "you"]);

export function buildCaptionChunks(words: WordItem[]): CapChunk[] {
  const chunks: CapChunk[] = [];
  let i = 0;
  while (i < words.length) {
    const cur = words[i];
    const clean = cur.w.toLowerCase().replace(/[^a-z']/g, "");
    if (i + 1 < words.length && words[i + 1].line === cur.line && SHORT_PAIR.has(clean) && words[i + 1].w.length <= 9) {
      const nxt = words[i + 1];
      chunks.push({ text: `${cur.w} ${nxt.w}`, s: cur.s, e: nxt.e });
      i += 2;
    } else {
      chunks.push({ text: cur.w, s: cur.s, e: cur.e });
      i += 1;
    }
  }
  // Bridge tiny < 90ms gaps inside the same sentence so captions don't flicker off for 1 frame between syllables
  for (let k = 0; k + 1 < chunks.length; k++) {
    const gap = chunks[k + 1].s - chunks[k].e;
    if (gap > 0 && gap < 0.09) chunks[k].e = chunks[k + 1].s;
  }
  return chunks;
}

export function drawCaption(ctx: CanvasRenderingContext2D, chunks: CapChunk[], t: number, W: number, H: number) {
  const ch = chunks.find((c) => t >= c.s - 0.01 && t < c.e + 0.02);
  if (!ch) return;
  const k = H / 1920;
  const fontSize = Math.round(92 * k);
  const y = Math.round(1335 * k);
  const x = Math.round(W * 0.5);

  ctx.save();
  ctx.font = `900 ${fontSize}px "Arial Black", "Segoe UI Black", Impact, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;

  // Soft shadow behind stroke
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = Math.round(14 * k);
  ctx.shadowOffsetY = Math.round(5 * k);
  ctx.strokeStyle = "#08080c";
  ctx.lineWidth = Math.round(20 * k);
  ctx.strokeText(ch.text, x, y);

  // Crisp white fill (no shadow inside fill)
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(ch.text, x, y);
  ctx.restore();
}
