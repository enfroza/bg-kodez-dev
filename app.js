const mode = document.body.dataset.mode || "normal";
const $ = (id) => document.getElementById(id);
const drop = $("drop"), fileInput = $("fileInput"), workspace = $("workspace");
const stage = $("stage"), canvas = $("resultCanvas"), beforeImg = $("beforeImg");
const compare = $("compare"), statusEl = $("status"), progressWrap = $("progressWrap"), barFill = $("barFill");
const downloadBtn = $("downloadBtn"), resetBtn = $("resetBtn"), formatSel = $("formatSel");
const customColor = $("customColor");

let cutoutImg = null;
let bgChoice = mode === "passport" || mode === "product" ? "white" : "transparent";
if (mode === "passport") bgChoice = "white";

document.querySelectorAll(".swatch").forEach((b) => {
  if (b.dataset.bg === bgChoice) b.classList.add("active");
  b.addEventListener("click", () => {
    document.querySelectorAll(".swatch").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    bgChoice = b.dataset.bg;
    render();
  });
});
customColor?.addEventListener("input", () => {
  document.querySelectorAll(".swatch").forEach((x) => x.classList.remove("active"));
  bgChoice = customColor.value;
  render();
});
compare?.addEventListener("input", () => {
  const v = Number(compare.value);
  beforeImg.style.clipPath = `inset(0 ${100 - v}% 0 0)`;
});

$("browseBtn").addEventListener("click", (ev) => { ev.stopPropagation(); fileInput.click(); });
// Tap anywhere on the drop zone (mobile-friendly), plus a camera option on touch devices.
drop.addEventListener("click", () => fileInput.click());
if (window.matchMedia("(pointer: coarse)").matches) {
  const camBtn = document.createElement("button");
  camBtn.className = "btn secondary cameraBtn";
  camBtn.type = "button";
  camBtn.textContent = "📷 Take photo";
  const camInput = document.createElement("input");
  camInput.type = "file";
  camInput.accept = "image/*";
  camInput.setAttribute("capture", "environment");
  camInput.hidden = true;
  camBtn.addEventListener("click", (ev) => { ev.stopPropagation(); camInput.click(); });
  camInput.addEventListener("change", () => camInput.files[0] && handleFile(camInput.files[0]));
  $("browseBtn").after(camBtn, camInput);
}
fileInput.addEventListener("change", () => fileInput.files[0] && handleFile(fileInput.files[0]));
["dragenter", "dragover"].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.add("drag"); }));
["dragleave", "drop"].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.remove("drag"); }));
drop.addEventListener("drop", (ev) => {
  const f = ev.dataTransfer.files[0];
  if (f) handleFile(f);
});
window.addEventListener("paste", (ev) => {
  const item = [...(ev.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
  if (item) handleFile(item.getAsFile());
});
resetBtn.addEventListener("click", () => location.reload());
downloadBtn.addEventListener("click", download);

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.classList.toggle("error", isError);
}
function setProgress(pct) {
  progressWrap.classList.add("show");
  barFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
}

async function handleFile(file) {
  if (!file.type.startsWith("image/")) { alert("Please choose an image file."); return; }
  if (file.size > 25 * 1024 * 1024) { alert("Image is too large (max 25 MB)."); return; }

  drop.style.display = "none";
  workspace.classList.add("show");
  downloadBtn.disabled = true;
  beforeImg.src = URL.createObjectURL(file);
  setProgress(2);
  setStatus("Loading AI model… first use downloads about 50 MB, then it is cached.");

  try {
    const { removeBackground } = await import("https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm");
    const blob = await removeBackground(file, {
      model: "small",
      progress: (key, current, total) => {
        if (total > 0) {
          const pct = Math.round((current / total) * 100);
          setProgress(Math.min(92, 5 + pct * 0.87));
          setStatus(key.includes("fetch") || key.includes("download")
            ? `Downloading AI model… ${pct}% (only the first time)`
            : "Removing background…");
        }
      },
      output: { format: "image/png", quality: 1, type: "foreground" },
    });
    cutoutImg = await loadImage(URL.createObjectURL(blob));
    setProgress(100);
    setStatus("Done. Choose a background, then download.");
    downloadBtn.disabled = false;
    render();
    setTimeout(() => progressWrap.classList.remove("show"), 600);
  } catch (err) {
    console.error(err);
    setStatus("Something went wrong while processing. Try a smaller image or another browser.", true);
    downloadBtn.disabled = true;
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function fillBackground(ctx, w, h) {
  if (bgChoice === "transparent") return;
  ctx.fillStyle = bgChoice === "white" ? "#ffffff"
    : bgChoice === "blue" ? "#2f6fd6"
    : bgChoice === "black" ? "#000000"
    : bgChoice;
  ctx.fillRect(0, 0, w, h);
}

function render() {
  if (!cutoutImg) return;
  const ctx = canvas.getContext("2d");

  if (mode === "passport") {
    canvas.width = 700; canvas.height = 900;
    fillBackground(ctx, canvas.width, canvas.height);
    // Cover-crop the cutout into a 35x45 style frame.
    const scale = Math.max(canvas.width / cutoutImg.naturalWidth, canvas.height / cutoutImg.naturalHeight);
    const w = cutoutImg.naturalWidth * scale, h = cutoutImg.naturalHeight * scale;
    ctx.drawImage(cutoutImg, (canvas.width - w) / 2, Math.min(0, (canvas.height - h) / 3), w, h);
  } else if (mode === "sticker") {
    canvas.width = 512; canvas.height = 512;
    const max = 440;
    const scale = Math.min(max / cutoutImg.naturalWidth, max / cutoutImg.naturalHeight);
    const w = Math.round(cutoutImg.naturalWidth * scale), h = Math.round(cutoutImg.naturalHeight * scale);
    const x = (512 - w) / 2, y = (512 - h) / 2;
    // White sticker outline: draw a tinted silhouette around the subject.
    const sil = document.createElement("canvas");
    sil.width = w; sil.height = h;
    const sctx = sil.getContext("2d");
    sctx.drawImage(cutoutImg, 0, 0, w, h);
    sctx.globalCompositeOperation = "source-in";
    sctx.fillStyle = "#ffffff";
    sctx.fillRect(0, 0, w, h);
    const r = 10;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 24) {
      ctx.drawImage(sil, x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.drawImage(cutoutImg, x, y, w, h);
  } else {
    const maxDim = 4096;
    const scale = Math.min(1, maxDim / Math.max(cutoutImg.naturalWidth, cutoutImg.naturalHeight));
    canvas.width = Math.round(cutoutImg.naturalWidth * scale);
    canvas.height = Math.round(cutoutImg.naturalHeight * scale);
    fillBackground(ctx, canvas.width, canvas.height);
    ctx.drawImage(cutoutImg, 0, 0, canvas.width, canvas.height);
  }
  beforeImg.style.clipPath = `inset(0 ${100 - Number(compare.value)}% 0 0)`;
}

function download() {
  if (!cutoutImg) return;
  let type = "image/png", ext = "png";
  const choice = formatSel ? formatSel.value : "png";
  if (mode === "sticker") { type = "image/webp"; ext = "webp"; }
  else if (choice === "jpg" && bgChoice !== "transparent") { type = "image/jpeg"; ext = "jpg"; }
  else if (choice === "webp") { type = "image/webp"; ext = "webp"; }

  canvas.toBlob((blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bg-kodez-${mode}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, type, 0.95);
}
