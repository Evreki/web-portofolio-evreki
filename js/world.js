/**
 * PORTFOLIO — EXPLORABLE WORLD
 * Evreki Wan Refanja
 *
 * Intro: stone title + a tiny block planet. "Start exploring" dives into it
 * and you are standing inside the world, seen from the side. Scrolling walks
 * you sideways through 8 regions (one per section, each its own biome) while
 * a zombie chases a farmer along the ground.
 *
 * The planet is painted once into a <canvas>; the walk is a CSS scroll-driven
 * animation (transform only), with a small scroll listener where unsupported.
 * Without JS the page is a normal scrolling page (no data-phase on <html>).
 */

'use strict';

window.AppWorld = (function () {
    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const STEP = 45; // degrees between locations (8 × 45 = 360)

    // every location is its own biome around its sign:
    // top = surface ring, ground = rings below it, raised = blocks standing on the skyline
    const LOCS = [
        { id: 'hero-section', name: 'Profile', block: 'grass', biome: { top: ['grassSide'], ground: ['grass', 'dirt'], raised: ['grassSide'], under: 'dirt', raise: 0.3, stack: 0.15 } },
        { id: 'about', name: 'About', block: 'leaves', biome: { top: ['grassSide'], ground: ['leaves', 'grass', 'log'], raised: ['leaves', 'leaves', 'log'], under: 'dirt', raise: 0.55, stack: 0.5 } },
        { id: 'experience', name: 'Experience', block: 'cobble', biome: { top: ['stone', 'cobble'], ground: ['stone', 'cobble', 'oreCoal', 'oreGold', 'mossy'], raised: ['cobble', 'stone', 'mossy'], under: 'stone', raise: 0.55, stack: 0.55 } },
        { id: 'journey', name: 'Education', block: 'bookshelf', biome: { top: ['plank'], ground: ['bookshelf', 'plank', 'brick'], raised: ['bookshelf', 'plank'], under: 'plank', raise: 0.45, stack: 0.3 } },
        { id: 'projects', name: 'Projects', block: 'brick', biome: { top: ['brick'], ground: ['brick', 'glass', 'plank', 'stone'], raised: ['glass', 'brick'], under: 'brick', raise: 0.45, stack: 0.4 } },
        { id: 'skills', name: 'Skills', block: 'diamondBlock', biome: { top: ['stone'], ground: ['stone', 'oreDiamond', 'oreEmerald', 'oreLapis', 'oreRedstone', 'amethyst', 'obsidian'], raised: ['amethyst', 'diamondBlock', 'emeraldBlock'], under: 'stone', raise: 0.35, stack: 0.25 } },
        { id: 'certificates', name: 'Certificates', block: 'goldBlock', biome: { top: ['sand'], ground: ['sand', 'sand', 'oreGold'], raised: ['goldBlock', 'sand', 'sand'], under: 'sand', raise: 0.3, stack: 0.2 } },
        { id: 'contact', name: 'Contact', block: 'ice', biome: { top: ['snowSide'], ground: ['snow', 'ice', 'water'], raised: ['ice', 'snow', 'lapisBlock'], under: 'dirt', raise: 0.35, stack: 0.25 } }
    ];

    let on = false, phase = 'intro', cur = 0, sections = [];
    let planet, spin, idle, idleAnim, canvas, hudLabel, slots = [], menuLinks = [];
    let geo = { D: 0, bpx: 0 }, renderedD = 0;

    // ── geometry: sizes live in CSS custom properties, set from here ──
    function layout() {
        const vw = window.innerWidth, vh = window.innerHeight;
        const horizon = Math.round(Math.min(Math.max(vh * 0.19, 112), 190));
        const D = Math.round(Math.min(Math.max(vw * 1.15, 720), 1800));
        const bpx = Math.round(Math.min(Math.max(D / 42, 18), 40));       // one block, on screen
        const dIntro = Math.min(Math.min(vw, vh) * 0.46, 430);
        const cy = vh * (vh < 560 ? 0.64 : 0.6);                           // planet centre in the intro
        geo = { D, bpx };
        const st = root.style;
        st.setProperty('--horizon', `${horizon}px`);
        st.setProperty('--D', `${D}px`);
        st.setProperty('--R', `${D / 2 - 2 * bpx}px`);
        st.setProperty('--b', `${bpx}px`);
        st.setProperty('--s', (dIntro / D).toFixed(4));
        st.setProperty('--ty', `${Math.round(cy - (vh - horizon + D / 2))}px`);
        if (!renderedD || Math.abs(D - renderedD) / renderedD > 0.3) requestAnimationFrame(paintPlanet);
    }

    // ── the planet: painted once, pixel by pixel, in polar "voxel" rings ──
    const hash = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

    // texture lookup for the painter: 16×16 RGBA from js/blocks.js (flat colours as a fallback)
    const FALLBACK = { water: [63, 118, 228], sand: [227, 208, 138], cobble: [140, 140, 140], dirt: [139, 94, 60] };
    function texLookup() {
        const cache = new Map();
        return name => {
            if (!cache.has(name)) {
                let px = null;
                try { if (window.AppBlocks) px = window.AppBlocks.pixels(name); } catch (e) { px = null; }
                cache.set(name, px);
            }
            return cache.get(name);
        };
    }
    const FLOWER = [[245, 199, 46], [224, 54, 44], [255, 255, 255], [155, 93, 229]];

    function paintPlanet() {
        renderedD = geo.D;
        const N = Math.min(geo.D, 1400);
        const B = geo.bpx * (N / geo.D);           // block size in canvas px
        canvas.width = canvas.height = N;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const tex = texLookup();
        const img = ctx.createImageData(N, N), d = img.data;
        const c = N / 2, Rc = c - 2 * B, TAU = Math.PI * 2, POLAR = 7, BIOME_RINGS = 3;
        const sectorsCache = new Map();
        const sectors = ring => {
            if (!sectorsCache.has(ring)) {
                const rr = Math.max(Rc - (Math.max(ring, 0) + 0.5) * B, B);
                sectorsCache.set(ring, Math.max(8, Math.round((TAU * rr) / B / 8) * 8));
            }
            return sectorsCache.get(ring);
        };
        const ns0 = sectors(0);
        for (let y = 0; y < N; y++) {
            const dy = y + 0.5 - c;
            for (let x = 0; x < N; x++) {
                const dx = x + 0.5 - c;
                const r = Math.sqrt(dx * dx + dy * dy);
                if (r > c) continue;
                const depth = (Rc - r) / B;
                const ring = Math.floor(depth);
                if (ring < -2) continue;
                // near the surface blocks follow the curve (rings); deeper they are a plain square grid
                let bx, by, k, h, tx, ty, name = null;
                if (ring < POLAR) {
                    const ns = ring < 0 ? ns0 : sectors(ring);
                    const t = (Math.atan2(dy, dx) / TAU + 1.25) % 1;   // 0 = top, clockwise
                    const sf = t * ns, sec = Math.floor(sf);
                    const rr = Rc - (ring + 0.5) * B, ta = ((sec + 0.5) / ns) * TAU;
                    bx = rr * Math.sin(ta); by = -rr * Math.cos(ta);
                    h = hash(sec, ring + 3);
                    const fr = depth - ring, fs = sf - sec;
                    tx = Math.min(15, Math.floor(fs * 16)); ty = Math.min(15, Math.floor(fr * 16));
                    k = fr < 0.08 ? 1.1 : fr > 0.92 ? 0.82 : 1;
                    if (fs > 0.94) k *= 0.86;
                    if (ring <= BIOME_RINGS) {
                        // which location's biome: by angle, with a ragged border between neighbours
                        const s0 = Math.floor(t * ns0);
                        const bi = LOCS[((Math.round(t * LOCS.length + (hash(s0, 50) - 0.5) * 0.45) % LOCS.length) + LOCS.length) % LOCS.length].biome;
                        const raisedHere = hash(s0, 7) < bi.raise;
                        if (ring < 0) {
                            if (!raisedHere || (ring === -2 && hash(s0, 11) >= bi.stack)) continue;
                            name = bi.raised[Math.floor(hash(s0, 13) * bi.raised.length)];
                        } else if (ring === 0) {
                            name = raisedHere ? bi.under : bi.top[Math.floor(hash(s0, 17) * bi.top.length)];
                        } else {
                            name = bi.ground[Math.floor(h * bi.ground.length)];
                        }
                    }
                } else {
                    const gx = Math.floor(dx / B), gy = Math.floor(dy / B);
                    bx = (gx + 0.5) * B; by = (gy + 0.5) * B;
                    h = hash(gx + 97, gy + 31);
                    const fx = dx / B - gx, fy = dy / B - gy;
                    tx = Math.min(15, Math.floor(fx * 16)); ty = Math.min(15, Math.floor(fy * 16));
                    k = fy < 0.08 || fx < 0.08 ? 1.08 : fy > 0.92 || fx > 0.92 ? 0.84 : 1;
                }
                let col = null;
                if (!name) {
                    // inner land: grass with a winding river, a cobbled path and flowers
                    const u = bx / Rc, v = by / Rc;
                    const dr = Math.abs(v - (0.2 * Math.sin(u * 4.2 + 0.6) + 0.1));
                    const dp = Math.abs(u - (0.18 * Math.sin(v * 3.6) - 0.32));
                    if (dr < 0.07) name = 'water';
                    else if (dr < 0.1) name = 'sand';
                    else if (dp < 0.035 && v < 0.05) name = 'cobble';
                    else {
                        name = 'grass';
                        if (h > 0.965 && tx > 5 && tx < 10 && ty > 5 && ty < 10) col = FLOWER[Math.floor(hash(h * 99, 3) * FLOWER.length)];
                        if (Math.sin(u * 5.1 + 1.3) * Math.sin(v * 4.3 - 0.7) > 0.45) k *= 0.9;
                    }
                }
                k *= 0.95 + h * 0.1;
                const o = (y * N + x) * 4;
                if (!col) {
                    const px = tex(name);
                    if (px) { const i = (ty * 16 + tx) * 4; col = [px[i], px[i + 1], px[i + 2]]; }
                    else col = FALLBACK[name] || [93, 169, 58];
                }
                d[o] = Math.min(255, col[0] * k); d[o + 1] = Math.min(255, col[1] * k); d[o + 2] = Math.min(255, col[2] * k); d[o + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
        planet.classList.add('is-painted');
    }

    // signs for each location + trees between them, all riding on the surface
    function buildPins() {
        const pins = document.getElementById('planet-pins');
        const frag = document.createDocumentFragment();
        const arm = (deg, child) => {
            const a = document.createElement('span');
            a.className = 'pin-arm';
            a.style.setProperty('--a', `${deg}deg`);
            a.appendChild(child);
            frag.appendChild(a);
        };
        LOCS.forEach((loc, i) => {
            const sign = document.createElement('span');
            sign.className = 'pin pin--sign';
            sign.innerHTML = `<span class="sign-board"><b>${i + 1}</b>${loc.name}</span><span class="sign-post"></span>`;
            arm(i * STEP, sign);
            const extra = i === 1 ? [-17, -11, 11, 17] : i === 0 ? [-14, 14] : [];
            [22.5, 22.5 + (hash(i, 1) > 0.5 ? 9 : -9), ...extra].forEach((off, k) => {
                if (k === 1 && hash(i, 2) < 0.45) return;
                if (k < 2 && [2, 5, 6, 7].includes(i) && [2, 5, 6, 7].includes((i + 1) % 8)) return; // no trees between stone / gem / sand / snow lands
                const tree = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                tree.setAttribute('class', `pin pin--tree${k % 2 ? ' pin--small' : ''}`);
                tree.innerHTML = '<use href="#px-tree"/>';
                arm(i * STEP + off + (hash(i, 5) - 0.5) * 4, tree);
            });
        });
        pins.appendChild(frag);
    }

    // ── inside the world: a side view you walk through by scrolling ──────────
    // each region's ground (rows from the top) and what stands on it
    const GROUND = [
        { top: 'grassSide', mid: 'dirt', deep: 'stone', ores: ['oreCoal', 'oreLapis'], deco: 'meadow' },
        { top: 'grassSide', mid: 'dirt', deep: 'stone', ores: ['oreCoal'], deco: 'forest' },
        { top: 'stone', mid: 'cobble', deep: 'stone', ores: ['oreCoal', 'oreGold'], deco: 'mountain' },
        { top: 'grassSide', mid: 'dirt', deep: 'stone', ores: ['oreCoal', 'oreRedstone'], deco: 'library' },
        { top: 'grassSide', mid: 'dirt', deep: 'stone', ores: ['oreLapis', 'oreCoal'], deco: 'tower' },
        { top: 'stone', mid: 'stone', deep: 'obsidian', ores: ['oreDiamond', 'oreEmerald', 'oreRedstone', 'oreLapis'], deco: 'gems' },
        { top: 'sand', mid: 'sand', deep: 'stone', ores: ['oreGold', 'oreGold'], deco: 'desert' },
        { top: 'snowSide', mid: 'dirt', deep: 'stone', ores: ['oreLapis', 'oreDiamond'], deco: 'snow' }
    ];

    // builds made of blocks: [x, y, texture] in blocks from an anchor (y = rows above the ground)
    const col = (x, h, tex, top) => Array.from({ length: h }, (_, y) => [x, y, y === h - 1 && top ? top : tex]);
    const row = (x0, x1, y, tex) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y, tex]);
    const DECO = {
        meadow: [{ at: 38, blocks: [...row(0, 1, 0, 'grassSide'), [1, 1, 'grassSide']] }, { at: 72, tree: 1 }, { at: 86, tree: 0 }],
        forest: [{ at: 14, tree: 1 }, { at: 30, tree: 0 }, { at: 47, tree: 1 }, { at: 63, tree: 1 }, { at: 79, tree: 0 }, { at: 92, tree: 1 },
                 { at: 55, blocks: [...row(0, 2, 0, 'leaves'), [1, 1, 'leaves']] }],
        mountain: [{ at: 50, blocks: [...col(0, 1, 'cobble', 'stone'), ...col(1, 2, 'cobble', 'stone'), ...col(2, 3, 'mossy', 'stone'), ...col(3, 4, 'cobble', 'stone'),
                   ...col(4, 3, 'stone'), ...col(5, 2, 'cobble'), ...col(6, 1, 'mossy'), [3, 2, 'oreGold']] }, { at: 20, blocks: [[0, 0, 'cobble'], [1, 0, 'stone']] }],
        library: [{ at: 56, blocks: [...col(0, 3, 'log'), ...col(4, 3, 'log'), [1, 0, 'bookshelf'], [2, 0, 'plank'], [3, 0, 'bookshelf'], [1, 1, 'bookshelf'], [2, 1, 'glass'],
                   [3, 1, 'bookshelf'], ...row(1, 3, 2, 'plank'), ...row(-1, 5, 3, 'brick'), ...row(0, 4, 4, 'brick'), ...row(1, 3, 5, 'brick')] }, { at: 84, tree: 0 }],
        tower: [{ at: 52, blocks: [...col(0, 5, 'brick'), ...col(3, 5, 'brick'), [1, 0, 'brick'], [2, 0, 'brick'], [1, 1, 'glass'], [2, 1, 'glass'], [1, 2, 'brick'], [2, 2, 'brick'],
                 [1, 3, 'glass'], [2, 3, 'glass'], [1, 4, 'brick'], [2, 4, 'brick'], [0, 5, 'stone'], [3, 5, 'stone']] }, { at: 26, tree: 0 }],
        gems: [{ at: 30, blocks: [...col(0, 2, 'amethyst'), [1, 0, 'amethyst']] }, { at: 55, blocks: [[0, 0, 'obsidian'], [1, 0, 'diamondBlock'], [1, 1, 'emeraldBlock'], [2, 0, 'obsidian']] },
               { at: 80, blocks: [...col(0, 3, 'amethyst'), [1, 0, 'redstoneBlock']] }],
        desert: [{ at: 24, blocks: col(0, 3, 'leaves') }, { at: 52, blocks: [...row(0, 4, 0, 'sand'), ...row(1, 3, 1, 'goldBlock'), [2, 2, 'goldBlock']] }, { at: 82, blocks: col(0, 2, 'leaves') }],
        snow: [{ at: 26, blocks: col(0, 3, 'ice') }, { at: 31, blocks: col(0, 2, 'ice') }, { at: 56, blocks: [[0, 0, 'snow'], [1, 0, 'snow'], [3, 0, 'snow'], [4, 0, 'snow'], ...row(0, 4, 1, 'snow'), ...row(1, 3, 2, 'snow')] },
               { at: 84, tree: 1, snowy: true }]
    };

    function blockEl(tex, x, y, anchor) {
        const b = document.createElement('span');
        b.className = 'gblock';
        b.style.cssText = `--t: var(--tex-${tex.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}); left: calc(${anchor}% + var(--gb) * ${x}); bottom: calc(100% + var(--gb) * ${y});`;
        return b;
    }

    function buildTerrain() {
        const terrain = document.createElement('div');
        terrain.className = 'terrain';
        LOCS.forEach((loc, i) => {
            const g = GROUND[i];
            const zone = document.createElement('div');
            zone.className = 'zone';
            const v = n => `var(--tex-${n.replace(/[A-Z]/g, m => '-' + m.toLowerCase())})`;
            zone.style.cssText = `--top: ${v(g.top)}; --mid: ${v(g.mid)}; --deep: ${v(g.deep)};`;
            // ores in the rock
            for (let k = 0; k < 5; k++) {
                const o = document.createElement('span');
                o.className = 'gblock gblock--in';
                o.style.cssText = `--t: ${v(g.ores[k % g.ores.length])}; left: ${(6 + hash(i, k) * 88).toFixed(1)}%; top: calc(var(--gb) * ${3 + Math.floor(hash(k, i + 9) * 2)});`;
                zone.appendChild(o);
            }
            // the region's sign
            const sign = document.createElement('span');
            sign.className = 'zone-sign';
            sign.innerHTML = `<span class="sign-board"><b>${i + 1}</b>${loc.name}</span><span class="sign-post"></span>`;
            zone.appendChild(sign);
            DECO[g.deco].forEach(d => {
                if (d.blocks) d.blocks.forEach(([x, y, tex]) => zone.appendChild(blockEl(tex, x, y, d.at)));
                if (d.tree !== undefined) {
                    const t = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                    t.setAttribute('class', `zone-tree${d.tree ? '' : ' zone-tree--small'}${d.snowy ? ' zone-tree--snowy' : ''}`);
                    t.style.left = `${d.at}%`;
                    t.innerHTML = '<use href="#px-tree"/>';
                    zone.appendChild(t);
                }
            });
            terrain.appendChild(zone);
        });
        const wrap = document.createElement('div');
        wrap.className = 'world-ground';
        wrap.setAttribute('aria-hidden', 'true');
        wrap.appendChild(terrain);
        return { wrap, terrain };
    }

    // far mountains and near hills: one tile painted once, repeated sideways
    function hillsTile({ w, h, body, top, dark, seed, step, min, max, trees }) {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        const cols = Math.ceil(w / step);
        let y = (min + max) / 2;
        const heights = [];
        for (let i = 0; i < cols; i++) {
            const n = hash(i, seed);
            y += (n - 0.5) * step * 1.6;
            y = Math.max(min, Math.min(max, y));
            heights.push(Math.round(y / step) * step);
        }
        // make the tile wrap seamlessly
        for (let i = 0; i < 4; i++) heights[cols - 1 - i] = Math.round((heights[cols - 1 - i] * (i + 1) + heights[0] * (4 - i)) / 5 / step) * step;
        heights.forEach((hh, i) => {
            ctx.fillStyle = body; ctx.fillRect(i * step, h - hh, step, hh);
            ctx.fillStyle = top; ctx.fillRect(i * step, h - hh, step, Math.max(4, step / 3));
            if (dark && hash(i, seed + 3) > 0.6) { ctx.fillStyle = dark; ctx.fillRect(i * step, h - hh + step, step, step); }
            if (trees && hash(i, seed + 7) > 0.78) {
                ctx.fillStyle = trees;
                ctx.fillRect(i * step - step / 2, h - hh - step * 2, step * 2, step * 1.4);
                ctx.fillRect(i * step + step / 4, h - hh - step * 0.7, step / 2, step * 0.8);
            }
        });
        return c.toDataURL('image/png');
    }

    // ── the chase: an original blocky zombie after a farmer ──
    // pixel art: [x, y, w, h, colour] per rect
    const rects = list => list.map(([x, y, w, h, f]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`).join('');
    const g = (cls, list) => `<g class="${cls}">${rects(list)}</g>`;

    // a farmer in a straw hat and denim overalls, running scared (faces right)
    const FARMER = `<svg class="actor-svg" viewBox="0 0 16 32" shape-rendering="crispEdges">
        ${g('arm-b', [[6, 12, 2, 7, '#D6D0C2'], [6, 19, 2, 2, '#C98F62']])}
        ${g('leg-b', [[6, 22, 2, 7, '#2F5590'], [6, 29, 3, 2, '#3E2716']])}
        ${rects([
            [5, 12, 6, 10, '#F4F1E8'], [5, 12, 1, 10, '#D6D0C2'],
            [6, 12, 1, 3, '#3F6FB5'], [10, 12, 1, 3, '#3F6FB5'], [6, 15, 5, 4, '#3F6FB5'], [10, 15, 1, 1, '#F5C72E'], [7, 17, 3, 1, '#2F5590'],
            [5, 19, 6, 3, '#3F6FB5'], [5, 19, 1, 3, '#2F5590']
        ])}
        <g class="head">${rects([
            [4, 4, 8, 8, '#E8B48A'], [4, 4, 8, 1, '#C98F62'], [4, 4, 1, 8, '#C98F62'], [5, 11, 7, 1, '#D9A178'],
            [4, 5, 2, 3, '#5A3A22'], [6, 7, 1, 2, '#D49A70'],
            [9, 6, 2, 1, '#5A3A22'], [9, 7, 2, 1, '#FFFFFF'], [10, 7, 1, 1, '#1B1B1B'],
            [12, 8, 1, 2, '#D49A70'], [9, 9, 1, 1, '#E58A7A'], [10, 10, 1, 1, '#5A2A1A'],
            [5, 0, 6, 3, '#E9C46A'], [6, 0, 4, 1, '#F6DC8E'], [5, 2, 6, 1, '#B5482F'], [2, 3, 12, 1, '#D9B04A'], [2, 3, 1, 1, '#B08A35'], [13, 3, 1, 1, '#B08A35']
        ])}<rect class="sweat" x="13" y="5" width="1" height="2" fill="#8FD3FF"/></g>
        ${g('leg-a', [[8, 22, 2, 7, '#3F6FB5'], [8, 29, 3, 2, '#5A3A22'], [8, 29, 3, 1, '#6E4A2E']])}
        ${g('arm-a', [[8, 12, 2, 7, '#FFFFFF'], [9, 12, 1, 7, '#E6E1D4'], [8, 19, 2, 2, '#E8B48A']])}
    </svg>`;

    // a shambling zombie in a torn shirt, arms out in front (faces right)
    const ZOMBIE = `<svg class="actor-svg" viewBox="0 0 22 32" shape-rendering="crispEdges">
        ${g('reach reach-b', [[8, 11, 6, 2, '#5E3A6E'], [14, 11, 5, 2, '#557F44'], [19, 11, 1, 1, '#3F6232']])}
        ${g('leg-b', [[6, 22, 2, 7, '#383842'], [6, 29, 3, 2, '#1E1E22']])}
        ${rects([
            [5, 10, 6, 10, '#7A4B8C'], [5, 10, 1, 10, '#5E3A6E'], [7, 15, 2, 2, '#6E9E5A'], [8, 16, 1, 1, '#557F44'],
            [5, 19, 1, 1, '#6E9E5A'], [7, 19, 1, 1, '#6E9E5A'], [9, 19, 1, 1, '#6E9E5A'],
            [5, 20, 6, 2, '#4A4A55'], [5, 20, 1, 2, '#383842']
        ])}
        <g class="head">${rects([
            [4, 2, 8, 8, '#6E9E5A'], [4, 2, 1, 8, '#557F44'], [11, 3, 1, 1, '#8DBA74'],
            [4, 1, 8, 2, '#2B2A26'], [5, 0, 1, 1, '#2B2A26'], [8, 0, 2, 1, '#2B2A26'], [4, 3, 2, 3, '#2B2A26'],
            [9, 5, 2, 2, '#1F2A1A'], [10, 5, 1, 1, '#C8E84A'], [12, 6, 1, 1, '#557F44'],
            [7, 4, 1, 3, '#3F6232'], [6, 7, 2, 1, '#557F44'],
            [9, 8, 3, 1, '#2A1A12'], [10, 8, 1, 1, '#E8E0C8'], [5, 9, 7, 1, '#557F44']
        ])}</g>
        ${g('leg-a', [[8, 22, 2, 7, '#4A4A55'], [8, 25, 2, 1, '#5A5A66'], [8, 29, 3, 2, '#2B2B30']])}
        ${g('reach reach-a', [[8, 13, 5, 2, '#7A4B8C'], [13, 13, 6, 2, '#6E9E5A'], [19, 13, 1, 1, '#557F44'], [19, 14, 1, 1, '#557F44'], [15, 14, 2, 1, '#557F44']])}
    </svg>`;

    // ── little monsters in some regions: bonk them for XP ──
    const MOBS = {
        bug: { zone: 2, at: 70, label: 'Squash the bug', loot: 'Bug squashed! +50 XP · debugging is my side quest', svg: `<svg viewBox="0 0 14 8" shape-rendering="crispEdges">${rects([
            [2, 1, 9, 5, '#3B2230'], [3, 0, 7, 1, '#3B2230'], [3, 1, 3, 2, '#C0392B'], [7, 1, 3, 2, '#C0392B'], [4, 3, 1, 1, '#1B1B1B'], [8, 2, 1, 1, '#1B1B1B'],
            [6, 1, 1, 5, '#1B1B1B'], [11, 2, 3, 3, '#1B1B1B'], [12, 3, 1, 1, '#F5F5F5'], [13, 1, 1, 1, '#1B1B1B'],
            [2, 6, 1, 2, '#1B1B1B'], [5, 6, 1, 2, '#1B1B1B'], [8, 6, 1, 2, '#1B1B1B'], [10, 6, 1, 2, '#1B1B1B']])}</svg>` },
        bat: { zone: 4, at: 74, label: 'Shoo the bat', loot: 'Bat shooed! +50 XP · night-owl coder', svg: `<svg viewBox="0 0 16 8" shape-rendering="crispEdges">
            ${g('wing wing-l', [[0, 2, 6, 2, '#4A3566'], [1, 4, 2, 1, '#4A3566'], [4, 4, 2, 1, '#4A3566'], [0, 1, 1, 1, '#4A3566']])}
            ${g('wing wing-r', [[10, 2, 6, 2, '#4A3566'], [13, 4, 2, 1, '#4A3566'], [10, 4, 2, 1, '#4A3566'], [15, 1, 1, 1, '#4A3566']])}
            ${rects([[6, 1, 4, 5, '#2E2240'], [6, 0, 1, 1, '#2E2240'], [9, 0, 1, 1, '#2E2240'], [7, 2, 1, 1, '#FFD84A'], [9, 2, 1, 1, '#FFD84A'], [7, 4, 2, 1, '#F5F5F5']])}</svg>` },
        slime: { zone: 5, at: 40, label: 'Bounce the slime', loot: 'Slime bounced! +50 XP · clean, reusable code', svg: `<svg viewBox="0 0 12 11" shape-rendering="crispEdges">${rects([
            [0, 1, 12, 10, '#5FC24A'], [1, 0, 10, 1, '#5FC24A'], [0, 1, 12, 1, '#8BE06A'], [10, 2, 2, 9, '#3E9A32'], [0, 10, 12, 1, '#3E9A32'],
            [3, 3, 6, 6, '#3E9A32'], [3, 4, 1, 2, '#1B1B1B'], [7, 4, 1, 2, '#1B1B1B'], [5, 7, 2, 1, '#1B1B1B'], [1, 2, 1, 2, '#C9F5B0']])}</svg>` }
    };

    function buildMobs(terrain) {
        Object.entries(MOBS).forEach(([kind, m]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `mob mob--${kind}`;
            b.style.left = `${m.at}%`;
            b.setAttribute('aria-label', m.label);
            b.innerHTML = m.svg;
            b.addEventListener('click', () => {
                if (b.classList.contains('is-down')) return;
                b.classList.add('is-down');
                const r = b.getBoundingClientRect();
                if (window.AppFX) { window.AppFX.burst(r.left + r.width / 2, r.top + r.height / 2, 12); window.AppFX.toast(m.loot); }
                gainXp(50);
                setTimeout(() => b.classList.remove('is-down'), 5000);
            });
            terrain.children[m.zone].appendChild(b);
        });
    }

    // ── XP: exploring and bonking monsters fill the bar above the hotbar ──
    let xp = 0, xpBar, xpLv;
    const seen = new Set();
    function gainXp(n) {
        xp += n;
        if (!xpBar) return;
        const lv = Math.floor(xp / 100);
        if (String(lv) !== xpLv.textContent) {
            xpLv.textContent = lv;
            xpLv.classList.remove('is-up');
            requestAnimationFrame(() => xpLv.classList.add('is-up'));
        }
        xpBar.style.setProperty('--xp', (xp % 100) / 100);
    }

    function buildChase() {
        const chase = document.createElement('div');
        chase.className = 'chase';
        chase.innerHTML = `
            <div class="chase-run">
                <button type="button" class="actor actor--zombie" aria-label="Bonk the zombie">
                    <span class="bubble bubble--grr" aria-hidden="true">Grrr…</span>${ZOMBIE}
                </button>
                <div class="actor actor--farmer" aria-hidden="true">
                    <span class="bubble bubble--help">Help!</span><span class="bubble bubble--thanks">Thanks, hero!</span>
                    <span class="farmer-face">${FARMER}</span>
                </div>
            </div>`;
        const zombie = chase.querySelector('.actor--zombie');
        zombie.addEventListener('click', e => {
            if (chase.classList.contains('is-saved')) return;
            chase.classList.add('is-saved');
            const r = zombie.getBoundingClientRect();
            if (window.AppFX) { window.AppFX.burst(r.left + r.width / 2, r.top + r.height / 2, 16); window.AppFX.toast('Farmer saved! +100 XP'); }
            gainXp(100);
            e.stopPropagation();
            setTimeout(() => chase.classList.remove('is-saved'), 3200);
        });
        return chase;
    }

    // ── HUD: one slot per region ──
    function buildHud() {
        const list = document.getElementById('hud-slots');
        hudLabel = document.getElementById('hud-label');
        LOCS.forEach((loc, i) => {
            const li = document.createElement('li');
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'hud-slot';
            b.setAttribute('aria-label', `${i + 1}. ${loc.name}`);
            b.innerHTML = `<span class="block-icon hud-block" data-block="${loc.block}" aria-hidden="true"></span><span class="hud-num" aria-hidden="true">${i + 1}</span>`;
            b.addEventListener('click', () => go(i));
            li.appendChild(b);
            list.appendChild(li);
            slots.push(b);
        });
        document.querySelectorAll('.hud-arrow').forEach(b => b.addEventListener('click', () => go(cur + Number(b.dataset.step))));
    }

    function markUi() {
        slots.forEach((b, i) => (i === cur ? b.setAttribute('aria-current', 'location') : b.removeAttribute('aria-current')));
        hudLabel.textContent = `${cur + 1} of ${LOCS.length}: ${LOCS[cur].name}`;
        menuLinks.forEach(a => (a.getAttribute('href') === `#${LOCS[cur].id}` ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    }

    const indexOf = id => LOCS.findIndex(l => l.id === id);

    // ── walking: page scroll (one screen height per region) moves the world sideways ──
    // Moving is done by CSS scroll-driven animations; this only keeps track of
    // where you are (and moves things itself in browsers without them).
    const nativeScroll = window.CSS && CSS.supports('(animation-timeline: scroll()) and (animation-range: entry)');
    let track, terrain, ticking = false;

    function update() {
        ticking = false;
        const vh = window.innerHeight;
        const last = LOCS.length - 1;
        const y = window.scrollY;
        if (!nativeScroll) {
            const p = Math.min(1, Math.max(0, y / (last * vh)));
            const x = `translateX(${-p * last * window.innerWidth}px)`;
            track.style.transform = x;
            terrain.style.transform = x;
        }
        const i = Math.min(last, Math.max(0, Math.round(y / vh)));
        if (i !== cur) {
            cur = i;
            if (!seen.has(i)) { seen.add(i); if (seen.size > 1) gainXp(25); }
            markUi();
            history.replaceState(null, '', `#${LOCS[cur].id}`);
        }
    }
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

    function go(target, { focus = false, instant = false } = {}) {
        if (phase !== 'explore') return;
        const i = Math.min(LOCS.length - 1, Math.max(0, target));
        window.scrollTo({ top: i * window.innerHeight, behavior: instant || reduce ? 'instant' : 'smooth' });
        if (focus) sections[i].focus({ preventScroll: true });
    }

    // ── intro → dive into the planet → standing inside the world ──
    function start() {
        if (phase !== 'intro') return;
        phase = 'zoom';
        const hashIdx = Math.max(0, indexOf(location.hash.slice(1)));
        if (idleAnim) idleAnim.pause();
        spin.style.transitionDuration = reduce ? '0s' : '1.4s';
        spin.style.rotate = `${reduce ? 0 : -200}deg`;
        root.dataset.phase = 'zoom';

        setTimeout(() => {
            phase = 'explore';
            root.dataset.phase = 'explore';
            root.classList.add('is-ready');
            cur = -1;
            // wait a frame so the page has its scroll height before walking to a deep link
            requestAnimationFrame(() => {
                go(hashIdx, { instant: true });
                update();
                if (slots[cur]) slots[cur].focus({ preventScroll: true });
            });
            // the planet is done: stop drawing it
            setTimeout(() => { planet.style.display = 'none'; if (idleAnim) idleAnim.cancel(); }, 900);
        }, reduce ? 0 : 950);
    }

    // ── input: keys and in-page links ──
    function isTyping(el) {
        return el instanceof Element && !!el.closest('input, textarea, select, [contenteditable="true"], .carousel-track, .gallery-track');
    }

    function initInput() {
        document.addEventListener('keydown', e => {
            if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
            if (phase === 'intro') {
                if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); start(); }
                return;
            }
            if (phase !== 'explore' || isTyping(e.target)) return;
            if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1, { focus: true }); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1, { focus: true }); }
            else if (/^[1-8]$/.test(e.key)) go(Number(e.key) - 1, { focus: true });
        });
        planet.addEventListener('click', () => { if (phase === 'intro') start(); });

        // links to a section (#about, #projects, …) walk there
        document.addEventListener('click', e => {
            const a = e.target instanceof Element && e.target.closest('a[href^="#"]');
            if (!a || a.closest('dialog')) return;
            const i = indexOf(a.getAttribute('href').slice(1));
            if (i < 0) return;
            e.preventDefault();
            go(i);
        });

        window.addEventListener('scroll', onScroll, { passive: true });
        let t;
        window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { layout(); if (phase === 'explore') update(); }, 150); }, { passive: true });
    }

    function init() {
        planet = document.getElementById('planet');
        spin = document.getElementById('planet-spin');
        idle = document.getElementById('planet-idle');
        canvas = document.getElementById('planet-ground');
        track = document.querySelector('main.page');
        sections = LOCS.map(l => document.getElementById(l.id));
        if (!planet || !track || !root.dataset.phase || sections.some(s => !s)) { delete root.dataset.phase; return; }
        on = true;

        root.style.setProperty('--last', LOCS.length - 1);
        menuLinks = [...document.querySelectorAll('.site-menu-nav a[href^="#"]')];
        sections.forEach(s => s.setAttribute('tabindex', '-1'));

        // the world: background hills, ground, the chase, one scroll step per region
        const far = document.createElement('div');
        far.className = 'world-layer bg-far';
        far.style.backgroundImage = `url(${hillsTile({ w: 1200, h: 320, body: '#9DB8D9', top: '#B9CEE8', seed: 3, step: 24, min: 90, max: 300 })})`;
        const mid = document.createElement('div');
        mid.className = 'world-layer bg-mid';
        mid.style.backgroundImage = `url(${hillsTile({ w: 1400, h: 260, body: '#4E8A3A', top: '#6CB847', dark: '#3F7D27', trees: '#2F6E1C', seed: 11, step: 32, min: 40, max: 200 })})`;
        const ground = buildTerrain();
        terrain = ground.terrain;
        const steps = document.createElement('div');
        steps.className = 'world-steps';
        steps.setAttribute('aria-hidden', 'true');
        LOCS.forEach(() => steps.appendChild(document.createElement('div')));
        far.setAttribute('aria-hidden', 'true');
        mid.setAttribute('aria-hidden', 'true');
        track.before(far, mid, ground.wrap);
        track.after(buildChase());
        buildMobs(terrain);
        xpBar = document.getElementById('hud-xp');
        xpLv = document.getElementById('hud-lv');
        document.body.appendChild(steps);

        layout();
        buildPins();
        buildHud();
        if (window.AppBlocks) window.AppBlocks.apply(document.getElementById('hud'));
        markUi();
        initInput();
        document.getElementById('intro-start').addEventListener('click', start);
        if (!reduce) idleAnim = idle.animate([{ rotate: '0deg' }, { rotate: '-360deg' }], { duration: 90000, iterations: Infinity });
    }

    return {
        init,
        isOn: () => on,
        goTo: id => { const i = indexOf(id); if (i < 0) return; if (phase === 'intro') { history.replaceState(null, '', `#${id}`); start(); } else go(i, { focus: true }); },
        start
    };
})();
