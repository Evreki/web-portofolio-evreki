/**
 * PORTFOLIO — FIRST-PERSON WORLD
 * Evreki Wan Refanja
 *
 * After diving into the planet you are standing INSIDE the world, first
 * person, like playing Minecraft: a voxel path, blocky trees and village
 * houses, torches, a crosshair, hearts and a pickaxe in hand. Scrolling
 * walks you FORWARD along the path; each portfolio section is a place you
 * approach, read, then walk past. The landscape is painted on one canvas
 * with a simple perspective projection — no libraries, no downloads.
 * Mouse movement looks around a little. Reduced motion gets a still scene.
 */

'use strict';

window.AppFPS = (function () {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const LOCS = ['hero-section', 'about', 'experience', 'journey', 'projects', 'skills', 'certificates', 'contact'];
    // ground colours per location: [grassA, grassB, path]
    const BIOMES = [
        ['#4E9A2F', '#57A836', '#B8874E'], ['#3E8A28', '#478F2E', '#A97A43'],
        ['#6E6E6E', '#7A7A7A', '#8F8F8F'], ['#4E9A2F', '#57A836', '#C99A5A'],
        ['#478F2E', '#519E33', '#A8452F'], ['#2E4A4A', '#355252', '#4A4A55'],
        ['#D6C27A', '#E3D08A', '#C9A86A'], ['#E2EAF3', '#F4F8FC', '#B9CEE8']
    ];
    let canvas, ctx, sections = [], coordsEl, handEl;
    let W = 0, H = 0, raf = 0, running = false;
    let yaw = 0, pitch = 0, yawT = 0, pitchT = 0, lastP = 0, bobPhase = 0, bobAmt = 0, dispP = null;

    const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
    const lerp = (a, b, t) => a + (b - a) * t;
    const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const mix = (h1, h2, t) => { const a = hexRgb(h1), b = hexRgb(h2); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(' ')})`; };

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
    }

    // ── pixel sprites, drawn from rects at any scale ──
    function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
    function tree(x, y, s, snowy) {
        rect(x - s * 0.07, y - s * 0.55, s * 0.14, s * 0.55, '#5E3F25');
        rect(x - s * 0.34, y - s * 1.25, s * 0.68, s * 0.8, snowy ? '#DDEAF5' : '#2F6E1C');
        rect(x - s * 0.26, y - s * 1.45, s * 0.52, s * 0.35, snowy ? '#F4F8FC' : '#3F8A27');
        rect(x - s * 0.34, y - s * 1.25, s * 0.68, s * 0.1, snowy ? '#FFFFFF' : '#5DA93A');
    }
    function house(x, y, s) {
        rect(x - s * 0.55, y - s * 0.75, s * 1.1, s * 0.75, '#B8874E');
        rect(x - s * 0.55, y - s * 0.75, s * 1.1, s * 0.12, '#8B5E3C');
        rect(x - s * 0.68, y - s * 1.05, s * 1.36, s * 0.32, '#6E472B');
        rect(x - s * 0.5, y - s * 1.28, s, s * 0.24, '#7A5433');
        rect(x - s * 0.11, y - s * 0.48, s * 0.22, s * 0.48, '#4A3220');
        rect(x - s * 0.42, y - s * 0.55, s * 0.2, s * 0.2, '#FFE45C');
        rect(x + s * 0.24, y - s * 0.55, s * 0.2, s * 0.2, '#FFE45C');
        rect(x + s * 0.34, y - s * 1.42, s * 0.16, s * 0.3, '#7E7E7E');
    }
    function torch(x, y, s, t) {
        rect(x - s * 0.03, y - s * 0.42, s * 0.06, s * 0.42, '#6E472B');
        const f = 0.9 + Math.sin(t * 9 + x) * 0.15;
        const g = ctx.createRadialGradient(x, y - s * 0.5, 0, x, y - s * 0.5, s * 0.55 * f);
        g.addColorStop(0, 'rgb(255 190 60 / 0.5)'); g.addColorStop(1, 'rgb(255 190 60 / 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - s * 0.5, s * 0.55 * f, 0, 7); ctx.fill();
        rect(x - s * 0.06, y - s * 0.58, s * 0.12, s * 0.18, '#FFB52E');
        rect(x - s * 0.03, y - s * 0.52, s * 0.06, s * 0.1, '#FFF0A0');
    }
    function fence(x, y, s) {
        rect(x - s * 0.4, y - s * 0.3, s * 0.08, s * 0.3, '#8B5E3C');
        rect(x + s * 0.32, y - s * 0.3, s * 0.08, s * 0.3, '#8B5E3C');
        rect(x - s * 0.42, y - s * 0.26, s * 0.86, s * 0.07, '#A97A43');
        rect(x - s * 0.42, y - s * 0.13, s * 0.86, s * 0.07, '#A97A43');
    }
    function rock(x, y, s) {
        rect(x - s * 0.3, y - s * 0.34, s * 0.6, s * 0.34, '#7E7E7E');
        rect(x - s * 0.2, y - s * 0.48, s * 0.4, s * 0.16, '#8F8F8F');
        rect(x - s * 0.3, y - s * 0.34, s * 0.6, s * 0.07, '#9C9C9C');
    }

    function sheep(x, y, s) {
        rect(x - s * 0.34, y - s * 0.52, s * 0.62, s * 0.36, '#F4F1E8');
        rect(x - s * 0.34, y - s * 0.52, s * 0.62, s * 0.09, '#FFFFFF');
        rect(x + s * 0.26, y - s * 0.5, s * 0.18, s * 0.22, '#3A3230');
        rect(x - s * 0.28, y - s * 0.18, s * 0.09, s * 0.18, '#3A3230');
        rect(x + s * 0.12, y - s * 0.18, s * 0.09, s * 0.18, '#3A3230');
    }
    function pig(x, y, s) {
        rect(x - s * 0.34, y - s * 0.46, s * 0.62, s * 0.32, '#F0A8B8');
        rect(x + s * 0.26, y - s * 0.44, s * 0.18, s * 0.24, '#F5B8C6');
        rect(x + s * 0.36, y - s * 0.36, s * 0.08, s * 0.1, '#E58AA0');
        rect(x - s * 0.28, y - s * 0.15, s * 0.09, s * 0.15, '#D98A9E');
        rect(x + s * 0.12, y - s * 0.15, s * 0.09, s * 0.15, '#D98A9E');
    }
    function signpost(x, y, s, label) {
        rect(x - s * 0.035, y - s * 0.62, s * 0.07, s * 0.62, '#5E3F25');
        rect(x - s * 0.52, y - s * 1.02, s * 1.04, s * 0.42, '#B8874E');
        rect(x - s * 0.52, y - s * 1.02, s * 1.04, s * 0.07, '#C99A5A');
        rect(x - s * 0.52, y - s * 0.67, s * 1.04, s * 0.07, '#8B5E3C');
        if (s > 46) {
            ctx.fillStyle = '#2E1F10';
            ctx.font = `700 ${Math.max(10, s * 0.17)}px "Pixelify Sans", monospace`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(label, x, y - s * 0.8);
        }
    }
    function draw(t) {
        const vh = window.innerHeight;
        const targetP = Math.min(LOCS.length - 1, Math.max(0, window.scrollY / vh));
        // smooth the walk: the camera glides toward the scroll position
        // instead of snapping with every wheel tick
        if (dispP === null || reduce) dispP = targetP;
        dispP = lerp(dispP, targetP, 0.065);
        if (Math.abs(targetP - dispP) < 0.0004) dispP = targetP;
        const p = dispP;
        const camZ = p * 6;                        // blocks walked (a stroll, not a sports car)
        const speed = Math.abs(p - lastP); lastP = p;
        bobAmt = lerp(bobAmt, Math.min(1, speed * 60), 0.06);
        if (!reduce) bobPhase += 0.16 * bobAmt + 0.012;
        yaw = lerp(yaw, yawT, 0.05); pitch = lerp(pitch, pitchT, 0.05);

        const cx = W / 2 + yaw * W * 0.06;
        const horizon = H * 0.42 + pitch * H * 0.05 + Math.sin(bobPhase * 2) * 5 * bobAmt;
        const bi = Math.min(BIOMES.length - 2, Math.floor(p)), bt = p - bi;
        const ground = BIOMES[bi].map((c, i) => mix(c, BIOMES[bi + 1][i], bt));

        // sky: night gradient, stars, square moon, block clouds, mountains
        const sky = ctx.createLinearGradient(0, 0, 0, horizon);
        sky.addColorStop(0, '#070B26'); sky.addColorStop(0.7, '#16264F'); sky.addColorStop(1, '#2A4A6E');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon + 2);
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 130; i++) {
            const sx = hash(i, 1) * W, sy = hash(i, 2) * horizon * 0.9;
            ctx.globalAlpha = 0.35 + hash(i, 3) * 0.65 * (0.7 + 0.3 * Math.sin(t * 2 + i));
            const s = hash(i, 4) > 0.85 ? 3 : 2;
            ctx.fillRect(sx, sy, s, s);
        }
        ctx.globalAlpha = 1;
        const mx = W * 0.82 + yaw * W * 0.02, my = H * 0.1, ms = Math.min(W, H) * 0.055;
        rect(mx, my, ms, ms, '#F4F1E8'); rect(mx + ms * 0.18, my + ms * 0.22, ms * 0.2, ms * 0.2, '#D6D0C2');
        rect(mx + ms * 0.58, my + ms * 0.55, ms * 0.16, ms * 0.16, '#D6D0C2');
        // aurora ribbons
        for (let band = 0; band < 3; band++) {
            ctx.beginPath();
            for (let x = 0; x <= W; x += 24) {
                const y = H * (0.06 + band * 0.045) + Math.sin(x * 0.004 + t * 0.35 + band * 1.7) * H * 0.028;
                x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.strokeStyle = `rgb(${band === 1 ? '120 90 220' : '70 230 170'} / ${0.16 - band * 0.04})`;
            ctx.lineWidth = H * 0.035; ctx.stroke();
        }
        ctx.fillStyle = 'rgb(220 232 248 / 0.16)';
        for (let i = 0; i < 6; i++) {
            const cw = W * (0.14 + hash(i, 8) * 0.16);
            const cxx = ((hash(i, 9) * 1.4 + t * 0.004 * (1 + i * 0.2)) % 1.4 - 0.2) * W;
            const cyy = H * (0.05 + hash(i, 10) * 0.16);
            ctx.fillRect(cxx, cyy, cw, 12); ctx.fillRect(cxx + cw * 0.2, cyy - 10, cw * 0.5, 10);
        }
        ctx.fillStyle = '#1B2E4A';
        ctx.beginPath(); ctx.moveTo(0, horizon);
        for (let x = 0; x <= W; x += W / 24) ctx.lineTo(x, horizon - (0.04 + hash(Math.round(x), 7) * 0.1) * H);
        ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();

        // ground: perspective strips rushing toward you as you walk
        const proj = z => { const s = H * 0.95 / (z + 2.1); return { s, y: horizon + s * 0.6 }; };
        const frac = camZ % 1;
        for (let i = 26; i >= 0; i--) {
            const z0 = i - frac, z1 = z0 + 1;
            if (z1 <= 0) continue;
            const a = proj(Math.max(z0, 0)), b = proj(z1);
            const row = Math.floor(camZ) + i;
            rect(0, b.y, W, a.y - b.y + 1, ground[row % 2 ? 0 : 1]);
            // the dirt path you walk on
            const pw0 = a.s * 0.62, pw1 = b.s * 0.62;
            ctx.fillStyle = ground[2];
            ctx.beginPath();
            ctx.moveTo(cx - pw1, b.y); ctx.lineTo(cx + pw1, b.y);
            ctx.lineTo(cx + pw0, a.y + 1); ctx.lineTo(cx - pw0, a.y + 1);
            ctx.closePath(); ctx.fill();
            // plank seams across the path
            rect(cx - pw1, b.y, pw1 * 2, Math.max(1, (a.y - b.y) * 0.14), 'rgb(0 0 0 / 0.18)');
            // block texture: speckles, grass tufts and the odd flower
            const stripH = a.y - b.y;
            if (stripH > 3) for (let k = 0; k < 14; k++) {
                const hx = hash(row * 31 + k, 77), px = hx * W;
                if (Math.abs(px - cx) < pw1 * 1.05) continue;
                const py = b.y + hash(row * 17 + k, 78) * stripH;
                const ps = Math.max(1.5, stripH * 0.16);
                rect(px, py, ps, ps, hash(row + k, 79) > 0.86 ? '#F5C72E' : 'rgb(0 0 0 / 0.16)');
            }
        }
        // darkness far away + vignette
        const fog = ctx.createLinearGradient(0, horizon, 0, H);
        fog.addColorStop(0, 'rgb(10 16 38 / 0.55)'); fog.addColorStop(0.35, 'rgb(10 16 38 / 0)');
        ctx.fillStyle = fog; ctx.fillRect(0, horizon, W, H - horizon);

        // roadside objects, far to near so near ones overlap correctly
        for (let i = 24; i >= 0; i--) {
            const seg = Math.floor(camZ) + i;
            const z = i - frac + 0.5;
            if (z <= 0.2) continue;
            const { s, y } = proj(z);
            for (const side of [-1, 1]) {
                const h1 = hash(seg, side * 3 + 40);
                if (h1 < 0.22) continue;
                const off = 1.35 + hash(seg, side * 5 + 41) * 3.4;
                const x = cx + side * off * s * 0.62;
                if (x < -s || x > W + s) continue;
                const kind = hash(seg, side * 7 + 42);
                if (kind < 0.42) tree(x, y, s * (0.9 + h1 * 0.5), bi >= 6);
                else if (kind < 0.58) house(x, y, s * 1.15);
                else if (kind < 0.72) fence(x, y, s * 0.8);
                else if (kind < 0.84) rock(x, y, s * 0.7);
                else if (kind < 0.92) torch(cx + side * 1.05 * s * 0.62, y, s * 0.85, t);
                else if (h1 > 0.6) sheep(x, y, s * 0.75);
                else pig(x, y, s * 0.75);
            }
            // torches lining the path every few blocks
            if (seg % 3 === 0) for (const side of [-1, 1]) torch(cx + side * 1.02 * s * 0.62, y, s * 0.8, t + seg);
            // a wooden sign announcing each location as you approach it
            if (seg % 6 === 3 && seg / 6 < LOCS.length)
                signpost(cx + 1.55 * s * 0.62, y, s * 0.95,
                    ['Profile', 'About', 'Experience', 'Education', 'Projects', 'Skills', 'Certificates', 'Contact'][Math.floor(seg / 6)]);
        }

        // fireflies drifting over the grass
        for (let i = 0; i < 42; i++) {
            const fx = (hash(i, 91) + Math.sin(t * 0.4 + i * 2.3) * 0.02) * W;
            const fy = horizon + hash(i, 92) * (H - horizon) * 0.75 + Math.sin(t * 1.3 + i) * 7;
            ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.7 + i * 1.9));
            rect(fx, fy, 3, 3, '#FFE98A');
        }
        ctx.globalAlpha = 1;

        // content panels: approach, read, walk past
        sections.forEach((sec, i) => {
            const d = i - p, ad = Math.abs(d);
            if (ad > 1.12) { sec.style.visibility = 'hidden'; sec.style.pointerEvents = 'none'; return; }
            sec.style.visibility = 'visible';
            const e = ad >= 1 ? 0 : 1 - ad;                 // 1 at centre, 0 one step away
            const smooth = e * e * (3 - 2 * e);             // smoothstep easing
            const tz = reduce ? 0 : -240 * (1 - smooth);
            const ty = reduce ? 0 : (d > 0 ? 54 : -38) * (1 - smooth);
            const sc = reduce ? 1 : 0.93 + 0.07 * smooth;
            sec.style.transform = `translate(-50%, -50%) perspective(1100px) translate3d(0, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) scale(${sc.toFixed(3)})`;
            sec.style.opacity = String(Math.min(1, smooth * 1.6));
            sec.style.filter = '';
            sec.style.pointerEvents = ad < 0.35 ? 'auto' : 'none';
            sec.style.zIndex = String(20 - Math.round(ad * 10));
        });

        if (coordsEl) coordsEl.textContent =
            `Position: ${85 + Math.round(Math.sin(p * 2.1) * 3)}, 63, ${5 + Math.round(camZ * 2)}`;
        if (handEl) handEl.style.transform =
            `translateY(${Math.abs(Math.sin(bobPhase)) * 14 * bobAmt}px) rotate(${Math.sin(bobPhase) * 4 * bobAmt}deg)`;
    }

    function loop(now) {
        if (!running) return;
        draw(now / 1000);
        raf = requestAnimationFrame(loop);
    }
    function start() {
        if (running) return;
        running = true;
        root.dataset.fps = 'on';
        resize();
        if (reduce) { draw(0); return; }
        raf = requestAnimationFrame(loop);
    }

    function init() {
        canvas = document.getElementById('fps-canvas');
        if (!canvas || !root.dataset.phase) return;
        ctx = canvas.getContext('2d');
        sections = LOCS.map(id => document.getElementById(id)).filter(Boolean);
        coordsEl = document.getElementById('fps-coords');
        handEl = document.getElementById('fps-hand');
        window.addEventListener('resize', () => { resize(); if (reduce) draw(0); });
        window.addEventListener('pointermove', e => {
            yawT = (e.clientX / window.innerWidth - 0.5) * 2;
            pitchT = (e.clientY / window.innerHeight - 0.5) * 2;
        }, { passive: true });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) { cancelAnimationFrame(raf); }
            else if (running && !reduce) raf = requestAnimationFrame(loop);
        });
        if (root.dataset.phase === 'explore') start();
        new MutationObserver(() => { if (root.dataset.phase === 'explore') start(); })
            .observe(root, { attributes: true, attributeFilter: ['data-phase'] });
        if (reduce) window.addEventListener('scroll', () => { if (running) draw(0); }, { passive: true });
    }

    return { init };
})();
