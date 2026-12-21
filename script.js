// ---- Config -------------------------------------------------------------
// Add your own templates: drop images or GIFs into /templates and list them here.
const TEMPLATES = [
  // { name: "Drake", src: "templates/drake.jpg" },
  // { name: "Dancing", src: "templates/dance.gif" },
];

const BUILTIN_BACKGROUNDS = [
  { name: "Blue",   colors: ["#4f8cff", "#1f3a8a"] },
  { name: "Sunset", colors: ["#ff7e5f", "#feb47b"] },
  { name: "Mint",   colors: ["#43e97b", "#38f9d7"] },
  { name: "Purple", colors: ["#a18cd1", "#fbc2eb"] },
  { name: "Dark",   colors: ["#232526", "#414345"] },
];

const MAX_SIZE = 480;     // longest side of the meme in pixels (keeps GIFs small)
const GIF_FPS = 20;       // frame rate for generated (non-GIF source) animations
const MAX_GIF_FRAMES = 150; // uploaded GIFs with more frames are thinned out

// ---- Elements -----------------------------------------------------------
const $ = (id) => document.getElementById(id);
const canvas = $("canvas");
const ctx = canvas.getContext("2d");

const els = {
  upload: $("upload"), emoji: $("emoji"),
  top: $("topText"), bottom: $("bottomText"),
  size: $("fontSize"), sizeVal: $("sizeVal"),
  textColor: $("textColor"), strokeColor: $("strokeColor"), font: $("fontFamily"),
  motion: $("motion"), textMotion: $("textMotion"),
  speed: $("speed"), speedVal: $("speedVal"),
  duration: $("duration"), durationVal: $("durationVal"), durationField: $("durationField"),
  templates: $("templates"),
  downloadGif: $("downloadGif"), download: $("download"), reset: $("reset"),
  status: $("status"), resultWrap: $("resultWrap"), result: $("result"),
};

// ---- State --------------------------------------------------------------
// bg.kind: "gradient" | "image" | "gif"
let bg = { kind: "gradient", gradient: BUILTIN_BACKGROUNDS[0], w: MAX_SIZE, h: MAX_SIZE };
let exporting = false;
let startTime = performance.now();
let lastGifUrl = null;

function setStatus(msg, isError = false) {
  els.status.textContent = msg;
  els.status.classList.toggle("error", isError);
}

// ---- Rendering ----------------------------------------------------------
// t is time in milliseconds. frameIndex is only used for GIF sources.
function render(t, frameIndex) {
  const w = bg.w, h = bg.h;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const speed = Number(els.speed.value);
  const phase = (t / 1000) * speed * 2 * Math.PI; // one full cycle per 1/speed seconds
  const motion = els.motion.value;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (motion === "colorcycle" && "filter" in ctx) {
    ctx.filter = `hue-rotate(${(phase * 180 / Math.PI) % 360}deg)`;
  }

  if (bg.kind === "gradient") {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg.gradient.colors[0]);
    g.addColorStop(1, bg.gradient.colors[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const emoji = els.emoji.value.trim();
    if (emoji) {
      ctx.save();
      applyMotion(motion, phase, w, h, 1);
      ctx.font = `${Math.min(w, h) * 0.5}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(emoji, 0, 0);
      ctx.restore();
    }
  } else {
    let source;
    if (bg.kind === "gif") {
      if (frameIndex === undefined) frameIndex = gifIndexAt(t);
      source = bg.frames[frameIndex].canvas;
    } else {
      source = bg.img;
    }
    ctx.save();
    // Zoom in a little so moving the picture never shows empty edges.
    const margin = motion === "none" || motion === "colorcycle" ? 1 : 1.12;
    applyMotion(motion, phase, w, h, margin);
    ctx.drawImage(source, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.restore();

  const fontSize = Number(els.size.value) * (w / 600);
  const tm = els.textMotion.value;
  drawText(els.top.value, "top", fontSize, phase, tm);
  drawText(els.bottom.value, "bottom", fontSize, phase, tm);
}

// Moves the origin to the centre of the canvas, then applies the motion.
function applyMotion(motion, phase, w, h, baseScale) {
  let tx = 0, ty = 0, sc = baseScale, rot = 0;
  switch (motion) {
    case "shake":
      tx = Math.sin(phase * 6) * w * 0.012;
      ty = Math.cos(phase * 8) * h * 0.012;
      break;
    case "pulse":
      sc = baseScale * (1 + 0.08 * Math.sin(phase));
      break;
    case "bounce":
      ty = -Math.abs(Math.sin(phase / 2)) * h * 0.06 + h * 0.03;
      break;
    case "wiggle":
      rot = Math.sin(phase) * 0.06;
      break;
    case "kenburns":
      sc = baseScale + 0.08 * (0.5 - 0.5 * Math.cos(phase));
      tx = Math.sin(phase) * w * 0.02;
      ty = Math.cos(phase) * h * 0.015;
      break;
  }
  ctx.translate(w / 2 + tx, h / 2 + ty);
  ctx.rotate(rot);
  ctx.scale(sc, sc);
}

function drawText(text, position, fontSize, phase, tm) {
  text = text.trim().toUpperCase();
  if (!text) return;

  ctx.font = `${fontSize}px "${els.font.value}", Impact, sans-serif`;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, fontSize / 8);
  ctx.strokeStyle = els.strokeColor.value;

  const w = canvas.width, h = canvas.height;
  const lines = wrapText(text, w * 0.92);
  const lineHeight = fontSize * 1.1;
  const padding = h * 0.03;

  lines.forEach((line, i) => {
    const y = position === "top"
      ? padding + lineHeight * (i + 0.5)
      : h - padding - lineHeight * (lines.length - 1 - i + 0.5);

    let dx = 0, dy = 0, sc = 1;
    let fill = els.textColor.value;
    const k = i + (position === "top" ? 0 : 3); // offsets so lines don't move in lockstep

    switch (tm) {
      case "bounce":
        dy = -Math.abs(Math.sin(phase / 2 + k * 0.4)) * fontSize * 0.35;
        break;
      case "shake":
        dx = Math.sin(phase * 8 + k) * fontSize * 0.05;
        dy = Math.cos(phase * 10 + k) * fontSize * 0.05;
        break;
      case "pop":
        sc = 1 + 0.12 * Math.sin(phase + k * 0.5);
        break;
      case "rainbow":
        fill = `hsl(${((phase * 180 / Math.PI) + k * 50) % 360}, 100%, 60%)`;
        break;
    }

    ctx.save();
    ctx.translate(w / 2 + dx, y + dy);
    ctx.scale(sc, sc);
    ctx.fillStyle = fill;

    if (tm === "wave") {
      drawWaveLine(line, phase + k * 0.8, fontSize);
    } else {
      ctx.textAlign = "center";
      ctx.strokeText(line, 0, 0);
      ctx.fillText(line, 0, 0);
    }
    ctx.restore();
  });
}

function drawWaveLine(line, phase, fontSize) {
  ctx.textAlign = "left";
  const chars = [...line];
  const widths = chars.map((c) => ctx.measureText(c).width);
  let x = -widths.reduce((a, b) => a + b, 0) / 2;
  chars.forEach((c, idx) => {
    const y = Math.sin(phase - idx * 0.55) * fontSize * 0.14;
    ctx.strokeText(c, x, y);
    ctx.fillText(c, x, y);
    x += widths[idx];
  });
}

function wrapText(text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// ---- Preview loop -------------------------------------------------------
function loop(now) {
  if (!exporting) render(now - startTime);
  requestAnimationFrame(loop);
}

function gifIndexAt(t) {
  const tt = t % bg.total;
  let acc = 0;
  for (let i = 0; i < bg.frames.length; i++) {
    acc += bg.frames[i].delay;
    if (tt < acc) return i;
  }
  return bg.frames.length - 1;
}

// ---- Loading images and GIFs --------------------------------------------
function fitSize(w, h) {
  const s = Math.min(1, MAX_SIZE / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load that image."));
    img.src = src;
  });
}

async function loadSource(blobOrUrl, isGif) {
  setStatus("Loading…");
  try {
    if (isGif) {
      const buf = blobOrUrl instanceof Blob
        ? await blobOrUrl.arrayBuffer()
        : await (await fetch(blobOrUrl)).arrayBuffer();
      bg = decodeGif(buf);
      setStatus(bg.frames.length > 1
        ? `GIF loaded (${bg.frames.length} frames).`
        : "Image loaded.");
    } else {
      const url = blobOrUrl instanceof Blob ? URL.createObjectURL(blobOrUrl) : blobOrUrl;
      const img = await loadImageElement(url);
      const { w, h } = fitSize(img.naturalWidth, img.naturalHeight);
      bg = { kind: "image", img, w, h };
      setStatus("");
    }
    startTime = performance.now();
    updateControlsForSource();
  } catch (err) {
    console.error(err);
    setStatus(err.message || "Could not load that file.", true);
  }
}

function decodeGif(buffer) {
  const gif = gifuct.parseGIF(buffer);
  const raw = gifuct.decompressFrames(gif, true);
  const W = gif.lsd.width, H = gif.lsd.height;
  const { w, h } = fitSize(W, H);

  const full = document.createElement("canvas");
  full.width = W; full.height = H;
  const fctx = full.getContext("2d", { willReadFrequently: true });
  const tmp = document.createElement("canvas");
  const tctx = tmp.getContext("2d");

  // Thin out very long GIFs so exporting stays fast.
  const step = Math.max(1, Math.ceil(raw.length / MAX_GIF_FRAMES));

  const frames = [];
  let acc = 0, prevDisposal = 0, prevDims = null, saved = null;

  raw.forEach((f, i) => {
    if (prevDisposal === 2 && prevDims) {
      fctx.clearRect(prevDims.left, prevDims.top, prevDims.width, prevDims.height);
    } else if (prevDisposal === 3 && saved) {
      fctx.putImageData(saved, 0, 0);
    }
    if (f.disposalType === 3) saved = fctx.getImageData(0, 0, W, H);

    const { width, height, left, top } = f.dims;
    tmp.width = width; tmp.height = height;
    tctx.putImageData(new ImageData(f.patch, width, height), 0, 0);
    fctx.drawImage(tmp, left, top);

    acc += Math.max(20, f.delay || 100);
    if ((i + 1) % step === 0 || i === raw.length - 1) {
      const snap = document.createElement("canvas");
      snap.width = w; snap.height = h;
      snap.getContext("2d").drawImage(full, 0, 0, w, h);
      frames.push({ canvas: snap, delay: acc });
      acc = 0;
    }
    prevDisposal = f.disposalType;
    prevDims = f.dims;
  });

  const total = frames.reduce((a, f) => a + f.delay, 0);
  return { kind: "gif", frames, total, w, h };
}

// The "Length" slider only matters when we generate the animation ourselves.
function updateControlsForSource() {
  els.durationField.style.opacity = bg.kind === "gif" ? 0.4 : 1;
  els.duration.disabled = bg.kind === "gif";
  els.emoji.disabled = bg.kind !== "gradient";
}

// ---- Background buttons -------------------------------------------------
function buildTemplateButtons() {
  els.templates.innerHTML = "";

  BUILTIN_BACKGROUNDS.forEach((g, i) => {
    const btn = document.createElement("button");
    btn.title = g.name;
    btn.style.background = `linear-gradient(135deg, ${g.colors[0]}, ${g.colors[1]})`;
    if (i === 0) btn.classList.add("active");
    btn.addEventListener("click", () => {
      bg = { kind: "gradient", gradient: g, w: MAX_SIZE, h: MAX_SIZE };
      setActive(btn);
      updateControlsForSource();
      setStatus("");
    });
    els.templates.appendChild(btn);
  });

  TEMPLATES.forEach((t) => {
    const btn = document.createElement("button");
    btn.title = t.name;
    const img = document.createElement("img");
    img.src = t.src;
    img.alt = t.name;
    btn.appendChild(img);
    btn.addEventListener("click", () => {
      loadSource(t.src, /\.gif($|\?)/i.test(t.src));
      setActive(btn);
    });
    els.templates.appendChild(btn);
  });
}

function setActive(btn) {
  els.templates.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
}

// ---- Export -------------------------------------------------------------
function wait() { return new Promise((r) => setTimeout(r, 0)); }

async function exportGif() {
  if (exporting) return;

  const isGifSource = bg.kind === "gif";
  const animated = isGifSource || els.motion.value !== "none" || els.textMotion.value !== "none";
  if (!animated) {
    setStatus("Choose a picture motion or text motion first, or upload a GIF.", true);
    return;
  }

  // Build the list of frames to render.
  const plan = [];
  if (isGifSource) {
    let t = 0;
    bg.frames.forEach((f, i) => { plan.push({ t, i, delay: f.delay }); t += f.delay; });
  } else {
    const delay = 1000 / GIF_FPS;
    const n = Number(els.duration.value) * GIF_FPS;
    for (let i = 0; i < n; i++) plan.push({ t: i * delay, i: undefined, delay });
  }

  exporting = true;
  els.downloadGif.disabled = true;
  setStatus("Rendering frames… 0%");

  try {
    const gif = new GIF({
      workers: 2,
      quality: 10,
      width: bg.w,
      height: bg.h,
      workerScript: "lib/gif.worker.js",
    });

    for (let k = 0; k < plan.length; k++) {
      render(plan[k].t, plan[k].i);
      gif.addFrame(canvas, { copy: true, delay: plan[k].delay });
      if (k % 4 === 0) {
        setStatus(`Rendering frames… ${Math.round((k / plan.length) * 100)}%`);
        await wait();
      }
    }

    gif.on("progress", (p) => setStatus(`Encoding GIF… ${Math.round(p * 100)}%`));
    const blob = await new Promise((resolve, reject) => {
      gif.on("finished", resolve);
      gif.on("abort", () => reject(new Error("Encoding was cancelled.")));
      gif.render();
    });

    if (lastGifUrl) URL.revokeObjectURL(lastGifUrl);
    lastGifUrl = URL.createObjectURL(blob);

    els.result.src = lastGifUrl;
    els.resultWrap.hidden = false;

    const a = document.createElement("a");
    a.href = lastGifUrl;
    a.download = "meme.gif";
    a.click();

    setStatus(`Done. ${(blob.size / 1024 / 1024).toFixed(2)} MB`);
  } catch (err) {
    console.error(err);
    const hint = location.protocol === "file:"
      ? " Open the page through a web server (see the README) rather than double-clicking the file."
      : "";
    setStatus("Could not create the GIF: " + (err.message || err) + hint, true);
  } finally {
    exporting = false;
    els.downloadGif.disabled = false;
    startTime = performance.now();
  }
}

// ---- Events -------------------------------------------------------------
els.upload.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  els.templates.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
  loadSource(file, file.type === "image/gif");
});

[els.size, els.speed, els.duration].forEach((el) =>
  el.addEventListener("input", () => {
    els.sizeVal.textContent = els.size.value;
    els.speedVal.textContent = els.speed.value;
    els.durationVal.textContent = els.duration.value;
  })
);

els.downloadGif.addEventListener("click", exportGif);

els.download.addEventListener("click", () => {
  render(0, bg.kind === "gif" ? 0 : undefined);
  const a = document.createElement("a");
  a.download = "meme.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
});

els.reset.addEventListener("click", () => {
  els.top.value = "";
  els.bottom.value = "";
  els.emoji.value = "😎";
  els.size.value = 48;
  els.textColor.value = "#ffffff";
  els.strokeColor.value = "#000000";
  els.font.value = "Impact";
  els.motion.value = "bounce";
  els.textMotion.value = "wave";
  els.speed.value = 1;
  els.duration.value = 2;
  els.upload.value = "";
  els.sizeVal.textContent = 48;
  els.speedVal.textContent = 1;
  els.durationVal.textContent = 2;
  els.resultWrap.hidden = true;
  bg = { kind: "gradient", gradient: BUILTIN_BACKGROUNDS[0], w: MAX_SIZE, h: MAX_SIZE };
  buildTemplateButtons();
  updateControlsForSource();
  setStatus("");
});

// ---- Init ---------------------------------------------------------------
buildTemplateButtons();
updateControlsForSource();
els.top.value = "WHEN YOU SHIP ON FRIDAY";
els.bottom.value = "AND IT WORKS";
requestAnimationFrame(loop);
