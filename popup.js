const DEFAULTS = {
  enabled: true,
  chatWidthPercent: 72,
  chatMinPercent: 40,
  chatMaxPercent: 85,
  aggressiveWidth: false,
  compact: false,
  highContrast: false,
  crtScanlines: false,
  scanlineSpeed: 5,
  flickerStrength: 3,
  crtVignette: true,
  reduceMotion: true,
  monoFont: true
};

// Clamp helper
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

const el = (id) => document.getElementById(id);

// Debounce helper to prevent exceeding storage quota
let saveTimeout = null;
let pendingSaves = {};

function debouncedSave(key, value) {
  pendingSaves[key] = value;
  
  if (saveTimeout) clearTimeout(saveTimeout);
  
  saveTimeout = setTimeout(() => {
    chrome.storage.sync.set(pendingSaves, () => {
      if (chrome.runtime.lastError) {
        console.warn("Storage save error:", chrome.runtime.lastError);
      }
    });
    pendingSaves = {};
  }, 200); // Wait 200ms after last change before saving
}

async function load() {
  const data = await new Promise((resolve) => chrome.storage.sync.get(DEFAULTS, resolve));

  // Clamp values to safe ranges on load
  data.chatWidthPercent = clamp(data.chatWidthPercent, 45, 90);
  data.chatMinPercent = clamp(data.chatMinPercent, 30, 70);
  data.chatMaxPercent = clamp(data.chatMaxPercent, 50, 85);

  for (const k of Object.keys(DEFAULTS)) {
    const node = el(k);
    if (!node) continue;
    if (node.type === "checkbox") node.checked = !!data[k];
    else node.value = data[k];
  }

  updateOutputs();
}

function updateOutputs() {
  el("chatWidthPercentOut").textContent = `${el("chatWidthPercent").value}%`;
}

function wire() {
  for (const k of Object.keys(DEFAULTS)) {
    const node = el(k);
    if (!node) continue;

    node.addEventListener("input", () => {
      let v;
      if (node.type === "checkbox") v = node.checked;
      else if (node.type === "number" || node.type === "range") v = Number(node.value);
      else v = node.value;

      // Clamp width values to safe ranges
      if (k === "chatWidthPercent") v = clamp(v, 45, 90);
      if (k === "chatMinPercent") v = clamp(v, 30, 70);
      if (k === "chatMaxPercent") v = clamp(v, 50, 85);

      debouncedSave(k, v);
      updateOutputs();
    });
  }

  // Reset button
  el("resetBtn").addEventListener("click", async () => {
    await new Promise((resolve) => chrome.storage.sync.clear(resolve));
    // Small delay to avoid quota issues
    setTimeout(async () => {
      await new Promise((resolve) => chrome.storage.sync.set(DEFAULTS, resolve));
      load();
    }, 100);
  });
}

load();
wire();
