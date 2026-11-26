// Zero-bloat Headless Chrome ANGLE WebGL capture runner for ricks-3d-toon-shorts:
//   node tools/capture.mjs check                          -> verify WebGL boot, shaders, shots, captions & sweep frames
//   node tools/capture.mjs stills review/s "20,120,330"   -> render full-res keyframe stills (JPEGs)
//   node tools/capture.mjs sheet review/sheet.jpg [stepF] -> render time-stamped contact sheet
//   node tools/capture.mjs video renders/out.mp4 [--draft] [--480p] -> render 30fps MP4 muxed with data/mix.wav
import { spawn, spawnSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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

async function openPage(port, is480p = false) {
  if (!CHROME) throw new Error("Chrome/Edge not found!");
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "ricks3d-chrome-"));
  const qs = process.env.QS || "";
  const winW = is480p ? 480 : 1080;
  const winH = is480p ? 854 : 1920;
  const chrome = spawn(CHROME, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${prof}`,
    "--no-first-run", "--no-default-browser-check", "--hide-scrollbars",
    `--window-size=${winW},${winH}`, "--ignore-gpu-blocklist", "--use-gl=angle",
    "--enable-unsafe-swiftshader", "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding", "about:blank",
  ], { stdio: "ignore" });

  let dbg;
  for (let i = 0; i < 200 && !dbg; i++) {
    try { dbg = fs.readFileSync(path.join(prof, "DevToolsActivePort"), "utf8").split("\n")[0].trim(); }
    catch { await sleep(100); }
  }
  if (!dbg) throw new Error("Chrome DevTools port did not start");

  const scaleParam = is480p ? "&scale=0.444444" : "";
  const targetUrl = `http://127.0.0.1:${port}/index.html?capture=1${scaleParam}${qs}`;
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
    const i = ++id;
    pend.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });

  await send("Page.enable");
  await send("Runtime.enable");

  const ev = async (expr) => {
    const res = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    return res.result?.value;
  };

  for (let i = 0; i < 150; i++) {
    const ok = await ev("Boolean(window.OP && window.OP.ready)");
    const err = await ev("window.OP?.bootError");
    if (err) throw new Error("Boot error in page: " + err);
    if (ok) break;
    await sleep(80);
  }

  return {
    chrome, ws, prof, ev, logs,
    close: () => {
      try { ws.close(); } catch {}
      try { chrome.kill(); } catch {}
      try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
    },
  };
}

const jpg = (dataUrl) => Buffer.from(dataUrl.replace(/^data:image\/jpeg;base64,/, ""), "base64");

const srv = await serve();
const port = srv.address().port;
const is480p = flags.has("--480p");
const P = await openPage(port, is480p);

try {
  const total = await P.ev("OP.totalFrames()");
  const dur = await P.ev("OP.duration()");
  const shots = await P.ev("OP.shots()");
  const caps = await P.ev("OP.captions()");

  if (mode === "check") {
    console.log(`WebGL Boot OK — ${total} frames (${dur.toFixed(2)} s @ 30 fps)`);
    for (const s of shots) {
      console.log(`  Shot ${s.id}: f${String(s.a).padStart(3, "0")} -> f${String(s.b).padStart(3, "0")} [${s.light.padEnd(6)}] ${s.note}`);
    }
    console.log(`  Captions loaded: ${caps.length} synced 1-2 word chunks`);
    let bad = 0;
    for (let f = 0; f < total; f += 60) {
      const u = await P.ev(`(OP.drawFrame(${f}), true)`);
      if (!u) bad++;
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
      "-v", "error", "-y", "-framerate", "1", "-i", path.join(tmp, "f%04d.jpg"),
      "-vf", `scale=216:384,tile=${cols}x${rows}:padding=4:color=black`, "-frames:v", "1", "-q:v", "3", out,
    ]);
    fs.rmSync(tmp, { recursive: true, force: true });
    if (r.status) throw new Error("ffmpeg sheet failed");
    console.log(`Contact sheet saved: ${out} (${n} frames)`);
  } else if (mode === "video") {
    const out = path.resolve(ROOT, rest[0] || "renders/mine-salting.mp4");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const mix = path.join(ROOT, "data/mix.wav");
    const hasMix = fs.existsSync(mix);
    const isDraft = flags.has("--draft") || is480p;

    const ffArgs = [
      "-v", "error", "-y", "-f", "image2pipe", "-framerate", "30", "-i", "-",
      ...(hasMix ? ["-i", mix] : ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]),
      "-map", "0:v:0", "-map", "1:a:0",
      "-c:v", "libx264", "-threads", "0",
      "-preset", "ultrafast",
      "-crf", isDraft ? "24" : "18",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out,
    ];

    const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "inherit", "inherit"] });
    ff.stdin.on("error", (e) => {
      if (e.code !== "EPIPE") console.error("ffmpeg stdin error:", e);
    });

    const throttle = process.env.THROTTLE_MS ? Number(process.env.THROTTLE_MS) : 0;
    const t0 = Date.now();
    for (let f = 0; f < total; f++) {
      const b = jpg(await P.ev(`OP.frameJpeg(${f}, ${isDraft ? 0.80 : 0.92}, false)`));
      if (!ff.stdin.write(b)) {
        await new Promise((r) => {
          const timer = setTimeout(r, 60);
          ff.stdin.once("drain", () => { clearTimeout(timer); r(); });
        });
      }
      if (throttle > 0) await sleep(throttle);
      if (f % 60 === 0) process.stdout.write(`\rRendered ${f}/${total} frames (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    console.log(`\nDONE: ${out} (${total} frames, ${((Date.now() - t0) / 1000).toFixed(1)}s, 480p=${is480p})`);
  }
} finally {
  P.close();
  srv.close();
  process.exit(process.exitCode || 0);
}
