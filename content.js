const DEFAULTS = {
  enabled: true,

  // Width control
  chatWidthPercent: 72,   // % of viewport width
  chatMinPercent: 40,
  chatMaxPercent: 85,
  aggressiveWidth: false, // safe vs aggressive targeting

  // Visual style
  compact: false,
  highContrast: false,
  crtScanlines: false,
  scanlineSpeed: 5,
  flickerStrength: 3,
  crtVignette: true,
  reduceMotion: true,
  monoFont: true
};

const STYLE_ID = "gemini-retro-style";
const CRT_SCANLINES_ID = "gemini-retro-scanlines";
const CRT_VIGNETTE_ID = "gemini-retro-vignette";

async function getSettings() {
  return new Promise((resolve) => {
    try {
      chrome.storage.sync.get(DEFAULTS, (items) => {
        if (chrome.runtime.lastError) {
          console.warn("[Gemini Retro] Storage error:", chrome.runtime.lastError);
          resolve(DEFAULTS);
          return;
        }
        resolve(items);
      });
    } catch (e) {
      // Extension context invalidated (extension was reloaded)
      console.warn("[Gemini Retro] Extension context invalidated, using defaults");
      resolve(DEFAULTS);
    }
  });
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function ensureStyleInjected() {
  if (document.getElementById(STYLE_ID)) {
    console.log("[Gemini Retro] Style already injected");
    return;
  }

  console.log("[Gemini Retro] Injecting styles...");
  const style = document.createElement("style");
  style.id = STYLE_ID;

  // Load CSS file content (MV3-safe)
  fetch(chrome.runtime.getURL("retro.css"))
    .then((r) => r.text())
    .then((css) => {
      style.textContent = css;
      // Try multiple insertion points
      if (document.head) {
        document.head.appendChild(style);
      } else if (document.documentElement) {
        document.documentElement.appendChild(style);
      } else {
        document.appendChild(style);
      }
      console.log("[Gemini Retro] CSS injected successfully, length:", css.length);
    })
    .catch((err) => {
      console.error("[Gemini Retro] Failed to load CSS:", err);
      // Fallback: minimal CSS so extension still "works"
      style.textContent = `:root{--retro-enabled:0}`;
      (document.documentElement || document.head).appendChild(style);
    });
}

function applySettings(s) {
  const root = document.documentElement;
  console.log("[Gemini Retro] Applying settings:", s);

  // Master enable
  root.dataset.grEnabled = String(!!s.enabled);

  // Classes via data-attributes (easier than toggling many classes)
  root.dataset.grCompact = String(!!s.compact);
  root.dataset.grHighContrast = String(!!s.highContrast);
  root.dataset.grScanlines = String(!!s.crtScanlines);
  root.dataset.grVignette = String(!!s.crtVignette);
  root.dataset.grReduceMotion = String(!!s.reduceMotion);
  root.dataset.grMonoFont = String(!!s.monoFont);
  root.dataset.grAggressiveWidth = String(!!s.aggressiveWidth);

  // Width vars - all in percentages now with safe limits
  const pct = clamp(Number(s.chatWidthPercent) || DEFAULTS.chatWidthPercent, 45, 90);
  const minPct = clamp(Number(s.chatMinPercent) || DEFAULTS.chatMinPercent, 30, 70);
  const maxPct = clamp(Number(s.chatMaxPercent) || DEFAULTS.chatMaxPercent, 50, 85);

  root.style.setProperty("--gr-chat-width", `${pct}vw`);
  root.style.setProperty("--gr-chat-min", `${minPct}vw`);
  root.style.setProperty("--gr-chat-max", `${maxPct}vw`);
  
  console.log("[Gemini Retro] Applied width:", pct + "vw", "min:", minPct + "vw", "max:", maxPct + "vw");
  
  // Apply CRT effects via DOM elements (more reliable than CSS pseudo-elements)
  // Use explicit null/undefined check since 0 is a valid value
  const speed = clamp(s.scanlineSpeed !== undefined ? Number(s.scanlineSpeed) : 5, 0, 10);
  const flicker = clamp(s.flickerStrength !== undefined ? Number(s.flickerStrength) : 3, 0, 10);
  applyCRTEffects(s.enabled && s.crtScanlines, s.enabled && s.crtVignette, speed, flicker);
  
  // Apply width to chat containers
  if (s.enabled) {
    applyWidthToContainers(pct, minPct, maxPct, s.aggressiveWidth);
  }
}

// Create/update CRT overlay elements
const CRT_NOISE_ID = "gemini-retro-noise";

function applyCRTEffects(showScanlines, showVignette, speed = 5, flicker = 3) {
  // Wait for body to be ready
  if (!document.body) {
    setTimeout(() => applyCRTEffects(showScanlines, showVignette, speed, flicker), 100);
    return;
  }
  
  // Calculate animation duration from speed (0 = static, 10 = gentle scroll)
  // Speed 0 = no animation at all, Speed 1 = very slow (25s), Speed 10 = gentle (5s)
  // Using a gentler curve so max speed isn't overwhelming
  const animDuration = speed === 0 ? 0 : 25 - (speed * 2);
  
  // Calculate flicker intensity (0 = none, 10 = subtle-moderate)
  // Much more subtle scale: 0 = off, 1 = barely visible, 5 = subtle, 10 = noticeable but not overwhelming
  // Opacity range: 0 = 0%, 1 = 0.5%, 5 = 1.5%, 10 = 3%
  const flickerOpacity = flicker === 0 ? 0 : 0.003 + (flicker * 0.003);
  const flickerVariance = flicker * 0.001; // Very subtle variance
  
  // Scanline opacity also scales with flicker (0.1 to 0.25)
  const scanlineOpacity = 0.1 + (flicker * 0.015);
  
  // Inject keyframes for scanline animation if not already present
  let styleEl = document.getElementById("gemini-retro-crt-anim");
  if (styleEl) styleEl.remove(); // Remove to update with new flicker values
  
  styleEl = document.createElement("style");
  styleEl.id = "gemini-retro-crt-anim";
  styleEl.textContent = `
    @keyframes gr-scanline-scroll {
      0% { background-position: 0 0; }
      100% { background-position: 0 100px; }
    }
    @keyframes gr-noise-flicker {
      0%, 100% { opacity: ${flickerOpacity}; }
      10% { opacity: ${flickerOpacity + flickerVariance}; }
      30% { opacity: ${Math.max(0, flickerOpacity - flickerVariance)}; }
      50% { opacity: ${flickerOpacity + flickerVariance * 0.5}; }
      70% { opacity: ${flickerOpacity}; }
      90% { opacity: ${flickerOpacity + flickerVariance}; }
    }
    @keyframes gr-flicker {
      0% { opacity: 0.97; }
      5% { opacity: 0.95; }
      10% { opacity: 0.98; }
      15% { opacity: 0.96; }
      20% { opacity: 0.99; }
      50% { opacity: 0.96; }
      80% { opacity: 0.98; }
      90% { opacity: 0.95; }
      100% { opacity: 0.97; }
    }
  `;
  document.head.appendChild(styleEl);
  
  // Scanlines - animated scrolling effect
  let scanlines = document.getElementById(CRT_SCANLINES_ID);
  if (showScanlines) {
    // Remove existing to update speed
    if (scanlines) {
      scanlines.remove();
    }
    
    scanlines = document.createElement("div");
    scanlines.id = CRT_SCANLINES_ID;
    
    const animStyle = speed === 0 
      ? '' 
      : `animation: gr-scanline-scroll ${animDuration}s linear infinite;`;
    
    scanlines.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      height: ${speed === 0 ? '100%' : '200%'};
      pointer-events: none;
      z-index: 2147483646;
      background: repeating-linear-gradient(
        to bottom,
        rgba(0, 0, 0, 0) 0px,
        rgba(0, 0, 0, 0) 2px,
        rgba(0, 0, 0, ${scanlineOpacity}) 2px,
        rgba(0, 0, 0, ${scanlineOpacity}) 4px
      );
      background-size: 100% 4px;
      ${animStyle}
    `;
    document.documentElement.appendChild(scanlines);
    console.log("[Gemini Retro] Scanlines added, speed:", speed, "duration:", animDuration + "s");
    
    // Add noise overlay
    let noise = document.getElementById(CRT_NOISE_ID);
    // Remove and recreate to update flicker strength
    if (noise) noise.remove();
    
    noise = document.createElement("div");
    noise.id = CRT_NOISE_ID;
    // Create SVG noise filter
    noise.innerHTML = `
      <svg style="position:absolute;width:0;height:0;">
        <filter id="gr-noise-filter">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch"/>
          <feColorMatrix type="saturate" values="0"/>
        </filter>
      </svg>
    `;
    
    const noiseAnim = flicker === 0 ? '' : 'animation: gr-noise-flicker 0.15s steps(3) infinite;';
    noise.style.cssText = `
      position: fixed;
      top: -50%;
      left: -50%;
      width: 200%;
      height: 200%;
      pointer-events: none;
      z-index: 2147483645;
      background: transparent;
      filter: url(#gr-noise-filter);
      opacity: ${flickerOpacity};
      ${noiseAnim}
    `;
    document.documentElement.appendChild(noise);
    console.log("[Gemini Retro] Noise overlay added, flicker:", flicker);
  } else {
    if (scanlines) {
      scanlines.remove();
      console.log("[Gemini Retro] Scanlines overlay removed");
    }
    let noise = document.getElementById(CRT_NOISE_ID);
    if (noise) {
      noise.remove();
      console.log("[Gemini Retro] Noise overlay removed");
    }
  }
  
  // Vignette
  let vignette = document.getElementById(CRT_VIGNETTE_ID);
  if (showVignette) {
    if (!vignette) {
      vignette = document.createElement("div");
      vignette.id = CRT_VIGNETTE_ID;
      vignette.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 2147483645;
        background: radial-gradient(
          ellipse at center,
          transparent 0%,
          transparent 50%,
          rgba(0, 0, 0, 0.35) 100%
        );
      `;
      // Append to documentElement (html) to escape body's filter
      document.documentElement.appendChild(vignette);
      console.log("[Gemini Retro] Vignette overlay added to html element");
    }
  } else if (vignette) {
    vignette.remove();
    console.log("[Gemini Retro] Vignette overlay removed");
  }
}

// Find and apply width to chat containers dynamically
function applyWidthToContainers(pct, minPct, maxPct, aggressive) {
  const widthValue = `clamp(${minPct}vw, ${pct}vw, ${maxPct}vw)`;
  
  // Wait for DOM to be ready
  if (!document.body) {
    setTimeout(() => applyWidthToContainers(pct, minPct, maxPct, aggressive), 100);
    return;
  }
  
  // Find potential chat containers by inspecting the DOM structure
  // These are common patterns in Gemini's layout
  const selectors = [
    // Conversation/response areas
    '[class*="conversation"]',
    '[class*="response-container"]',
    '[class*="model-response"]',
    '[class*="query-content"]',
    // Input areas
    '[class*="input-area"]',
    '[class*="text-input-field"]',
    // Generic content wrappers in the main area
    'mat-sidenav-content [class*="content"]:not([class*="sidenav"])',
  ];
  
  if (aggressive) {
    selectors.push(
      'mat-sidenav-content > div > div > div',
      '[class*="scroll-container"] > div',
      '[class*="main-content"]'
    );
  }
  
  let applied = 0;
  selectors.forEach(selector => {
    try {
      document.querySelectorAll(selector).forEach(el => {
        // Don't break the sidebar
        if (el.closest('mat-sidenav') || el.closest('[class*="sidenav"]')) return;
        // Don't break full-width containers
        if (el.closest('[class*="toolbar"]') || el.closest('[class*="header"]')) return;
        
        el.style.maxWidth = widthValue;
        el.style.marginLeft = 'auto';
        el.style.marginRight = 'auto';
        applied++;
      });
    } catch (e) {
      // Selector might be invalid, ignore
    }
  });
  
  if (applied > 0) {
    console.log("[Gemini Retro] Applied width to", applied, "containers");
  }
}

// Re-apply on storage changes (popup updates)
// Wrap in try-catch to handle extension context invalidation
try {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    getSettings().then(applySettings).catch(() => {
      console.warn("[Gemini Retro] Failed to apply settings on change");
    });
  });
} catch (e) {
  console.warn("[Gemini Retro] Could not add storage listener:", e);
}

// Keep style alive in SPA navigations and re-apply width to new content
let widthObserver = null;
function startResilienceObserver() {
  const mo = new MutationObserver(() => {
    if (!document.getElementById(STYLE_ID)) {
      ensureStyleInjected();
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
}

// Watch for new content and apply width settings
function startWidthObserver() {
  if (widthObserver) return;
  
  let debounceTimer = null;
  widthObserver = new MutationObserver(() => {
    // Debounce to avoid too many updates
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      const settings = await getSettings();
      if (settings.enabled) {
        const pct = clamp(Number(settings.chatWidthPercent) || DEFAULTS.chatWidthPercent, 45, 90);
        const minPct = clamp(Number(settings.chatMinPercent) || DEFAULTS.chatMinPercent, 30, 70);
        const maxPct = clamp(Number(settings.chatMaxPercent) || DEFAULTS.chatMaxPercent, 50, 85);
        applyWidthToContainers(pct, minPct, maxPct, settings.aggressiveWidth);
      }
    }, 300);
  });
  
  // Observe the main content area for changes
  const target = document.querySelector('mat-sidenav-content') || document.body;
  widthObserver.observe(target, { childList: true, subtree: true });
  console.log("[Gemini Retro] Width observer started");
}

(async function init() {
  console.log("[Gemini Retro] Extension initializing...");
  ensureStyleInjected();
  const settings = await getSettings();
  applySettings(settings);
  startResilienceObserver();
  
  // Start width observer after a short delay to let the page load
  setTimeout(() => {
    startWidthObserver();
  }, 1000);
  
  console.log("[Gemini Retro] Extension initialized successfully");
})();
