/**
 * PORTFOLIO — BLOCK LIBRARY
 * Evreki Wan Refanja
 *
 * Own 16×16 pixel textures for many block materials (earth, stone, wood,
 * building, ores, gem blocks, ice, crystal…), drawn from code with a seeded
 * random generator, so nothing is downloaded and they look the same every visit.
 *
 *  - pixels(name)  raw RGBA, used to paint the planet (js/world.js)
 *  - CSS vars      --tex-<name>: url(…) for backgrounds (panel heads, placed blocks)
 *  - cube(name)    a small isometric block picture; any element with
 *                  data-block="<name>" gets it as its background
 */

'use strict';

window.AppBlocks = (function () {
    const S = 16;
    const seeded = seed => { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
    const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
    const noise = (r, base, shades, dens = 0.45) => Array.from({ length: S * S }, () => (r() < dens ? pick(r, shades) : base));
    const at = (a, x, y, c) => { if (x >= 0 && x < S && y >= 0 && y < S) a[y * S + x] = c; };

    function ore(r, c, hi, dk) {
        const a = P.stone(r);
        for (let k = 0; k < 4; k++) {
            const x = 1 + Math.floor(r() * 13), y = 1 + Math.floor(r() * 13);
            [[0, 0, c], [1, 0, c], [0, 1, dk], [1, 1, c], [-1, 1, c], [0, -1, hi]].forEach(([dx, dy, col]) => { if (r() < 0.85) at(a, x + dx, y + dy, col); });
        }
        return a;
    }
    function gemBlock(r, base, hi, dk, spark) {
        const a = noise(r, base, [hi, dk], 0.16);
        for (let i = 0; i < S; i++) { at(a, i, 0, hi); at(a, 0, i, hi); at(a, i, 15, dk); at(a, 15, i, dk); }
        for (let i = 2; i < 14; i++) { at(a, i, 2, hi); at(a, 2, i, hi); at(a, i, 13, dk); at(a, 13, i, dk); }
        at(a, 4, 4, spark); at(a, 5, 4, spark); at(a, 4, 5, spark);
        return a;
    }
    function cells(r, shades, mortar, n = 9) {
        const pts = Array.from({ length: n }, () => [r() * S, r() * S, pick(r, shades)]);
        const a = [];
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
            let d1 = 1e9, d2 = 1e9, col = shades[0];
            pts.forEach(([px, py, c]) => {
                for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
                    const d = Math.hypot(x + 0.5 - px - ox, y + 0.5 - py - oy);
                    if (d < d1) { d2 = d1; d1 = d; col = c; } else if (d < d2) d2 = d;
                }
            });
            a.push(d2 - d1 < 1.1 ? mortar : (r() < 0.2 ? shades[Math.floor(r() * shades.length)] : col));
        }
        return a;
    }
    function topped(r, under, tops, dark) {
        const a = under(r);
        for (let x = 0; x < S; x++) {
            const depth = 3 + (r() < 0.5 ? 1 : 0) + (r() < 0.25 ? 1 : 0);
            for (let y = 0; y < depth; y++) at(a, x, y, pick(r, tops));
            if (dark && r() < 0.4) at(a, x, depth, dark);
        }
        return a;
    }

    // ── the materials ──
    const P = {
        grass: r => noise(r, '#5DA93A', ['#4E9A2F', '#6CB847', '#79C452', '#468C2A']),
        dirt: r => noise(r, '#8B5E3C', ['#7A5034', '#9C6B46', '#6E472B', '#A87A52']),
        grassSide: r => topped(r, P.dirt, ['#5DA93A', '#6CB847', '#4E9A2F'], '#3F7D27'),
        stone: r => noise(r, '#8F8F8F', ['#7E7E7E', '#9C9C9C', '#858585', '#6F6F6F'], 0.5),
        cobble: r => cells(r, ['#9A9A9A', '#8A8A8A', '#7B7B7B', '#A9A9A9'], '#4F4F4F'),
        mossy: r => cells(r, ['#9A9A9A', '#6E8F4A', '#7B7B7B', '#5D7F3A'], '#4A4A3A'),
        sand: r => noise(r, '#E3D08A', ['#D6C27A', '#EBDA9C', '#CDB76E'], 0.4),
        snow: r => noise(r, '#F4F8FC', ['#E2EAF3', '#FFFFFF', '#D5E1EE'], 0.35),
        snowSide: r => topped(r, P.dirt, ['#F4F8FC', '#FFFFFF', '#E2EAF3'], '#C9D6E4'),
        ice: r => {
            const a = noise(r, '#9CC8F2', ['#8BBBEA', '#B3D6F7'], 0.3);
            for (let k = 0; k < 3; k++) { const x0 = Math.floor(r() * 12), y0 = Math.floor(r() * 12); for (let i = 0; i < 5; i++) at(a, x0 + i, y0 + i, '#E3F1FF'); }
            return a;
        },
        water: r => {
            const a = noise(r, '#3F76E4', ['#3A6FE0', '#4F86F0', '#335FCC'], 0.4);
            for (let y = 1; y < S; y += 5) { const x0 = Math.floor(r() * 10); for (let i = 0; i < 5; i++) at(a, x0 + i, y + (i % 2), '#7AA6F7'); }
            return a;
        },
        lava: r => {
            const a = noise(r, '#E85D04', ['#F48C06', '#DC2F02', '#FAA307'], 0.5);
            for (let y = 2; y < S; y += 5) { const x0 = Math.floor(r() * 10); for (let i = 0; i < 5; i++) at(a, x0 + i, y + (i % 2), '#FFD60A'); }
            for (let k = 0; k < 6; k++) at(a, Math.floor(r() * S), Math.floor(r() * S), '#9D0208');
            return a;
        },
        log: r => {
            const cols = Array.from({ length: S }, () => pick(r, ['#6E4A2C', '#5E3F25', '#7A5433']));
            const a = [];
            for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) a.push(x % 4 === 0 ? '#4A3220' : (r() < 0.12 ? '#8A6340' : cols[x]));
            return a;
        },
        logTop: r => {
            const a = [];
            for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
                const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
                a.push(d >= 7 ? '#5E3F25' : d < 1.5 ? '#8C6239' : Math.floor(d) % 2 ? '#B88B55' : '#A27445');
            }
            return a;
        },
        leaves: r => noise(r, '#3F8A27', ['#2F6E1C', '#4E9A2F', '#245A15', '#5DA93A', '#1E4A12'], 0.6),
        plank: r => {
            const tones = ['#B8874E', '#A97A43', '#BF9157', '#AF8048'];
            const a = [];
            for (let y = 0; y < S; y++) {
                const row = Math.floor(y / 4), seam = (row * 5 + 3) % S;
                for (let x = 0; x < S; x++) a.push(y % 4 === 3 || x === seam ? '#6E472B' : (r() < 0.18 ? '#C99A5A' : tones[row]));
            }
            return a;
        },
        brick: r => {
            const a = [];
            for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
                const row = Math.floor(y / 4), off = row % 2 ? 4 : 0;
                a.push(y % 4 === 3 || (x + off) % 8 === 0 ? '#BDB6AA' : pick(r, ['#A8452F', '#94392A', '#B9553B', '#A8452F']));
            }
            return a;
        },
        bookshelf: r => {
            const a = P.plank(r);
            const books = ['#A8452F', '#3A6FE0', '#3F8A27', '#C99A2E', '#7A4FA8', '#E8E0C8', '#2E8C86'];
            [[2, 7], [9, 14]].forEach(([y0, y1]) => {
                for (let x = 1; x < 15;) {
                    const w = r() < 0.6 ? 1 : 2, c = pick(r, books), top = y0 + (r() < 0.4 ? 1 : 0);
                    for (let xx = x; xx < Math.min(x + w, 15); xx++) for (let y = y0; y < y1; y++) at(a, xx, y, y < top ? '#3B2A14' : c);
                    x += w;
                }
            });
            return a;
        },
        glass: r => {
            const a = noise(r, '#CBE8F0', ['#BFE1EC', '#D8EFF5'], 0.25);
            for (let i = 0; i < S; i++) { at(a, i, 0, '#F2FBFF'); at(a, 0, i, '#F2FBFF'); at(a, i, 15, '#9FC9D6'); at(a, 15, i, '#9FC9D6'); }
            for (let i = 0; i < 4; i++) { at(a, 3 + i, 9 - i, '#FFFFFF'); at(a, 6 + i, 12 - i, '#FFFFFF'); }
            return a;
        },
        oreCoal: r => ore(r, '#2A2A2A', '#4A4A4A', '#141414'),
        oreGold: r => ore(r, '#F5C72E', '#FFF0A0', '#C7961B'),
        oreDiamond: r => ore(r, '#4FE0D6', '#B8FFF9', '#1E9C94'),
        oreEmerald: r => ore(r, '#3FBF4A', '#9DF0A0', '#1F7A28'),
        oreRedstone: r => ore(r, '#E0362C', '#FF8A80', '#8E1D16'),
        oreLapis: r => ore(r, '#3A6FE0', '#8FB2FF', '#22439A'),
        goldBlock: r => gemBlock(r, '#F5C72E', '#FFE27A', '#C7961B', '#FFFFFF'),
        diamondBlock: r => gemBlock(r, '#4FE0D6', '#A6FFF8', '#1E9C94', '#FFFFFF'),
        emeraldBlock: r => gemBlock(r, '#3FBF4A', '#86E58C', '#1F7A28', '#E6FFE8'),
        lapisBlock: r => gemBlock(r, '#3A6FE0', '#7FA4F5', '#22439A', '#DDE7FF'),
        redstoneBlock: r => gemBlock(r, '#D23A2C', '#F07A6C', '#8E1D16', '#FFD1CB'),
        obsidian: r => { const a = noise(r, '#1E1530', ['#2B1F45', '#140E22', '#3A2A5C'], 0.5); for (let k = 0; k < 6; k++) at(a, Math.floor(r() * S), Math.floor(r() * S), '#7A5CC0'); return a; },
        amethyst: r => noise(r, '#8E5BD0', ['#A578E0', '#7442B8', '#C3A0F0', '#5E3399'], 0.55)
    };

    // isometric pictures: [top face, side faces]
    const CUBES = {
        grass: ['grass', 'grassSide'], dirt: ['dirt', 'dirt'], stone: ['stone', 'stone'], cobble: ['cobble', 'cobble'],
        mossy: ['mossy', 'mossy'], sand: ['sand', 'sand'], snow: ['snow', 'snowSide'], ice: ['ice', 'ice'],
        log: ['logTop', 'log'], leaves: ['leaves', 'leaves'], plank: ['plank', 'plank'], brick: ['brick', 'brick'],
        bookshelf: ['plank', 'bookshelf'], glass: ['glass', 'glass'], obsidian: ['obsidian', 'obsidian'], amethyst: ['amethyst', 'amethyst'],
        oreCoal: ['oreCoal', 'oreCoal'], oreGold: ['oreGold', 'oreGold'], oreDiamond: ['oreDiamond', 'oreDiamond'],
        oreEmerald: ['oreEmerald', 'oreEmerald'], oreRedstone: ['oreRedstone', 'oreRedstone'], oreLapis: ['oreLapis', 'oreLapis'],
        goldBlock: ['goldBlock', 'goldBlock'], diamondBlock: ['diamondBlock', 'diamondBlock'], emeraldBlock: ['emeraldBlock', 'emeraldBlock'],
        lapisBlock: ['lapisBlock', 'lapisBlock'], redstoneBlock: ['redstoneBlock', 'redstoneBlock']
    };

    const texCache = new Map(), cubeCache = new Map();
    const kebab = s => s.replace(/[A-Z]/g, m => '-' + m.toLowerCase());

    function texture(name) {
        if (texCache.has(name)) return texCache.get(name);
        const seed = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 100000, 7);
        const cols = P[name](seeded(seed));
        const c = document.createElement('canvas');
        c.width = c.height = S;
        const ctx = c.getContext('2d');
        const img = ctx.createImageData(S, S);
        cols.forEach((hex, i) => {
            const n = parseInt(hex.slice(1), 16);
            img.data[i * 4] = n >> 16; img.data[i * 4 + 1] = (n >> 8) & 255; img.data[i * 4 + 2] = n & 255; img.data[i * 4 + 3] = 255;
        });
        ctx.putImageData(img, 0, 0);
        const t = { canvas: c, data: img.data };
        texCache.set(name, t);
        return t;
    }

    function cube(name, W = 96) {
        const key = `${name}@${W}`;
        if (cubeCache.has(key)) return cubeCache.get(key);
        const [topName, sideName] = CUBES[name] || CUBES.grass;
        const top = texture(topName).canvas, side = texture(sideName).canvas;
        const a = W / 2, h = Math.round(a * 1.12);
        const c = document.createElement('canvas');
        c.width = W; c.height = a + h + 2;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        const face = (m, tex, shade, pts) => {
            ctx.save();
            ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
            ctx.setTransform(...m); ctx.drawImage(tex, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0);
            if (shade) { ctx.fillStyle = `rgb(0 0 0 / ${shade})`; ctx.fillRect(0, 0, c.width, c.height); }
            ctx.restore();
        };
        const u = a / S;
        face([u, u / 2, -u, u / 2, a, 0], top, 0, [[a, 0], [W, a / 2], [a, a], [0, a / 2]]);
        face([u, u / 2, 0, h / S, 0, a / 2], side, 0.18, [[0, a / 2], [a, a], [a, a + h], [0, a / 2 + h]]);
        face([u, -u / 2, 0, h / S, a, a], side, 0.36, [[a, a], [W, a / 2], [W, a / 2 + h], [a, a + h]]);
        ctx.strokeStyle = 'rgb(27 27 27 / 0.9)';
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(a, 1); ctx.lineTo(W - 1, a / 2); ctx.lineTo(W - 1, a / 2 + h); ctx.lineTo(a, a + h); ctx.lineTo(1, a / 2 + h); ctx.lineTo(1, a / 2); ctx.closePath();
        ctx.moveTo(1, a / 2); ctx.lineTo(a, a); ctx.lineTo(W - 1, a / 2); ctx.moveTo(a, a); ctx.lineTo(a, a + h);
        ctx.stroke();
        const url = c.toDataURL('image/png');
        cubeCache.set(key, url);
        return url;
    }

    // every [data-block] element shows its block
    function apply(scope = document) {
        scope.querySelectorAll('[data-block]').forEach(el => {
            if (el.dataset.blockDone) return;
            el.style.backgroundImage = `url(${cube(el.dataset.block)})`;
            el.dataset.blockDone = '1';
        });
    }

    // textures as CSS variables (the few already in style.css keep their own)
    function init() {
        const root = document.documentElement, cs = getComputedStyle(root);
        Object.keys(P).forEach(name => {
            const v = `--tex-${kebab(name)}`;
            if (!cs.getPropertyValue(v).trim()) root.style.setProperty(v, `url(${texture(name).canvas.toDataURL('image/png')})`);
        });
        apply();
    }

    return { init, apply, cube, pixels: name => texture(name).data, names: Object.keys(CUBES) };
})();
