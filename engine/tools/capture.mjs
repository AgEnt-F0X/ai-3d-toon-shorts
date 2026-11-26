// Low-CPU Throttled Headless Chrome ANGLE WebGL capture runner for ricks-3d-toon-shorts:
//   node tools/capture.mjs check                          -> verify WebGL boot, shaders, shots, captions & sweep frames
//   node tools/capture.mjs stills review/s "20,120,330"   -> render full-res keyframe stills (JPEGs)
//   node tools/capture.mjs sheet review/sheet.jpg [stepF] -> render time-stamped contact sheet
//   node tools/capture.mjs video renders/out.mp4          -> render 30fps MP4 muxed with data/mix.wav
//
// Mandatory CPU Throttling:
//   - FFmpeg always spawned with '-threads 2'
//   - Inter-frame micro-pause to prevent 100% CPU lockup on Windows
import { spawn, spawnSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = process.cwd();
const CHROME = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => p && fs.existsSync(p));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [mode, ...rest] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const flags = new Set(process.argv.slice(2).filter((a) => a.startsWith("--")));

const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".wav": "audio/wav", ".png": "image/png", ".jpg": "image/jpeg",
};

function serve(port = 0) {
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent((req.url || "/").split("?")[0]);
      const f = path.join(ROOT, u === "/" ? "index.html" : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        r.writeHead(404); r.end(); return;
      }
      r.writeHead(200, { "Content-Type": MIME[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(port, "127.0.0.1", () => res(srv));
  });
}

async function openPage(port) {
  if (!CHROME) throw new Error("Chrome/Edge not found!");
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "ricks3d-engine-"));
  const qs = process.env.QS || "";
  const chrome = spawn(CHROME, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${prof}`,
    "--no-first-run", "--no-default-browser-check", "--hide-scrollbars",
    "--window-size=1080,1920", "--ignore-gpu-blocklist", "--use-gl=angle",
    "--enable-unsafe-swiftshader", "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding", "about:blank",
  ], { stdio: "ignore" });

  let dbg;
  for (let i = 0; i < 200 && !dbg; i++) {
    try { dbg = fs.readFileSync(path.join(prof, "DevToolsActivePort"), "utf8").split("\n")[0].trim(); }
    catch { await sleep(100); }
  }
  if (!dbg) throw new Error("Chrome DevTools port did not start");

  const targetUrl = `http://127.0.0.1:${port}/index.html?capture=1${qs}`;
  const r = await fetch(`http://127.0.0.1:${dbg}/json/new?${encodeURIComponent(targetUrl)}`, { method: "PUT" });
  const target = await r.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pend = new Map(), logs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) {
      const p = pend.get(m.id); pend.delete(m.id);
      m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    } else if (m.method === "Runtime.exceptionThrown") {
      logs.push("EXCEPTION: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
      logs.push("CONSOLE ERROR: " + m.params.args.map((a) => a.value ?? a.description).join(" "));
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params }));
  });
  const ev = async (expression) => {
    const x = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text);
    return x.result.value;
  };
  await send("Runtime.enable");

  for (let i = 0; ; i++) {
    const st = await ev("window.OP ? (OP.bootError ? 'ERR:' + OP.bootError : OP.ready) : false").catch(() => false);
    if (st === true) break;
    if (typeof st === "string") throw new Error("Boot failed: " + st + "\n" + logs.join("\n"));
    if (i > 600) throw new Error("Boot timeout\n" + logs.join("\n"));
    await sleep(100);
  }
  const close = () => {
    try { ws.close(); } catch {}
    try { chrome.kill("SIGKILL"); } catch {}
    setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 250).unref();
  };
  return { ev, logs, close };
}

const jpg = (dataUrl) => Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");

const srv = await serve(0);
const port = srv.address().port;
let P = await openPage(port);

try {
  const total = await P.ev("OP.totalFrames()");
  const dur = await P.ev("OP.duration()");

  if (mode === "check") {
    console.log(`WebGL Boot OK — ${total} frames (${dur.toFixed(2)} s @ 30 fps)`);
    for (const s of await P.ev("OP.shots()")) {
      console.log(`  Shot ${s.id}: f${String(s.a).padStart(3, "0")} -> f${String(s.b).padStart(3, "0")} [${s.light?.padEnd(6) || "day   "}] ${s.note || ""}`);
    }
    const caps = await P.ev("OP.captions()");
    console.log(`  Captions loaded: ${caps?.length || 0} synced chunks`);
    let bad = 0;
    for (let f = 0; f < total; f += 30) {
      try { await P.ev(`OP.drawFrame(${f})`); }
      catch (e) { bad++; console.log(`  FRAME ERROR at f${f}: ${e.message}`); }
    }
    if (P.logs.length) console.log(P.logs.join("\n"));
    console.log(bad === 0 && P.logs.length === 0 ? "CHECK OK" : "CHECK FAILED");
    if (bad > 0 || P.logs.length > 0) process.exitCode = 1;
  } else if (mode === "stills") {
    const prefix = path.resolve(ROOT, rest[0] || "review/f_");
    fs.mkdirSync(path.dirname(prefix), { recursive: true });
    const frames = (rest[1] || "0,120,330,680,830").split(",").map(Number);
    for (const f of frames) {
      const t0 = Date.now();
      const buf = jpg(await P.ev(`OP.frameJpeg(${f}, 0.92, false)`));
      const outPath = `${prefix}${String(f).padStart(4, "0")}.jpg`;
      fs.writeFileSync(outPath, buf);
      console.log(`still f${f} -> ${outPath} (${((Date.now() - t0) / 1000).toFixed(2)}s)`);
    }
  } else if (mode === "sheet") {
    const out = path.resolve(ROOT, rest[0] || "review/sheet.jpg");
    const stepF = +(rest[1] || 20);
    const cols = +(rest[2] || 10);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ricks3d-sheet-"));
    let n = 0;
    for (let f = 0; f < total; f += stepF) {
      fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(4, "0")}.jpg`), jpg(await P.ev(`OP.frameJpeg(${f}, 0.82, true)`)));
    }
    const rows = Math.ceil(n / cols);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const r = spawnSync("ffmpeg", [
      "-threads", "2", "-v", "error", "-y", "-framerate", "1", "-i", path.join(tmp, "f%04d.jpg"),
      "-vf", `scale=216:384,tile=${cols}x${rows}:padding=4:color=black`, "-frames:v", "1", "-q:v", "3", out,
    ]);
    fs.rmSync(tmp, { recursive: true, force: true });
    if (r.status) throw new Error("ffmpeg sheet failed");
    console.log(`Contact sheet saved: ${out} (${n} frames)`);
  } else if (mode === "video") {
    const out = path.resolve(ROOT, rest[0] || "renders/video.mp4");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const mix = path.join(ROOT, "data/mix.wav");
    const hasMix = fs.existsSync(mix);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ricks3d-vid-"));
    const qual = flags.has("--draft") ? 0.82 : 0.94;
    const CHUNK = 250;
    const segs = [];
    const t0 = Date.now();

    try {
      for (let start = 0; start < total; start += CHUNK) {
        const end = Math.min(total, start + CHUNK);
        const segDir = path.join(tmp, `seg_${segs.length}`);
        fs.mkdirSync(segDir, { recursive: true });
        for (let f = start; f < end; f++) {
          const b = jpg(await P.ev(`OP.frameJpeg(${f}, ${qual}, false)`));
          fs.writeFileSync(path.join(segDir, `f${String(f - start).padStart(4, "0")}.jpg`), b);
          if (f % 60 === 0) {
            console.log(`Captured ${f}/${total} frames (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
            await sleep(2);
          }
        }
        P.close();
        await sleep(500);
        const segMp4 = path.join(tmp, `seg_${segs.length}.mp4`);
        const enc = spawnSync("ffmpeg", [
          "-threads", "1",
          "-v", "error", "-y", "-framerate", "30", "-i", path.join(segDir, "f%04d.jpg"),
          "-c:v", "libx264", "-preset", flags.has("--draft") ? "ultrafast" : "fast",
          "-x264-params", "rc-lookahead=10:sync-lookahead=0",
          "-crf", flags.has("--draft") ? "26" : "18", "-pix_fmt", "yuv420p", "-an", segMp4,
        ], { stdio: "inherit" });
        fs.rmSync(segDir, { recursive: true, force: true });
        if (enc.status) throw new Error(`ffmpeg segment ${segs.length} failed with code ${enc.status}`);
        segs.push(segMp4);
        if (end < total) {
          P = await openPage(port);
        }
      }

      console.log(`Captured ${total}/${total} frames (${((Date.now() - t0) / 1000).toFixed(1)}s). Concatenating + muxing audio...`);
      const listPath = path.join(tmp, "concat.txt");
      fs.writeFileSync(listPath, segs.map((s) => `file '${s.replace(/\\/g, "/")}'`).join("\n"));
      const mux = spawnSync("ffmpeg", [
        "-threads", "2",
        "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", listPath,
        ...(hasMix ? ["-i", mix] : ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]),
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out,
      ], { stdio: "inherit" });
      if (mux.status) throw new Error(`ffmpeg concat/mux failed with code ${mux.status}`);
      console.log(`DONE: ${out} (${total} frames, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
} finally {
  P.close();
  srv.close();
  process.exit(process.exitCode || 0);
}
