/**
 * Mochi Squishy Blob SVG Rig for HyperFrames (Deterministic / GSAP Timeline Driven)
 * Theme: Cozy Paper / Warm Cream (#FBF7EE) with bold ink outlines (#1F1D1A)
 *
 * Options:
 *   MochiRig.mount(container, idPrefix, { skin: "classic", accessory: "none" })
 *   Skins:       classic | matcha | strawberry | taro | mango | espresso
 *   Accessories: none | glasses | headphones | cap | crown | bowtie
 */
(function (global) {
  const SKINS = {
    classic:    { body: "#FFFDF8", shade: "#EFE7D6", blush: "#FF9E80", angry: "#FFF3EE", sad: "#F5F1E8" },
    matcha:     { body: "#E3F4D7", shade: "#C4E3B0", blush: "#FF9E80", angry: "#F2E2CF", sad: "#D6E5CC" },
    strawberry: { body: "#FFE4EC", shade: "#F7C2D3", blush: "#FF6B9A", angry: "#FFD6D6", sad: "#F2D7DF" },
    taro:       { body: "#EFE5FA", shade: "#D7C2F0", blush: "#FF9BB8", angry: "#F5D9E8", sad: "#E2D9ED" },
    mango:      { body: "#FFF1C1", shade: "#F5D680", blush: "#FF8A65", angry: "#FFE1B5", sad: "#EFE2B8" },
    espresso:   { body: "#DEC6AE", shade: "#C2A184", blush: "#E8866B", angry: "#E3B8A6", sad: "#CFC0B0" },
  };

  const ACCESSORIES = ["none", "glasses", "headphones", "cap", "crown", "bowtie"];

  const MOODS = {
    happy:    { eyes: "normal",    mouth: "smile",      blush: 0.75, brows: "none",  armL: -18, armR: 18 },
    excited:  { eyes: "happy_arc", mouth: "open_smile", blush: 0.95, brows: "up",    armL: -62, armR: 62 },
    thinking: { eyes: "look_up",   mouth: "hmm",        blush: 0.35, brows: "think", armL: -10, armR: -48 },
    shocked:  { eyes: "wide",      mouth: "o_mouth",    blush: 0.2,  brows: "high",  armL: -75, armR: 75 },
    sad:      { eyes: "droopy",    mouth: "frown",      blush: 0.25, brows: "sad",   armL: 16,  armR: -16 },
    smug:     { eyes: "half",      mouth: "smirk",      blush: 0.55, brows: "smug",  armL: -25, armR: 30 },
    angry:    { eyes: "sharp",     mouth: "grit",       blush: 0.85, brows: "angry", armL: -45, armR: 45 },
    proud:    { eyes: "happy_arc", mouth: "cat_smile",  blush: 0.85, brows: "up",    armL: -38, armR: 38 },
  };

  function createMochiSVG(idPrefix, skinCfg) {
    const p = idPrefix || "mochi";
    const s = skinCfg || SKINS.classic;
    return `
      <svg class="mochi-svg" viewBox="0 0 360 360" width="360" height="360" fill="none" xmlns="http://www.w3.org/2000/svg" overflow="visible">
        <!-- Ground Shadow -->
        <ellipse id="${p}-shadow" cx="180" cy="316" rx="92" ry="18" fill="#1F1D1A" opacity="0.14" />

        <!-- Floating Emote / Prop Anchor -->
        <g id="${p}-emote" opacity="0">
          <!-- Idea Lightbulb -->
          <g id="${p}-emote-idea" opacity="0" transform="translate(274, 52)">
            <circle cx="0" cy="0" r="30" fill="#FFD166" stroke="#1F1D1A" stroke-width="5" />
            <path d="M-11 26 L11 26 L8 38 L-8 38 Z" fill="#E5E0D5" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
            <line x1="0" y1="-44" x2="0" y2="-36" stroke="#1F1D1A" stroke-width="5" stroke-linecap="round" />
            <line x1="34" y1="-26" x2="42" y2="-32" stroke="#1F1D1A" stroke-width="5" stroke-linecap="round" />
            <line x1="-34" y1="-26" x2="-42" y2="-32" stroke="#1F1D1A" stroke-width="5" stroke-linecap="round" />
          </g>
          <!-- Sparkles -->
          <g id="${p}-emote-sparkle" opacity="0">
            <path d="M296 60 L302 76 L318 82 L302 88 L296 104 L290 88 L274 82 L290 76 Z" fill="#FFD166" stroke="#1F1D1A" stroke-width="4" stroke-linejoin="round" />
            <path d="M64 84 L68 94 L78 98 L68 102 L64 112 L60 102 L50 98 L60 94 Z" fill="#FF8A65" stroke="#1F1D1A" stroke-width="3.5" stroke-linejoin="round" />
          </g>
          <!-- Exclamation -->
          <g id="${p}-emote-exclaim" opacity="0" transform="translate(288, 70)">
            <rect x="-8" y="-34" width="16" height="44" rx="8" fill="#FF8A65" stroke="#1F1D1A" stroke-width="5" />
            <circle cx="0" cy="24" r="9" fill="#FF8A65" stroke="#1F1D1A" stroke-width="5" />
          </g>
          <!-- Question -->
          <g id="${p}-emote-question" opacity="0" transform="translate(286, 72)">
            <text x="0" y="16" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="64" fill="#7EC8E3" stroke="#1F1D1A" stroke-width="4">?</text>
          </g>
          <!-- Sweat Drop -->
          <g id="${p}-emote-sweat" opacity="0" transform="translate(278, 118)">
            <path d="M0 -22 C14 -2 18 14 0 22 C-18 14 -14 -2 0 -22 Z" fill="#7EC8E3" stroke="#1F1D1A" stroke-width="4.5" stroke-linejoin="round" />
          </g>
        </g>

        <!-- Main Character Body Group (Pivot at bottom center for squash & stretch) -->
        <g id="${p}-body-wrap">
          <!-- Headphones Back Band -->
          <g id="${p}-acc-headphones-back" opacity="0">
            <path d="M74 196 C74 88 286 88 286 196" stroke="#1F1D1A" stroke-width="18" stroke-linecap="round" fill="none" />
            <path d="M74 196 C74 88 286 88 286 196" stroke="#7EC8E3" stroke-width="9" stroke-linecap="round" fill="none" />
          </g>

          <!-- Left Arm -->
          <g id="${p}-arm-l">
            <path id="${p}-arm-l-path" d="M84 212 C52 216 42 238 56 250 C68 260 90 246 98 232" fill="${s.body}" stroke="#1F1D1A" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <!-- Right Arm -->
          <g id="${p}-arm-r">
            <path id="${p}-arm-r-path" d="M276 212 C308 216 318 238 304 250 C292 260 270 246 262 232" fill="${s.body}" stroke="#1F1D1A" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
          </g>

          <!-- Mochi Blob Body -->
          <path id="${p}-blob"
            d="M180 86
               C248 86 286 146 286 226
               C286 284 252 308 180 308
               C108 308 74 284 74 226
               C74 146 112 86 180 86 Z"
            fill="${s.body}"
            stroke="#1F1D1A"
            stroke-width="9"
            stroke-linejoin="round"
          />

          <!-- Soft Bottom Shading -->
          <path id="${p}-shade"
            d="M90 256 C112 292 248 292 270 256 C262 292 228 302 180 302 C132 302 98 292 90 256 Z"
            fill="${s.shade}"
            opacity="0.72"
          />

          <!-- Soft Top Highlight -->
          <ellipse cx="144" cy="122" rx="22" ry="10" transform="rotate(-24 144 122)" fill="#FFFFFF" opacity="0.85" />

          <!-- Headphones Ear Cups -->
          <g id="${p}-acc-headphones" opacity="0">
            <rect x="52" y="168" width="32" height="58" rx="16" fill="#FF8A65" stroke="#1F1D1A" stroke-width="6.5" />
            <rect x="276" y="168" width="32" height="58" rx="16" fill="#FF8A65" stroke="#1F1D1A" stroke-width="6.5" />
          </g>

          <!-- Cap Accessory -->
          <g id="${p}-acc-cap" opacity="0">
            <path d="M108 112 C116 64 244 64 252 112 Z" fill="#7EC8E3" stroke="#1F1D1A" stroke-width="7" stroke-linejoin="round" />
            <path d="M104 112 C150 98 228 98 282 116 C286 124 274 130 248 124 C205 114 148 114 104 118 Z" fill="#FF8A65" stroke="#1F1D1A" stroke-width="6.5" stroke-linejoin="round" />
            <circle cx="180" cy="68" r="8" fill="#FFD166" stroke="#1F1D1A" stroke-width="5" />
          </g>

          <!-- Crown Accessory -->
          <g id="${p}-acc-crown" opacity="0">
            <path d="M132 96 L124 48 L156 72 L180 40 L204 72 L236 48 L228 96 Z" fill="#FFD166" stroke="#1F1D1A" stroke-width="6.5" stroke-linejoin="round" />
            <circle cx="180" cy="76" r="6" fill="#FF8A65" stroke="#1F1D1A" stroke-width="3.5" />
          </g>

          <!-- Face Group (moves slightly independently for parallax / follow-through) -->
          <g id="${p}-face">
            <!-- Rosy Cheeks -->
            <g id="${p}-blush" opacity="0.75">
              <ellipse id="${p}-blush-l" cx="122" cy="214" rx="18" ry="10" fill="${s.blush}" opacity="0.65" />
              <ellipse id="${p}-blush-r" cx="238" cy="214" rx="18" ry="10" fill="${s.blush}" opacity="0.65" />
            </g>

            <!-- Eyes Container -->
            <g id="${p}-eyes">
              <g id="${p}-eyes-normal" opacity="1">
                <circle cx="142" cy="190" r="11" fill="#1F1D1A" />
                <circle cx="146" cy="186" r="3.5" fill="#FFFFFF" />
                <circle cx="218" cy="190" r="11" fill="#1F1D1A" />
                <circle cx="222" cy="186" r="3.5" fill="#FFFFFF" />
              </g>
              <g id="${p}-eyes-blink" opacity="0">
                <path d="M130 192 Q142 200 154 192" stroke="#1F1D1A" stroke-width="6.5" stroke-linecap="round" fill="none" />
                <path d="M206 192 Q218 200 230 192" stroke="#1F1D1A" stroke-width="6.5" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-eyes-happy_arc" opacity="0">
                <path d="M128 194 Q142 176 156 194" stroke="#1F1D1A" stroke-width="7" stroke-linecap="round" fill="none" />
                <path d="M204 194 Q218 176 232 194" stroke="#1F1D1A" stroke-width="7" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-eyes-wide" opacity="0">
                <circle cx="142" cy="188" r="16" fill="#FFFFFF" stroke="#1F1D1A" stroke-width="6" />
                <circle cx="142" cy="188" r="6" fill="#1F1D1A" />
                <circle cx="218" cy="188" r="16" fill="#FFFFFF" stroke="#1F1D1A" stroke-width="6" />
                <circle cx="218" cy="188" r="6" fill="#1F1D1A" />
              </g>
              <g id="${p}-eyes-look_up" opacity="0">
                <circle cx="146" cy="182" r="10.5" fill="#1F1D1A" />
                <circle cx="150" cy="178" r="3" fill="#FFFFFF" />
                <circle cx="222" cy="182" r="10.5" fill="#1F1D1A" />
                <circle cx="226" cy="178" r="3" fill="#FFFFFF" />
              </g>
              <g id="${p}-eyes-droopy" opacity="0">
                <ellipse cx="142" cy="195" rx="10" ry="12" fill="#1F1D1A" />
                <circle cx="139" cy="191" r="3.5" fill="#FFFFFF" />
                <ellipse cx="218" cy="195" rx="10" ry="12" fill="#1F1D1A" />
                <circle cx="215" cy="191" r="3.5" fill="#FFFFFF" />
              </g>
              <g id="${p}-eyes-half" opacity="0">
                <path d="M129 186 L155 186" stroke="#1F1D1A" stroke-width="6" stroke-linecap="round" />
                <path d="M133 188 A9 9 0 0 0 151 188 Z" fill="#1F1D1A" />
                <path d="M205 186 L231 186" stroke="#1F1D1A" stroke-width="6" stroke-linecap="round" />
                <path d="M209 188 A9 9 0 0 0 227 188 Z" fill="#1F1D1A" />
              </g>
              <g id="${p}-eyes-sharp" opacity="0">
                <circle cx="142" cy="192" r="10" fill="#1F1D1A" />
                <circle cx="218" cy="192" r="10" fill="#1F1D1A" />
              </g>
            </g>

            <!-- Glasses Accessory (over eyes) -->
            <g id="${p}-acc-glasses" opacity="0">
              <circle cx="142" cy="190" r="24" fill="#FFFFFF" fill-opacity="0.28" stroke="#1F1D1A" stroke-width="6" />
              <circle cx="218" cy="190" r="24" fill="#FFFFFF" fill-opacity="0.28" stroke="#1F1D1A" stroke-width="6" />
              <path d="M166 188 Q180 182 194 188" stroke="#1F1D1A" stroke-width="6" fill="none" />
              <line x1="106" y1="184" x2="118" y2="188" stroke="#1F1D1A" stroke-width="6" stroke-linecap="round" />
              <line x1="242" y1="188" x2="254" y2="184" stroke="#1F1D1A" stroke-width="6" stroke-linecap="round" />
            </g>

            <!-- Brows -->
            <g id="${p}-brows">
              <g id="${p}-brows-none" opacity="1"></g>
              <g id="${p}-brows-up" opacity="0">
                <path d="M130 164 Q142 156 154 164" stroke="#1F1D1A" stroke-width="5.5" stroke-linecap="round" fill="none" />
                <path d="M206 164 Q218 156 230 164" stroke="#1F1D1A" stroke-width="5.5" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-brows-high" opacity="0">
                <path d="M128 154 Q142 144 156 154" stroke="#1F1D1A" stroke-width="6" stroke-linecap="round" fill="none" />
                <path d="M204 154 Q218 144 232 154" stroke="#1F1D1A" stroke-width="6" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-brows-think" opacity="0">
                <path d="M130 162 Q142 154 154 162" stroke="#1F1D1A" stroke-width="5.5" stroke-linecap="round" fill="none" />
                <path d="M206 166 L230 162" stroke="#1F1D1A" stroke-width="5.5" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-brows-sad" opacity="0">
                <path d="M128 170 L154 162" stroke="#1F1D1A" stroke-width="5.5" stroke-linecap="round" fill="none" />
                <path d="M232 170 L206 162" stroke="#1F1D1A" stroke-width="5.5" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-brows-smug" opacity="0">
                <path d="M128 170 L154 166" stroke="#1F1D1A" stroke-width="5.5" stroke-linecap="round" fill="none" />
                <path d="M206 160 Q218 152 232 160" stroke="#1F1D1A" stroke-width="5.5" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-brows-angry" opacity="0">
                <path d="M128 164 L156 176" stroke="#1F1D1A" stroke-width="6.5" stroke-linecap="round" fill="none" />
                <path d="M232 164 L204 176" stroke="#1F1D1A" stroke-width="6.5" stroke-linecap="round" fill="none" />
              </g>
            </g>

            <!-- Mouths -->
            <g id="${p}-mouth">
              <g id="${p}-mouth-smile" opacity="1">
                <path d="M164 212 Q180 226 196 212" stroke="#1F1D1A" stroke-width="6.5" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-mouth-open_smile" opacity="0">
                <path d="M160 210 Q180 242 200 210 Z" fill="#FF8A65" stroke="#1F1D1A" stroke-width="6" stroke-linejoin="round" />
              </g>
              <g id="${p}-mouth-hmm" opacity="0">
                <path d="M168 218 Q180 214 192 218" stroke="#1F1D1A" stroke-width="6" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-mouth-o_mouth" opacity="0">
                <ellipse cx="180" cy="222" rx="11" ry="14" fill="#FF8A65" stroke="#1F1D1A" stroke-width="6" />
              </g>
              <g id="${p}-mouth-frown" opacity="0">
                <path d="M164 224 Q180 212 196 224" stroke="#1F1D1A" stroke-width="6.5" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-mouth-smirk" opacity="0">
                <path d="M166 216 Q184 224 198 208" stroke="#1F1D1A" stroke-width="6.5" stroke-linecap="round" fill="none" />
              </g>
              <g id="${p}-mouth-grit" opacity="0">
                <rect x="162" y="212" width="36" height="14" rx="5" fill="#FFFFFF" stroke="#1F1D1A" stroke-width="5.5" />
              </g>
              <g id="${p}-mouth-cat_smile" opacity="0">
                <path d="M160 212 Q170 224 180 214 Q190 224 200 212" stroke="#1F1D1A" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
              </g>
            </g>

            <!-- Bowtie Accessory -->
            <g id="${p}-acc-bowtie" opacity="0" transform="translate(180, 260)">
              <path d="M0 0 L-28 -14 L-28 14 Z" fill="#FF8A65" stroke="#1F1D1A" stroke-width="5.5" stroke-linejoin="round" />
              <path d="M0 0 L28 -14 L28 14 Z" fill="#FF8A65" stroke="#1F1D1A" stroke-width="5.5" stroke-linejoin="round" />
              <circle cx="0" cy="0" r="9" fill="#FFD166" stroke="#1F1D1A" stroke-width="5" />
            </g>
          </g>
        </g>
      </svg>
    `;
  }

  function mountMochi(container, idPrefix, options) {
    const p = idPrefix || "mochi";
    const opts = options || {};
    let activeSkin = SKINS[opts.skin] || SKINS.classic;
    const el = typeof container === "string" ? document.querySelector(container) : container;
    if (!el) throw new Error("Mochi container not found: " + container);
    el.innerHTML = createMochiSVG(p, activeSkin);

    const q = (s) => el.querySelector("#" + p + "-" + s);
    const bodyWrap = q("body-wrap");
    const face = q("face");
    const armL = q("arm-l");
    const armR = q("arm-r");
    const armLPath = q("arm-l-path");
    const armRPath = q("arm-r-path");
    const shadow = q("shadow");
    const blob = q("blob");
    const shade = q("shade");
    const blush = q("blush");
    const blushL = q("blush-l");
    const blushR = q("blush-r");
    const emoteWrap = q("emote");

    const eyeIds = ["normal", "blink", "happy_arc", "wide", "look_up", "droopy", "half", "sharp"];
    const browIds = ["none", "up", "high", "think", "sad", "smug", "angry"];
    const mouthIds = ["smile", "open_smile", "hmm", "o_mouth", "frown", "smirk", "grit", "cat_smile"];
    const emoteIds = ["idea", "sparkle", "exclaim", "question", "sweat"];
    const accIds = ["glasses", "headphones", "cap", "crown", "bowtie"];

    gsap.set(bodyWrap, { svgOrigin: "180 308" });
    gsap.set(armL, { svgOrigin: "92 224" });
    gsap.set(armR, { svgOrigin: "268 224" });
    gsap.set(shadow, { svgOrigin: "180 316" });
    gsap.set(emoteWrap, { svgOrigin: "270 80" });

    function setSkin(skinName) {
      activeSkin = SKINS[skinName] || SKINS.classic;
      gsap.set([blob, armLPath, armRPath], { attr: { fill: activeSkin.body } });
      gsap.set(shade, { attr: { fill: activeSkin.shade } });
      gsap.set([blushL, blushR], { attr: { fill: activeSkin.blush } });
    }

    function setAccessory(accName) {
      const target = accName || "none";
      accIds.forEach((id) => {
        const node = q("acc-" + id);
        if (node) gsap.set(node, { opacity: id === target ? 1 : 0 });
      });
      const hpBack = q("acc-headphones-back");
      if (hpBack) gsap.set(hpBack, { opacity: target === "headphones" ? 1 : 0 });
    }

    if (opts.accessory) setAccessory(opts.accessory);

    function moodColor(moodName) {
      if (moodName === "angry") return activeSkin.angry;
      if (moodName === "sad") return activeSkin.sad;
      return activeSkin.body;
    }

    function setMoodInstant(tl, moodName, at) {
      const m = MOODS[moodName] || MOODS.happy;
      const col = moodColor(moodName);
      eyeIds.forEach((id) => tl.set(q("eyes-" + id), { opacity: id === m.eyes ? 1 : 0 }, at));
      browIds.forEach((id) => tl.set(q("brows-" + id), { opacity: id === m.brows ? 1 : 0 }, at));
      mouthIds.forEach((id) => tl.set(q("mouth-" + id), { opacity: id === m.mouth ? 1 : 0 }, at));
      tl.set(blush, { opacity: m.blush }, at);
      tl.set([blob, armLPath, armRPath], { attr: { fill: col } }, at);
      tl.set(armL, { rotation: m.armL }, at);
      tl.set(armR, { rotation: m.armR }, at);
    }

    function setMood(tl, moodName, at) {
      const m = MOODS[moodName] || MOODS.happy;
      const col = moodColor(moodName);
      tl.to(bodyWrap, { scaleX: 1.12, scaleY: 0.88, duration: 0.1, ease: "power2.in" }, at);
      tl.to(face, { y: 8, duration: 0.1, ease: "power2.in" }, at);

      const swapAt = at + 0.1;
      eyeIds.forEach((id) => tl.set(q("eyes-" + id), { opacity: id === m.eyes ? 1 : 0 }, swapAt));
      browIds.forEach((id) => tl.set(q("brows-" + id), { opacity: id === m.brows ? 1 : 0 }, swapAt));
      mouthIds.forEach((id) => tl.set(q("mouth-" + id), { opacity: id === m.mouth ? 1 : 0 }, swapAt));
      tl.to(blush, { opacity: m.blush, duration: 0.15 }, swapAt);
      tl.to([blob, armLPath, armRPath], { attr: { fill: col }, duration: 0.15 }, swapAt);

      tl.to(bodyWrap, { scaleX: 0.93, scaleY: 1.09, y: -14, duration: 0.14, ease: "power2.out" }, swapAt);
      tl.to(face, { y: -6, duration: 0.14, ease: "power2.out" }, swapAt + 0.02);
      tl.to(shadow, { scaleX: 0.88, opacity: 0.1, duration: 0.14 }, swapAt);
      tl.to(armL, { rotation: m.armL, duration: 0.22, ease: "back.out(2)" }, swapAt + 0.03);
      tl.to(armR, { rotation: m.armR, duration: 0.22, ease: "back.out(2)" }, swapAt + 0.06);

      tl.to(bodyWrap, { scaleX: 1, scaleY: 1, y: 0, duration: 0.22, ease: "elastic.out(1, 0.55)" }, swapAt + 0.14);
      tl.to(face, { y: 0, duration: 0.2, ease: "power2.out" }, swapAt + 0.16);
      tl.to(shadow, { scaleX: 1, opacity: 0.14, duration: 0.2 }, swapAt + 0.14);
    }

    function enter(tl, at, moodName) {
      setMoodInstant(tl, moodName || "happy", 0);
      tl.fromTo(
        bodyWrap,
        { y: 120, scaleX: 0.78, scaleY: 1.24, opacity: 0 },
        { y: -22, scaleX: 0.94, scaleY: 1.08, opacity: 1, duration: 0.26, ease: "power3.out" },
        at
      );
      tl.fromTo(shadow, { scaleX: 0.4, opacity: 0 }, { scaleX: 0.85, opacity: 0.11, duration: 0.26 }, at);
      tl.to(bodyWrap, { y: 0, scaleX: 1.1, scaleY: 0.9, duration: 0.14, ease: "power2.in" }, at + 0.26);
      tl.to(shadow, { scaleX: 1.08, opacity: 0.16, duration: 0.14 }, at + 0.26);
      tl.to(bodyWrap, { scaleX: 1, scaleY: 1, duration: 0.28, ease: "elastic.out(1, 0.5)" }, at + 0.4);
      tl.to(shadow, { scaleX: 1, opacity: 0.14, duration: 0.25 }, at + 0.4);
    }

    function talkBounce(tl, start, end, interval) {
      const step = interval || 0.48;
      for (let t = start; t + step <= end; t += step) {
        tl.to(bodyWrap, { scaleX: 1.045, scaleY: 0.955, y: 2, duration: step * 0.45, ease: "sine.inOut" }, t);
        tl.to(bodyWrap, { scaleX: 0.98, scaleY: 1.03, y: -4, duration: step * 0.55, ease: "sine.inOut" }, t + step * 0.45);
      }
      tl.to(bodyWrap, { scaleX: 1, scaleY: 1, y: 0, duration: 0.15 }, end);
    }

    function jump(tl, at) {
      tl.to(bodyWrap, { scaleX: 1.14, scaleY: 0.84, y: 4, duration: 0.12, ease: "power2.in" }, at);
      tl.to(bodyWrap, { scaleX: 0.9, scaleY: 1.14, y: -54, duration: 0.22, ease: "power2.out" }, at + 0.12);
      tl.to(shadow, { scaleX: 0.65, opacity: 0.08, duration: 0.22 }, at + 0.12);
      tl.to(bodyWrap, { scaleX: 1.12, scaleY: 0.88, y: 0, duration: 0.18, ease: "power2.in" }, at + 0.34);
      tl.to(shadow, { scaleX: 1.1, opacity: 0.16, duration: 0.18 }, at + 0.34);
      tl.to(bodyWrap, { scaleX: 1, scaleY: 1, duration: 0.28, ease: "elastic.out(1, 0.5)" }, at + 0.52);
      tl.to(shadow, { scaleX: 1, opacity: 0.14, duration: 0.24 }, at + 0.52);
    }

    function showEmote(tl, name, at, duration) {
      const dur = duration || 1.6;
      emoteIds.forEach((id) => tl.set(q("emote-" + id), { opacity: id === name ? 1 : 0 }, at));
      tl.fromTo(
        emoteWrap,
        { opacity: 0, scale: 0.3, y: 20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.26, ease: "back.out(2.2)" },
        at
      );
      tl.to(emoteWrap, { y: -8, duration: dur * 0.45, ease: "sine.inOut" }, at + 0.26);
      tl.to(emoteWrap, { opacity: 0, scale: 0.6, y: -18, duration: 0.2, ease: "power2.in" }, at + dur - 0.2);
    }

    return { setSkin, setAccessory, setMoodInstant, setMood, enter, talkBounce, jump, showEmote };
  }

  global.MochiRig = { mount: mountMochi, MOODS, SKINS, ACCESSORIES };
})(window);
