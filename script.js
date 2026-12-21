// ---- Config -------------------------------------------------------------
// Add your own templates: drop images into /templates and list them here.
const TEMPLATES = [
  // { name: "Drake", src: "templates/drake.jpg" },
  // { name: "Distracted Boyfriend", src: "templates/distracted.jpg" },
];

// Built-in solid/gradient backgrounds so the app works out of the box.
const BUILTIN_BACKGROUNDS = [
  { name: "Blue",   colors: ["#4f8cff", "#1f3a8a"] },
  { name: "Sunset", colors: ["#ff7e5f", "#feb47b"] },
  { name: "Mint",   colors: ["#43e97b", "#38f9d7"] },
  { name: "Purple", colors: ["#a18cd1", "#fbc2eb"] },
  { name: "Dark",   colors: ["#232526", "#414345"] },
];

// ---- Elements -----------------------------------------------------------
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

const els = {
  upload: $("upload"),
  top: $("topText"),
  bottom: $("bottomText"),
  size: $("fontSize"),
  sizeVal: $("sizeVal"),
  textColor: $("textColor"),
  strokeColor: $("strokeColor"),
  font: $("fontFamily"),
  templates: $("templates"),
  download: $("download"),
  copy: $("copy"),
  reset: $("reset"),
};

// ---- State --------------------------------------------------------------
let currentImage = null;      // HTMLImageElement or null
let currentGradient = BUILTIN_BACKGROUNDS[0];

// ---- Drawing ------------------------------------------------------------
function draw() {
  const MAX = 700;

  if (currentImage) {
    const scale = Math.min(1, MAX / Math.max(currentImage.width, currentImage.height));
    canvas.width = Math.round(currentImage.width * scale);
    canvas.height = Math.round(currentImage.height * scale);
    ctx.drawImage(currentImage, 0, 0, canvas.width, canvas.height);
  } else {
    canvas.width = 600;
    canvas.height = 600;
    const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    g.addColorStop(0, currentGradient.colors[0]);
    g.addColorStop(1, currentGradient.colors[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const fontSize = Number(els.size.value) * (canvas.width / 600);
  drawText(els.top.value, "top", fontSize);
  drawText(els.bottom.value, "bottom", fontSize);
}

function drawText(text, position, fontSize) {
  text = text.trim().toUpperCase();
  if (!text) return;

  ctx.font = `${fontSize}px "${els.font.value}", Impact, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = position === "top" ? "top" : "bottom";
  ctx.fillStyle = els.textColor.value;
  ctx.strokeStyle = els.strokeColor.value;
  ctx.lineWidth = Math.max(2, fontSize / 8);
  ctx.lineJoin = "round";

  const maxWidth = canvas.width * 0.92;
  const lines = wrapText(text, maxWidth);
  const lineHeight = fontSize * 1.1;
  const padding = canvas.height * 0.03;

  lines.forEach((line, i) => {
    let y;
    if (position === "top") {
      y = padding + i * lineHeight;
    } else {
      y = canvas.height - padding - (lines.length - 1 - i) * lineHeight;
    }
    ctx.strokeText(line, canvas.width / 2, y);
    ctx.fillText(line, canvas.width / 2, y);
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

// ---- Templates ----------------------------------------------------------
function buildTemplateButtons() {
  els.templates.innerHTML = "";

  BUILTIN_BACKGROUNDS.forEach((bg, i) => {
    const btn = document.createElement("button");
    btn.title = bg.name;
    btn.style.background = `linear-gradient(135deg, ${bg.colors[0]}, ${bg.colors[1]})`;
    if (i === 0) btn.classList.add("active");
    btn.addEventListener("click", () => {
      currentImage = null;
      currentGradient = bg;
      setActive(btn);
      draw();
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
      loadImage(t.src);
      setActive(btn);
    });
    els.templates.appendChild(btn);
  });
}

function setActive(btn) {
  els.templates.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
}

function loadImage(src) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => { currentImage = img; draw(); };
  img.onerror = () => alert("Could not load that image.");
  img.src = src;
}

// ---- Events -------------------------------------------------------------
els.upload.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  loadImage(url);
  els.templates.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
});

["input", "change"].forEach((evt) => {
  [els.top, els.bottom, els.size, els.textColor, els.strokeColor, els.font].forEach((el) =>
    el.addEventListener(evt, () => {
      els.sizeVal.textContent = els.size.value;
      draw();
    })
  );
});

els.download.addEventListener("click", () => {
  const a = document.createElement("a");
  a.download = "meme.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
});

els.copy.addEventListener("click", async () => {
  try {
    const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    els.copy.textContent = "✅ Copied";
  } catch {
    els.copy.textContent = "Copy not supported";
  }
  setTimeout(() => (els.copy.textContent = "📋 Copy"), 1500);
});

els.reset.addEventListener("click", () => {
  els.top.value = "";
  els.bottom.value = "";
  els.size.value = 48;
  els.sizeVal.textContent = 48;
  els.textColor.value = "#ffffff";
  els.strokeColor.value = "#000000";
  els.font.value = "Impact";
  els.upload.value = "";
  currentImage = null;
  currentGradient = BUILTIN_BACKGROUNDS[0];
  buildTemplateButtons();
  draw();
});

// ---- Init ---------------------------------------------------------------
buildTemplateButtons();
els.top.value = "WHEN YOU SHIP ON FRIDAY";
els.bottom.value = "AND IT WORKS";
draw();
