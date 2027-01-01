/**
 * PaperMochi Animated Cozy Paper Scenery & Custom Background Engine
 * Presets: paper | city | mountain | falls | cafe | night
 * Custom:  any image path (assets/bg.jpg, photo.png, https://...)
 */
(function (global) {
  const PRESETS = ["paper", "city", "mountain", "falls", "cafe", "night"];

  function isImageSpec(spec) {
    if (!spec || typeof spec !== "string") return false;
    return /^(assets\/|https?:\/\/|\.?\/)/i.test(spec) || /\.(png|jpe?g|webp|gif|svg)$/i.test(spec);
  }

  function renderSVG(preset, p) {
    switch (preset) {
      case "city":
        return `
          <svg class="bg-svg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#D8EEF8" />
                <stop offset="60%" stop-color="#FBF7EE" />
                <stop offset="100%" stop-color="#F5E9D3" />
              </linearGradient>
            </defs>
            <rect width="1080" height="1920" fill="url(#${p}-sky)" />
            <!-- Warm Sun -->
            <circle cx="860" cy="240" r="88" fill="#FFD166" stroke="#1F1D1A" stroke-width="5" opacity="0.9" />
            <!-- Drifting Clouds -->
            <g id="${p}-cloud-1" opacity="0.85">
              <path d="M120 340 Q145 295 195 305 Q225 270 275 295 Q315 295 320 340 Z" fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
            </g>
            <g id="${p}-cloud-2" opacity="0.8">
              <path d="M680 430 Q700 395 745 402 Q770 375 815 395 Q845 395 850 430 Z" fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
            </g>
            <!-- Distant Pastel Skyline -->
            <g opacity="0.6" stroke="#1F1D1A" stroke-width="5" stroke-linejoin="round">
              <rect x="40" y="1020" width="160" height="580" rx="10" fill="#D9E7EF" />
              <rect x="220" y="940" width="180" height="660" rx="10" fill="#EFE4D2" />
              <rect x="430" y="1060" width="170" height="540" rx="10" fill="#DDEBE2" />
              <rect x="640" y="910" width="190" height="690" rx="10" fill="#F2DFD8" />
              <rect x="860" y="1000" width="180" height="600" rx="10" fill="#D9E7EF" />
            </g>
            <!-- Foreground Cozy Buildings -->
            <g stroke="#1F1D1A" stroke-width="6" stroke-linejoin="round">
              <rect x="-20" y="1240" width="240" height="680" rx="14" fill="#F7D9C4" />
              <rect x="240" y="1310" width="220" height="610" rx="14" fill="#D6EAF2" />
              <rect x="590" y="1290" width="230" height="630" rx="14" fill="#FCE6B4" />
              <rect x="840" y="1210" width="260" height="710" rx="14" fill="#D7EFE3" />
            </g>
            <!-- Cute Lit Windows -->
            <g fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4">
              <rect x="36" y="1300" width="44" height="56" rx="8" />
              <rect x="112" y="1300" width="44" height="56" rx="8" />
              <rect x="36" y="1390" width="44" height="56" rx="8" />
              <rect x="112" y="1390" width="44" height="56" rx="8" />
              <rect x="290" y="1370" width="44" height="56" rx="8" />
              <rect x="364" y="1370" width="44" height="56" rx="8" />
              <rect x="640" y="1350" width="44" height="56" rx="8" />
              <rect x="716" y="1350" width="44" height="56" rx="8" />
              <rect x="896" y="1275" width="48" height="58" rx="8" />
              <rect x="976" y="1275" width="48" height="58" rx="8" />
            </g>
            <!-- Soft Paper Wash for High Text Contrast -->
            <rect width="1080" height="1920" fill="#FBF7EE" opacity="0.28" />
          </svg>`;

      case "mountain":
        return `
          <svg class="bg-svg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#CFEAF7" />
                <stop offset="55%" stop-color="#FBF7EE" />
                <stop offset="100%" stop-color="#E7F3E4" />
              </linearGradient>
            </defs>
            <rect width="1080" height="1920" fill="url(#${p}-sky)" />
            <circle cx="240" cy="260" r="84" fill="#FFD166" stroke="#1F1D1A" stroke-width="5" />
            <g id="${p}-cloud-1" opacity="0.9">
              <path d="M560 320 Q590 270 645 282 Q680 242 738 272 Q782 272 788 320 Z" fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
            </g>
            <g id="${p}-cloud-2" opacity="0.82">
              <path d="M120 470 Q145 432 192 440 Q218 412 264 434 Q295 434 300 470 Z" fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
            </g>
            <!-- Back Mountains -->
            <path d="M-60 1420 L260 920 L540 1240 L820 880 L1140 1380 L1140 1920 L-60 1920 Z" fill="#B8D8C8" stroke="#1F1D1A" stroke-width="6" stroke-linejoin="round" />
            <!-- Snow Caps -->
            <path d="M260 920 L195 1020 L242 1005 L268 1030 L320 995 Z" fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
            <path d="M820 880 L752 985 L802 970 L838 998 L890 960 Z" fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
            <!-- Rolling Front Hills -->
            <path d="M-40 1380 Q280 1220 560 1360 Q840 1480 1120 1320 L1120 1920 L-40 1920 Z" fill="#A8E6CF" stroke="#1F1D1A" stroke-width="6" />
            <path d="M-40 1560 Q360 1460 720 1560 Q940 1620 1120 1520 L1120 1920 L-40 1920 Z" fill="#D5F2DF" stroke="#1F1D1A" stroke-width="5.5" />
            <!-- Cozy Pine Trees -->
            <g fill="#73B796" stroke="#1F1D1A" stroke-width="5" stroke-linejoin="round">
              <polygon points="110,1410 70,1510 150,1510" />
              <polygon points="190,1430 158,1515 222,1515" />
              <polygon points="940,1370 895,1480 985,1480" />
              <polygon points="1010,1400 976,1485 1044,1485" />
            </g>
            <rect width="1080" height="1920" fill="#FBF7EE" opacity="0.24" />
          </svg>`;

      case "falls":
        return `
          <svg class="bg-svg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#D4F0F7" />
                <stop offset="50%" stop-color="#FBF7EE" />
                <stop offset="100%" stop-color="#D2EDF5" />
              </linearGradient>
            </defs>
            <rect width="1080" height="1920" fill="url(#${p}-sky)" />
            <g id="${p}-cloud-1" opacity="0.88">
              <path d="M140 310 Q170 265 222 276 Q256 240 310 268 Q348 268 354 310 Z" fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
            </g>
            <!-- Left & Right Cliffs -->
            <path d="M-40 940 L370 940 L410 1540 L-40 1540 Z" fill="#C9B9A6" stroke="#1F1D1A" stroke-width="6" stroke-linejoin="round" />
            <path d="M710 940 L1120 940 L1120 1540 L670 1540 Z" fill="#C9B9A6" stroke="#1F1D1A" stroke-width="6" stroke-linejoin="round" />
            <!-- Lush Moss Tops -->
            <path d="M-40 910 Q170 860 390 935 L370 980 L-40 980 Z" fill="#A8E6CF" stroke="#1F1D1A" stroke-width="6" stroke-linejoin="round" />
            <path d="M690 935 Q900 860 1120 910 L1120 980 L710 980 Z" fill="#A8E6CF" stroke="#1F1D1A" stroke-width="6" stroke-linejoin="round" />
            <!-- Waterfall Column -->
            <rect x="372" y="940" width="336" height="620" fill="#7EC8E3" stroke="#1F1D1A" stroke-width="6" />
            <!-- Animated Falling Water Streaks -->
            <g id="${p}-water-1" stroke="#FFFDF8" stroke-width="10" stroke-linecap="round" opacity="0.85">
              <line x1="435" y1="980" x2="435" y2="1120" />
              <line x1="515" y1="1060" x2="515" y2="1240" />
              <line x1="595" y1="990" x2="595" y2="1160" />
              <line x1="650" y1="1120" x2="650" y2="1290" />
              <line x1="465" y1="1260" x2="465" y2="1440" />
              <line x1="565" y1="1300" x2="565" y2="1480" />
            </g>
            <!-- Lagoon Pool & Splash Foam -->
            <rect x="-20" y="1520" width="1120" height="420" fill="#A4DDF0" stroke="#1F1D1A" stroke-width="6" />
            <g id="${p}-foam" fill="#FFFDF8" stroke="#1F1D1A" stroke-width="4.5">
              <ellipse cx="430" cy="1535" rx="68" ry="26" />
              <ellipse cx="540" cy="1540" rx="88" ry="30" />
              <ellipse cx="655" cy="1535" rx="66" ry="24" />
            </g>
            <rect width="1080" height="1920" fill="#FBF7EE" opacity="0.26" />
          </svg>`;

      case "cafe":
        return `
          <svg class="bg-svg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
            <!-- Warm Cream Cafe Wall -->
            <rect width="1080" height="1920" fill="#F7ECD8" />
            <!-- Wainscoting -->
            <rect x="0" y="1320" width="1080" height="600" fill="#E6CFB2" stroke="#1F1D1A" stroke-width="6" />
            <!-- Arched Window -->
            <path d="M160 1240 L160 560 A380 340 0 0 1 920 560 L920 1240 Z" fill="#DDF0F8" stroke="#1F1D1A" stroke-width="8" />
            <line x1="540" y1="220" x2="540" y2="1240" stroke="#1F1D1A" stroke-width="7" />
            <line x1="160" y1="740" x2="920" y2="740" stroke="#1F1D1A" stroke-width="7" />
            <!-- Hanging Pendant Lamps -->
            <g id="${p}-lamp-1" stroke="#1F1D1A" stroke-width="5">
              <line x1="250" y1="0" x2="250" y2="210" />
              <path d="M190 270 Q250 185 310 270 Z" fill="#FF8A65" stroke-linejoin="round" />
              <circle cx="250" cy="276" r="18" fill="#FFD166" />
            </g>
            <g id="${p}-lamp-2" stroke="#1F1D1A" stroke-width="5">
              <line x1="830" y1="0" x2="830" y2="210" />
              <path d="M770 270 Q830 185 890 270 Z" fill="#FFD166" stroke-linejoin="round" />
              <circle cx="830" cy="276" r="18" fill="#FFFDF8" />
            </g>
            <!-- Cozy Table Edge -->
            <rect x="-20" y="1460" width="1120" height="480" fill="#D7B894" stroke="#1F1D1A" stroke-width="6" />
            <rect width="1080" height="1920" fill="#FBF7EE" opacity="0.24" />
          </svg>`;

      case "night":
        return `
          <svg class="bg-svg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2B2E4A" />
                <stop offset="65%" stop-color="#3E446B" />
                <stop offset="100%" stop-color="#535A84" />
              </linearGradient>
            </defs>
            <rect width="1080" height="1920" fill="url(#${p}-sky)" />
            <!-- Glowing Crescent Moon -->
            <circle cx="840" cy="250" r="78" fill="#FFD166" stroke="#1F1D1A" stroke-width="5" />
            <circle cx="872" cy="230" r="66" fill="#2E3250" />
            <!-- Twinkling Stars -->
            <g id="${p}-stars-1" fill="#FFD166">
              <circle cx="160" cy="220" r="7" />
              <circle cx="340" cy="180" r="5" />
              <circle cx="540" cy="240" r="8" />
              <circle cx="710" cy="340" r="6" />
              <circle cx="230" cy="420" r="6" />
              <circle cx="920" cy="460" r="7" />
            </g>
            <g id="${p}-stars-2" fill="#FFFDF8" opacity="0.85">
              <circle cx="120" cy="360" r="5" />
              <circle cx="430" cy="310" r="6" />
              <circle cx="640" cy="190" r="5" />
              <circle cx="860" cy="390" r="5" />
              <circle cx="190" cy="560" r="6" />
              <circle cx="940" cy="620" r="5" />
            </g>
            <!-- Night Silhouette Hills -->
            <path d="M-40 1440 Q280 1290 580 1420 Q840 1520 1120 1380 L1120 1920 L-40 1920 Z" fill="#262942" stroke="#1F1D1A" stroke-width="6" />
            <path d="M-40 1600 Q380 1500 740 1610 Q940 1660 1120 1560 L1120 1920 L-40 1920 Z" fill="#1F2136" stroke="#1F1D1A" stroke-width="6" />
          </svg>`;

      case "paper":
      default:
        return `
          <div style="position:absolute;inset:0;background-color:#FBF7EE;background-image:radial-gradient(rgba(31,29,26,0.14) 2.2px, transparent 2.2px);background-size:38px 38px;"></div>`;
    }
  }

  function mount(container, spec, idPrefix) {
    const el = typeof container === "string" ? document.querySelector(container) : container;
    if (!el) throw new Error("Background container not found: " + container);
    const p = idPrefix || "bg";
    const bgSpec = spec || "paper";

    if (isImageSpec(bgSpec)) {
      el.innerHTML = `
        <img src="${bgSpec}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;" />
        <div style="position:absolute;inset:0;background:rgba(251,247,238,0.28);"></div>
      `;
    } else {
      const preset = PRESETS.includes(bgSpec) ? bgSpec : "paper";
      el.innerHTML = renderSVG(preset, p);
      const svg = el.querySelector(".bg-svg");
      if (svg) {
        svg.style.position = "absolute";
        svg.style.inset = "0";
        svg.style.width = "100%";
        svg.style.height = "100%";
      }
    }

    function animate(tl, start, duration) {
      const s = start || 0;
      const d = duration || 15;
      const c1 = el.querySelector("#" + p + "-cloud-1");
      const c2 = el.querySelector("#" + p + "-cloud-2");
      const w1 = el.querySelector("#" + p + "-water-1");
      const foam = el.querySelector("#" + p + "-foam");
      const st1 = el.querySelector("#" + p + "-stars-1");
      const st2 = el.querySelector("#" + p + "-stars-2");

      if (c1) tl.fromTo(c1, { x: -30 }, { x: 75, duration: d, ease: "none" }, s);
      if (c2) tl.fromTo(c2, { x: 30 }, { x: -65, duration: d, ease: "none" }, s);
      if (w1) {
        const cycles = Math.max(2, Math.floor(d / 0.9));
        for (let i = 0; i < cycles; i++) {
          tl.fromTo(w1, { y: -30, opacity: 0.65 }, { y: 45, opacity: 0.95, duration: 0.9, ease: "none" }, s + i * 0.9);
        }
      }
      if (foam) {
        const cycles = Math.max(2, Math.floor(d / 1.2));
        for (let i = 0; i < cycles; i++) {
          tl.to(foam, { scaleY: 1.08, duration: 0.6, ease: "sine.inOut", svgOrigin: "540 1535" }, s + i * 1.2);
          tl.to(foam, { scaleY: 0.96, duration: 0.6, ease: "sine.inOut", svgOrigin: "540 1535" }, s + i * 1.2 + 0.6);
        }
      }
      if (st1 && st2) {
        const cycles = Math.max(2, Math.floor(d / 1.6));
        for (let i = 0; i < cycles; i++) {
          tl.to(st1, { opacity: 0.4, duration: 0.8, ease: "sine.inOut" }, s + i * 1.6);
          tl.to(st1, { opacity: 1, duration: 0.8, ease: "sine.inOut" }, s + i * 1.6 + 0.8);
          tl.to(st2, { opacity: 1, duration: 0.8, ease: "sine.inOut" }, s + i * 1.6);
          tl.to(st2, { opacity: 0.35, duration: 0.8, ease: "sine.inOut" }, s + i * 1.6 + 0.8);
        }
      }
    }

    return { animate };
  }

  global.MochiBG = { mount, PRESETS, isImageSpec };
})(window);
