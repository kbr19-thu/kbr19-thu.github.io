(() => {
  "use strict";

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Number the built-in Hugo Blox sections alongside the custom blocks. */
  function setupUnifiedSectionHeaders() {
    const sectionMeta = {
      news: { code: "02", label: "UPDATES" },
      featured: { code: "03", label: "PUBLICATIONS", subtitle: "Selected peer-reviewed research and technical contributions." },
      talks: { code: "04", label: "TALKS & POSTERS", subtitle: "Invited presentations and conference posters." },
      projects: { code: "05", label: "PROJECTS", subtitle: "Selected systems, simulation platforms, and engineering prototypes." },
      honors: { code: "06", label: "DISTINCTIONS", subtitle: "Academic scholarships, competition awards, and university honors." },
      service: { code: "07", label: "ACADEMIC SERVICE", subtitle: "Teaching assistantships, student leadership, and community service." },
      contact: { code: "09", label: "CONTACT", subtitle: "Get in touch for research collaboration, venture inquiries, or academic exchange." },
    };

    Object.entries(sectionMeta).forEach(([id, meta]) => {
      const section = document.getElementById(id);
      if (!section) return;
      const heading = section.querySelector(".section-heading");
      if (!heading || heading.querySelector(".tech-section-code")) return;

      const badge = document.createElement("div");
      badge.className = "tech-section-code";
      badge.innerHTML = `<b>${meta.code}</b> / <span data-scramble>${meta.label}</span>`;
      heading.insertBefore(badge, heading.firstChild);

      if (meta.subtitle && !heading.querySelector("p")) {
        const sub = document.createElement("p");
        sub.textContent = meta.subtitle;
        heading.appendChild(sub);
      }
    });
  }

  function setupDetails() {
    document.querySelectorAll('.tech-footer-main nav a, .home-section a.btn[target="_blank"]').forEach(link => {
      const icon = document.createElement("i");
      icon.className = "tech-shuttle";
      icon.setAttribute("aria-hidden", "true");
      link.appendChild(icon);
    });

    // The original text keeps its exact width and accessible name throughout.
    const glyphs = "01+-/[]{}*#";
    document.querySelectorAll("[data-scramble]").forEach(label => {
      const text = label.textContent;
      const target = label.closest("button, a, .tech-section-code") || label;
      target.addEventListener("pointerenter", event => {
        if (motion.matches || event.pointerType !== "mouse" || label.firstElementChild) return;
        const overlay = document.createElement("span");
        overlay.setAttribute("aria-hidden", "true");
        overlay.style.color = getComputedStyle(label).color;
        label.appendChild(overlay);
        label.classList.add("is-scrambling");
        let step = 0;
        function scramble() {
          if (step >= 9) {
            overlay.remove();
            label.classList.remove("is-scrambling");
            return;
          }
          const count = Math.floor(text.length * step / 9);
          overlay.textContent = text.slice(0, count) + text.slice(count).replace(/\S/g,
            () => glyphs[Math.floor(Math.random() * glyphs.length)]);
          step++;
          setTimeout(scramble, 28);
        }
        scramble();
      });
    });
  }

  function setupReveal() {
    if (motion.matches || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (motion.matches) return;
        target.animate([
          { opacity: 0, transform: "translateY(20px)", filter: "blur(8px)" },
          { opacity: 1, transform: "translateY(0)", filter: "blur(0)" },
        ], {
          duration: 820,
          delay: Number(target.dataset.revealDelay || 0),
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "backwards",
        });
      });
    });
    document.querySelectorAll(
      "[data-reveal], .home-section .section-heading, .home-section .card, #featured .view-card, " +
      ".home-section .media.stream-item, #projects .view-showcase, #service h3"
    ).forEach(item => observer.observe(item));
  }

  /* Pointer tilt and lighting */
  function setupTilt() {
    if (motion.matches || !window.matchMedia("(pointer:fine)").matches) return;
    const cards = document.querySelectorAll("[data-tilt], .home-section .card, #featured .view-card, .home-section .media.stream-item, .bk-tech #projects .view-showcase");

    cards.forEach((card) => {
      const isPortrait = card.classList.contains("tech-portrait-shell");
      const maxAngle = isPortrait ? 2.4 : 1.6;
      let targetRx = 0;
      let targetRy = 0;
      let currentRx = 0;
      let currentRy = 0;
      let rafId = 0;

      const update = () => {
        currentRx += (targetRx - currentRx) * 0.14;
        currentRy += (targetRy - currentRy) * 0.14;
        card.style.setProperty("--rx", `${currentRx.toFixed(3)}deg`);
        card.style.setProperty("--ry", `${currentRy.toFixed(3)}deg`);
        if (Math.abs(targetRx - currentRx) > 0.01 || Math.abs(targetRy - currentRy) > 0.01) {
          rafId = requestAnimationFrame(update);
        } else {
          rafId = 0;
        }
      };

      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        if (card.hasAttribute("data-tilt")) {
          targetRy = (x - 0.5) * maxAngle * 2;
          targetRx = (0.5 - y) * maxAngle * 2;
          if (!rafId) rafId = requestAnimationFrame(update);
        }
      }, { passive: true });

      card.addEventListener("pointerleave", () => {
        if (card.hasAttribute("data-tilt")) {
          targetRx = 0;
          targetRy = 0;
          if (!rafId) rafId = requestAnimationFrame(update);
        }
      });
    });
  }

  const pointCount = 6400;
  const gridSize = 128;

  function makeShapes() {
    const shapes = {};
    for (const name of ["vortex", "spheres", "torus", "helix", "trefoil", "ribbon", "lorenz", "orbits"]) {
      shapes[name] = new Float32Array(pointCount * 3);
    }
    let lx = 1, ly = 1, lz = 1;
    const tau = Math.PI * 2;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < pointCount; i++) {
      const u = (i + 0.5) / pointCount;
      const jitter = Math.random() - 0.5;

      // A flared spiral with a narrow throat and wisps between its arms.
      const radius = 0.16 + 2.35 * Math.pow(u, 1.28);
      const phase = (i % 7) * tau / 7 + 4.8 * Math.log(radius) + jitter * (i % 6 ? 0.35 : 1.6);
      const height = 0.78 - 0.99 / (radius + 0.25) + jitter * 0.14;
      shapes.vortex.set([radius * Math.cos(phase), height, radius * Math.sin(phase)], i * 3);

      const inner = i >= 4400;
      const latitude = 1 - 2 * (inner ? (i - 4399.5) / 2000 : (i + 0.5) / 4400);
      const shell = inner ? 0.85 : 1.66;
      const belt = shell * Math.sqrt(1 - latitude * latitude);
      shapes.spheres.set([belt * Math.cos(i * goldenAngle), shell * latitude, belt * Math.sin(i * goldenAngle)], i * 3);

      // Rotate an elliptical cross section three times around the ring.
      const a = tau * u;
      const b = tau * (i % 80) / 80;
      const twist = 3 * a;
      const wide = 0.65 * Math.cos(b);
      const thin = 0.24 * Math.sin(b);
      const ring = 1.54 + wide * Math.cos(twist) - thin * Math.sin(twist);
      const lift = wide * Math.sin(twist) + thin * Math.cos(twist);
      shapes.torus.set([ring * Math.cos(a), lift, ring * Math.sin(a)], i * 3);

      // Two bundles of strands, connected by regularly spaced rungs.
      const rung = i % 5 === 0;
      const y = 3.8 * ((rung ? Math.round(u * 36) / 36 : u) - 0.5);
      const theta = y * 3.5 + (i % 2) * Math.PI + jitter * (rung ? 0 : 0.32);
      const r = rung ? 1.45 * jitter : 0.72 + 0.07 * Math.sin(i * goldenAngle);
      shapes.helix.set([r * Math.cos(theta), y, r * Math.sin(theta)], i * 3);

      // A tubular trefoil and a ribbon with a half twist.
      const tube = 0.6 + 0.055 * Math.cos(b);
      shapes.trefoil.set([
        tube * (Math.sin(a) + 2 * Math.sin(2 * a)),
        tube * (Math.cos(a) - 2 * Math.cos(2 * a)),
        0.78 * Math.sin(3 * a) + 0.13 * Math.sin(b),
      ], i * 3);
      const strip = 1.52 * ((i % 80) / 79 - 0.5);
      const loop = 1.42 + strip * Math.cos(a / 2);
      shapes.ribbon.set([loop * Math.cos(a), strip * Math.sin(a / 2), loop * Math.sin(a)], i * 3);

      // Advance the Lorenz system beyond its initial transient.
      for (let j = 0; j < (i === 0 ? 1500 : 2); j++) {
        const dx = 10 * (ly - lx);
        const dy = lx * (28 - lz) - ly;
        const dz = lx * ly - (8 / 3) * lz;
        lx += dx * 0.005;
        ly += dy * 0.005;
        lz += dz * 0.005;
      }
      shapes.lorenz.set([lx / 10, (lz - 25) / 12, ly / 14], i * 3);

      // Three intersecting orbital bands.
      const plane = i % 3;
      const orbit = 1.82 - plane * 0.21 + jitter * 0.075;
      const px = orbit * Math.cos(a), py = orbit * Math.sin(a);
      const spread = 0.07 * Math.sin(b);
      if (plane === 0) shapes.orbits.set([px, py, spread], i * 3);
      if (plane === 1) shapes.orbits.set([px, spread, py], i * 3);
      if (plane === 2) shapes.orbits.set([spread, px, py], i * 3);
    }
    return shapes;
  }

  // Section, form, side, fraction down the section, relative size.
  const placements = [
    ["home", "vortex", -1, 0.31, 0.96],
    ["home", "helix", 1, 0.68, 1.05],
    ["about", "spheres", 1, 0.24, 1.08],
    ["about", "ribbon", -1, 0.76, 0.94],
    ["news", "trefoil", 1, 0.48, 1],
    ["featured", "orbits", -1, 0.46, 1.04],
    ["talks", "lorenz", 1, 0.57, 0.9],
    ["projects", "torus", -1, 0.29, 1.06],
    ["projects", "helix", 1, 0.81, 0.92],
    ["honors", "vortex", -1, 0.32, 0.88],
    ["honors", "spheres", 1, 0.76, 1.12],
    ["service", "lorenz", -1, 0.26, 0.92],
    ["service", "ribbon", 1, 0.74, 1],
    ["gallery", "orbits", -1, 0.29, 0.92],
    ["gallery", "trefoil", 1, 0.81, 0.86],
    ["contact", "torus", -1, 0.56, 1],
  ];

  // Inclination, roll, angular velocity and spectral balance.
  const poses = {
    vortex: [0.48, 0.26, 0.105, 0.44],
    spheres: [-0.32, -0.19, -0.068, 0.86],
    torus: [0.68, -0.46, 0.088, 0.58],
    helix: [0.18, -0.38, -0.12, 0.78],
    trefoil: [0.31, 0.68, 0.074, 0.28],
    ribbon: [0.64, 0.39, -0.09, 0.69],
    lorenz: [-0.22, -0.47, 0.053, 0.36],
    orbits: [0.58, 0.16, -0.082, 0.91],
  };

  // Column-major rotation shared by the vertex shader and the still renderer.
  function orient(matrix, yaw, tilt, roll) {
    const a = Math.cos(yaw), b = Math.sin(yaw);
    const c = Math.cos(tilt), d = Math.sin(tilt);
    const e = Math.cos(roll), f = Math.sin(roll);
    matrix[0] = e * a + f * d * b;
    matrix[1] = f * a - e * d * b;
    matrix[2] = c * b;
    matrix[3] = -f * c;
    matrix[4] = e * c;
    matrix[5] = d;
    matrix[6] = -e * b + f * d * a;
    matrix[7] = -f * b - e * d * a;
    matrix[8] = c * a;
  }

  // Velocity is in screen space, with the origin at the lower left.
  function makeFluid() {
    const n = gridSize;
    let velocity = new Float32Array(n * n * 2);
    let next = new Float32Array(velocity.length);
    const pixels = new Uint8Array(velocity.length).fill(128);
    let active = false;

    function splat(x, y, dx, dy, aspect) {
      const cx = n * x - 0.5;
      const cy = n * y - 0.5;
      const rx = 9 / Math.max(1, aspect);
      const ry = rx * aspect;
      for (let row = Math.max(0, Math.floor(cy - 2 * ry)); row <= Math.min(n - 1, cy + 2 * ry); row++) {
        for (let col = Math.max(0, Math.floor(cx - 2 * rx)); col <= Math.min(n - 1, cx + 2 * rx); col++) {
          const weight = 14 * Math.exp(-(((col - cx) / rx) ** 2 + ((row - cy) / ry) ** 2));
          const i = 2 * (row * n + col);
          velocity[i] = Math.max(-1, Math.min(1, velocity[i] + weight * dx));
          velocity[i + 1] = Math.max(-1, Math.min(1, velocity[i + 1] + weight * dy));
        }
      }
      active = true;
    }

    function step(dt) {
      if (!active) return false;
      const fade = Math.pow(0.94, dt * 60);
      let peak = 0;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          // Semi-Lagrangian backtrace and bilinear sampling of both components.
          const i = 2 * (y * n + x);
          const sx = Math.max(0, Math.min(n - 1.001, x - velocity[i] * dt * 42));
          const sy = Math.max(0, Math.min(n - 1.001, y - velocity[i + 1] * dt * 42));
          const tx = sx - Math.floor(sx);
          const ty = sy - Math.floor(sy);
          const base = 2 * (Math.floor(sy) * n + Math.floor(sx));
          for (let c = 0; c < 2; c++) {
            const j = base + c;
            const k = j + n * 2;
            const a = velocity[j] * (1 - tx) + velocity[j + 2] * tx;
            const b = velocity[k] * (1 - tx) + velocity[k + 2] * tx;
            const value = (a * (1 - ty) + b * ty) * fade;
            next[i + c] = value;
            pixels[i + c] = 128 + Math.round(127 * value);
            peak = Math.max(peak, Math.abs(value));
          }
        }
      }
      [velocity, next] = [next, velocity];
      active = peak > 0.003;
      return true;
    }

    return { pixels, splat, step };
  }

  function makeRenderer(gl, shapes, fluid) {
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }

    attach(gl.VERTEX_SHADER, `#version 300 es
      precision highp float;
      layout(location=0) in vec3 point;
      layout(location=1) in float seed;
      uniform mat3 orientation;
      uniform vec2 viewport, origin;
      uniform float scale, dpr, gutter, tone;
      uniform highp sampler2D flow;
      out vec3 color;
      out float intensity;

      void main() {
        vec3 p = orientation * point;
        float depth = clamp(0.5 + p.z * 0.20, 0.0, 1.0);
        vec2 screen = origin + p.xy * scale / (1.0 - p.z * 0.095);
        vec2 velocity = (texture(flow, screen / viewport).rg * 255.0 - 128.0) / 127.0;
        float energy = min(1.0, length(velocity) * 1.8);
        screen += (velocity + vec2(-velocity.y, velocity.x) * sin(seed * 20.0) * 0.25) * scale * 0.56;
        gl_Position = vec4(screen / viewport * 2.0 - 1.0, 0.0, 1.0);

        // Mask after the fluid displacement so even a fast swipe stays in the margin.
        float edge = min(screen.x, viewport.x - screen.x);
        float fade = 1.0 - smoothstep(0.48 * gutter, gutter, edge);
        vec3 violet = vec3(0.59, 0.47, 1.0);
        vec3 cyan = vec3(0.38, 0.91, 1.0);
        vec3 ice = vec3(0.73, 0.95, 1.0);
        vec3 tint = mix(violet, cyan, smoothstep(0.1, 1.2, tone + 0.24 * p.z));
        color = mix(tint, ice, seed * depth * 0.52 + 0.42 * energy);
        intensity = fade * (0.29 + 0.46 * depth + 0.38 * energy) * (0.56 + 0.44 * seed);
        gl_PointSize = (1.35 + depth * 1.5 + seed + energy * 1.85) * dpr * clamp(scale / 100.0, 0.47, 1.0);
      }`);

    attach(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      in vec3 color;
      in float intensity;
      out vec4 pixel;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r2 = dot(d, d);
        float light = (exp(-18.0 * r2) + 0.13 * (1.0 - smoothstep(0.0, 0.25, r2))) * intensity;
        pixel = vec4(color * light, light);
      }`);

    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    function buffer(data) {
      const id = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, id);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return id;
    }

    function attribute(location, id, size) {
      gl.bindBuffer(gl.ARRAY_BUFFER, id);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(location);
    }

    const buffers = {};
    for (const name of Object.keys(shapes)) buffers[name] = buffer(shapes[name]);
    attribute(1, buffer(Float32Array.from({ length: pointCount }, Math.random)), 1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gridSize, gridSize, 0, gl.RG, gl.UNSIGNED_BYTE, fluid.pixels);

    const uniform = name => gl.getUniformLocation(program, name);
    const origin = uniform("origin");
    const orientation = uniform("orientation");
    const scale = uniform("scale");
    const gutter = uniform("gutter");
    const tone = uniform("tone");
    return {
      resize({ width, height, dpr }) {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.uniform2f(uniform("viewport"), width, height);
        gl.uniform1f(uniform("dpr"), dpr);
      },
      begin(dt) {
        if (fluid.step(dt)) {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gridSize, gridSize, gl.RG, gl.UNSIGNED_BYTE, fluid.pixels);
        }
        gl.clear(gl.COLOR_BUFFER_BIT);
      },
      draw(scene, y) {
        attribute(0, buffers[scene.name], 3);
        gl.uniformMatrix3fv(orientation, false, scene.matrix);
        gl.uniform2f(origin, scene.x, y);
        gl.uniform1f(scale, scene.scale);
        gl.uniform1f(gutter, scene.gutter);
        gl.uniform1f(tone, scene.tone);
        gl.drawArrays(gl.POINTS, 0, pointCount);
      },
    };
  }

  function drawStill(ctx, points, view, scene, y) {
    const { matrix: m, scale, gutter } = scene;
    ctx.fillStyle = scene.tone > 0.5 ? "#92eaff" : "#ab9bff";
    for (let i = 0; i < points.length; i += 9) {
      const a = points[i], b = points[i + 1], c = points[i + 2];
      const z = m[2] * a + m[5] * b + m[8] * c;
      const ratio = scale / (1 - z * 0.095);
      const px = scene.x + (m[0] * a + m[3] * b + m[6] * c) * ratio;
      const edge = Math.min(px, view.width - px);
      if (edge < 0 || edge >= gutter) continue;
      const py = view.height - y - (m[1] * a + m[4] * b + m[7] * c) * ratio;
      ctx.globalAlpha = (0.38 + z * 0.09) * Math.min(1, 2 * (1 - edge / gutter));
      const size = (1.25 + z * 0.17) * Math.min(1.35, scale / 60);
      ctx.fillRect(px, py, size, size);
    }
  }

  function setupPageField() {
    const wide = window.matchMedia("(min-width: 1181px)");
    if (!wide.matches) {
      wide.addEventListener("change", setupPageField, { once: true });
      return;
    }

    const column = document.querySelector("#about .tech-about");
    const hero = document.querySelector(".tech-hero-inner");
    const rail = document.querySelector(".tech-gallery-rail");
    const scenes = [];
    for (const [id, name, side, fraction, size] of placements) {
      const section = document.getElementById(id);
      if (!section) continue;
      const [tilt, roll, speed, tone] = poses[name];
      scenes.push({
        section, name, side, fraction, size, tilt, roll, speed, tone,
        matrix: new Float32Array(9),
      });
    }

    const shapes = makeShapes();
    let canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, alpha: true });
    const fluid = gl && makeFluid();
    const renderer = gl && makeRenderer(gl, shapes, fluid);
    if (gl && !renderer) canvas = document.createElement("canvas");
    const ctx = !renderer && canvas.getContext("2d");
    if (!renderer && !ctx) return;
    canvas.id = "tech-field";
    canvas.className = "tech-field";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);

    const view = { width: 0, height: 0, dpr: Math.min(2, window.devicePixelRatio || 1) };
    let pointer = null;
    let frame = 0, last = 0, time = 0, ema = 16.7, slowFrames = 0;

    function resizeBuffer() {
      canvas.width = Math.round(view.width * view.dpr);
      canvas.height = Math.round(view.height * view.dpr);
      if (renderer) renderer.resize(view);
      else ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    }

    // Cache anchors in document coordinates. Only scrollY changes during scrolling.
    function layout() {
      if (!wide.matches) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width !== view.width || height !== view.height) {
        view.width = width;
        view.height = height;
        resizeBuffer();
      }
      const mainEdge = column.getBoundingClientRect().left;
      const heroEdge = hero.getBoundingClientRect().left;
      const galleryEdge = rail.getBoundingClientRect().left + 0.06 * rail.clientWidth;
      for (const scene of scenes) {
        const bounds = scene.section.getBoundingClientRect();
        scene.center = window.scrollY + bounds.top + bounds.height * scene.fraction;
        let edge = mainEdge;
        if (scene.section.id === "home") edge = heroEdge;
        if (scene.section.id === "gallery") edge = Math.min(mainEdge, galleryEdge);
        const gutter = Math.max(0, edge - 12);
        const inset = gutter * Math.min(0.48, gutter / 680);
        scene.gutter = gutter;
        scene.x = scene.side < 0 ? inset : width - inset;
        scene.scale = scene.size * Math.min(122, height * 0.115, 43 + gutter * 0.13);
      }
      requestDraw();
    }

    function draw(now) {
      frame = 0;
      const animate = renderer && !motion.matches;
      const elapsed = last ? now - last : 16.7;
      const dt = animate ? Math.min(0.05, elapsed / 1000) : 0;
      time += dt;
      if (animate && view.dpr > 1) {
        ema += (elapsed - ema) * 0.09;
        slowFrames = ema > 21 ? slowFrames + 1 : 0;
        if (slowFrames >= 24) {
          view.dpr = Math.max(1, view.dpr - 0.25);
          slowFrames = 0;
          ema = 16.7;
          resizeBuffer();
        }
      }

      if (renderer) renderer.begin(dt);
      else ctx.clearRect(0, 0, view.width, view.height);
      const mid = view.height / 2;
      const scroll = window.scrollY;
      let visible = false;
      for (const scene of scenes) {
        const parallax = animate ? 0.9 + scene.side * 0.025 : 1;
        const y = mid - (scene.center - scroll - mid) * parallax;
        const reach = scene.scale * 3.6;
        if (scene.gutter < 18 || y < -reach || y > view.height + reach) continue;
        visible = true;
        const yaw = scene.side * 0.35 + time * scene.speed;
        orient(scene.matrix, yaw, scene.tilt, scene.roll * scene.side);
        if (renderer) renderer.draw(scene, y);
        else drawStill(ctx, shapes[scene.name], view, scene, y);
      }
      last = animate && visible ? now : 0;
      if (last) requestDraw();
    }

    function requestDraw() {
      if (!frame && wide.matches && !document.hidden) frame = requestAnimationFrame(draw);
    }

    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
      pointer = null;
      if (!document.hidden) layout();
    }

    if (renderer) {
      window.addEventListener("pointermove", event => {
        if (!wide.matches || motion.matches || document.hidden) return;
        const x = event.clientX / view.width;
        const y = 1 - event.clientY / view.height;
        if (pointer) fluid.splat(x, y, x - pointer.x, y - pointer.y, view.width / view.height);
        pointer = { x, y };
      }, { passive: true });
      document.documentElement.addEventListener("pointerleave", () => { pointer = null; });
    }
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(layout);
      document.querySelectorAll(".home-section").forEach(section => observer.observe(section));
    }
    window.addEventListener("resize", layout);
    window.addEventListener("scroll", requestDraw, { passive: true });
    document.addEventListener("visibilitychange", sync);
    wide.addEventListener("change", sync);
    motion.addEventListener("change", sync);
    layout();
  }

  function setupGallery() {
    const root = document.querySelector("[data-tech-gallery]");
    if (!root) return;
    const rail = root.querySelector(".tech-gallery-rail");
    const cards = [...rail.querySelectorAll("[data-gallery-card]")];
    if (!cards.length) return;
    const current = root.querySelector("[data-gallery-current]");
    const lightbox = root.querySelector("[data-gallery-lightbox]");
    const preview = lightbox.querySelector("img");
    let active = 0;
    let drag = null;
    let wheelDelta = 0, lastWheel = 0, wheelLocked = false;

    function showPhoto() {
      const card = cards[active];
      preview.alt = card.getAttribute("aria-label");
      preview.src = card.dataset.galleryFull;
    }

    function select(index) {
      const focusCard = rail.contains(document.activeElement);
      active = (index + cards.length) % cards.length;
      cards.forEach((card, i) => {
        let step = i - active;
        if (step > cards.length / 2) step -= cards.length;
        if (step < -cards.length / 2) step += cards.length;
        // Keep one extra slide on each side for the incoming transition.
        card.hidden = Math.abs(step) > 2;
        if (card.hidden) return;
        card.style.setProperty("--step", step);
        card.style.setProperty("--distance", Math.abs(step));
        card.classList.toggle("is-active", step === 0);
        card.tabIndex = step === 0 ? 0 : -1;
        card.setAttribute("aria-current", String(step === 0));
      });
      current.textContent = String(active + 1).padStart(2, "0");
      if (lightbox.open) showPhoto();
      else if (focusCard) cards[active].focus({ preventScroll: true });
    }

    cards.forEach((card, index) => {
      const img = card.querySelector("img");
      if (card.dataset.orientation === "portrait") {
        card.style.setProperty("--backdrop", `url("${img.src}")`);
      } else {
        card.style.setProperty("--photo-ratio", `${img.getAttribute("width")} / ${img.getAttribute("height")}`);
      }
      card.addEventListener("click", () => {
        if (index !== active) {
          select(index);
          cards[active].focus({ preventScroll: true });
          return;
        }
        showPhoto();
        lightbox.showModal();
        document.documentElement.classList.add("tech-gallery-open");
      });
    });
    root.querySelector("[data-gallery-prev]").addEventListener("click", () => select(active - 1));
    root.querySelector("[data-gallery-next]").addEventListener("click", () => select(active + 1));
    root.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        select(active + (event.key === "ArrowLeft" ? -1 : 1));
      }
    });
    lightbox.querySelector("[data-gallery-close]").addEventListener("click", () => lightbox.close());
    lightbox.addEventListener("click", event => {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener("close", () => {
      document.documentElement.classList.remove("tech-gallery-open");
      preview.removeAttribute("src");
      cards[active].focus({ preventScroll: true });
    });

    rail.addEventListener("wheel", event => {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const now = performance.now();
      if (now - lastWheel > 150 || wheelDelta * event.deltaX < 0) {
        wheelDelta = 0;
        wheelLocked = false;
      }
      lastWheel = now;
      wheelDelta += event.deltaX * (event.deltaMode === 1 ? 16 : 1);
      if (!wheelLocked && Math.abs(wheelDelta) > 32) {
        wheelLocked = true;
        select(active + Math.sign(wheelDelta));
      }
    }, { passive: false });

    rail.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !event.isPrimary) return;
      drag = { start: event.clientX, id: event.pointerId, moved: false };
    });
    rail.addEventListener("pointermove", event => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.start;
      if (!drag.moved) {
        if (Math.abs(dx) < 7) return;
        // Only capture a drag. An ordinary click must reach its photo button.
        rail.setPointerCapture(drag.id);
        rail.classList.add("is-dragging");
        drag.moved = true;
      }
      rail.style.setProperty("--drag", `${Math.max(-160, Math.min(160, dx * 0.6))}px`);
    });
    function release(event) {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.start;
      rail.classList.remove("is-dragging");
      rail.style.removeProperty("--drag");
      if (event.type === "pointerup" && drag.moved && Math.abs(dx) > 36) select(active - Math.sign(dx));
      drag = null;
    }
    rail.addEventListener("pointerup", release);
    rail.addEventListener("pointercancel", release);
    rail.addEventListener("pointerleave", release);
    select(0);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupUnifiedSectionHeaders();
    setupDetails();
    setupReveal();
    setupTilt();
    setupGallery();
    setupPageField();
  });
})();
