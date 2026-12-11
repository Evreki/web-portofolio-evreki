/**
 * PORTFOLIO — MAIN SCRIPT
 * Evreki Wan Refanja
 *
 * No libraries: native scrolling, IntersectionObserver reveals, CSS
 * transitions (transform / opacity only) and small helpers.
 * Every piece is optional: if something is missing the page still works.
 */

'use strict';

(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const rand = (a, b) => a + Math.random() * (b - a);

    // ── 1. WORLD GATE: loader, then the block wall drops away ────────
    function initGate() {
        const gate = $('#world-gate');
        const root = document.documentElement;
        if (!gate) { root.classList.add('is-ready'); return; }

        const ready = () => root.classList.add('is-ready');
        if (reduceMotion) { gate.classList.add('is-done'); ready(); return; }

        const cols = $('.gate-blocks', gate);
        const count = window.innerWidth < 640 ? 7 : 12;
        for (let i = 0; i < count; i++) {
            const col = document.createElement('span');
            col.className = 'gate-col';
            col.style.setProperty('--delay', `${rand(0, 0.35).toFixed(2)}s`);
            cols.appendChild(col);
        }

        const fill = $('.gate-bar-fill', gate);
        const text = $('.gate-text', gate);
        const steps = ['Loading profile…', 'Placing blocks…', 'Spawning projects…', 'Ready!'];
        let step = 0;
        const timer = setInterval(() => {
            step = Math.min(step + 1, steps.length - 1);
            if (text) text.textContent = steps[step];
            if (fill) fill.style.scale = `${(step + 1) / steps.length} 1`;
        }, 260);
        if (fill) fill.style.scale = `${1 / steps.length} 1`;

        let opened = false;
        const open = () => {
            if (opened) return;
            opened = true;
            clearInterval(timer);
            if (fill) fill.style.scale = '1 1';
            if (text) text.textContent = steps[steps.length - 1];
            setTimeout(() => {
                gate.classList.add('is-opening');
                setTimeout(ready, 350);
                setTimeout(() => gate.classList.add('is-done'), 1300);
            }, 220);
        };
        // open once the page has loaded, but never keep people waiting long
        const minWait = new Promise(r => setTimeout(r, 1100));
        const loaded = new Promise(r => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })));
        Promise.all([minWait, Promise.race([loaded, new Promise(r => setTimeout(r, 2600))])]).then(open);
    }

    // ── 2. REVEALS: content enters as it scrolls into view ─────────
    function initReveals() {
        // stagger index for items inside the same parent
        const groups = new Map();
        $$('.reveal-item').forEach(el => {
            const n = groups.get(el.parentElement) || 0;
            el.style.setProperty('--i', n);
            groups.set(el.parentElement, n + 1);
        });
        const targets = $$('.reveal, .reveal-item');
        if (!('IntersectionObserver' in window)) { targets.forEach(el => el.classList.add('is-in')); return; }
        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-in');
                io.unobserve(entry.target);
                if (entry.target.matches('.hotbar')) countUp(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
        targets.forEach(el => io.observe(el));
    }

    // stats count up once the hotbar is visible
    function countUp(bar) {
        $$('.stat-number', bar).forEach(el => {
            const target = parseInt(el.dataset.target, 10);
            if (isNaN(target) || reduceMotion) return;
            const start = performance.now(), dur = 1200;
            const step = now => {
                const p = Math.min((now - start) / dur, 1);
                el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target);
                if (p < 1) requestAnimationFrame(step);
            };
            el.textContent = '0';
            requestAnimationFrame(step);
        });
    }

    // ── 3. TYPED ROLE ──────────────────────────────────────────────
    function initTyped() {
        const el = $('#typed-role');
        if (!el || reduceMotion) return;
        const roles = ['Software Engineer', 'Fullstack Developer', 'Mobile Developer', 'Laravel & Go Builder'];
        let r = 0, i = roles[0].length, deleting = true;
        const tick = () => {
            const word = roles[r];
            i += deleting ? -1 : 1;
            el.textContent = word.slice(0, i);
            let wait = deleting ? 45 : 85;
            if (!deleting && i === word.length) { deleting = true; wait = 1800; }
            else if (deleting && i === 0) { deleting = false; r = (r + 1) % roles.length; wait = 300; }
            setTimeout(tick, document.hidden ? 1000 : wait);
        };
        setTimeout(tick, 2600);
    }

    // ── 4. EXPERIENCE: durations + "see more" ──────────────────────
    function initExperience() {
        const now = new Date();
        $$('.exp-item[data-start]').forEach(item => {
            const el = $('.exp-duration', item);
            if (!el) return;
            if (item.dataset.duration) { el.textContent = item.dataset.duration; return; }
            const [sy, sm] = item.dataset.start.split('-').map(Number);
            let ey = now.getFullYear(), em = now.getMonth() + 1;
            if (item.dataset.end) [ey, em] = item.dataset.end.split('-').map(Number);
            const total = Math.max(1, (ey - sy) * 12 + (em - sm) + 1);
            const yrs = Math.floor(total / 12), mos = total % 12;
            el.textContent = [yrs && `${yrs} yr${yrs > 1 ? 's' : ''}`, mos && `${mos} mo${mos > 1 ? 's' : ''}`].filter(Boolean).join(' ');
        });

        $$('.exp-more').forEach(box => {
            const lineH = parseFloat(getComputedStyle(box).lineHeight) || 25;
            if (box.scrollHeight <= lineH * 7.6 + 30) return; // short: no toggle
            box.classList.add('is-collapsible');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'exp-more-btn';
            btn.setAttribute('aria-expanded', 'false');
            btn.setAttribute('aria-controls', box.id);
            btn.innerHTML = '<span>…see more</span><svg class="ic" aria-hidden="true"><use href="#i-chevron-down"/></svg>';
            box.after(btn);
            btn.addEventListener('click', () => {
                const open = btn.getAttribute('aria-expanded') === 'true';
                box.style.maxHeight = `${box.scrollHeight}px`;
                if (open) {
                    void box.offsetHeight;
                    box.style.maxHeight = '';
                    box.classList.remove('is-open');
                } else {
                    box.classList.add('is-open');
                }
                btn.setAttribute('aria-expanded', String(!open));
                btn.firstElementChild.textContent = open ? '…see more' : 'see less';
            });
        });
    }

    // ── 5. CAROUSELS (native scroll-snap + buttons + markers) ──────
    function initCarousels() {
        $$('.carousel').forEach(carousel => {
            const track = $('.carousel-track', carousel);
            const slides = [...track.children];
            const status = $('[role="status"]', carousel);
            const markersNav = $('.carousel-markers', carousel);
            if (!track || !slides.length) return;

            const markers = slides.map((slide, i) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.setAttribute('aria-label', slide.dataset.markerName || `Go to slide ${i + 1}`);
                b.addEventListener('click', () => go(i));
                markersNav && markersNav.appendChild(b);
                return b;
            });

            let current = -1, settled = 0, pending = null;
            const nearest = () => {
                const x = track.scrollLeft;
                let best = 0, dist = Infinity;
                slides.forEach((s, i) => {
                    const d = Math.abs(s.offsetLeft - track.offsetLeft - x);
                    if (d < dist) { dist = d; best = i; }
                });
                // at the very end, the last slide counts as current
                if (x + track.clientWidth >= track.scrollWidth - 4) best = slides.length - 1;
                return best;
            };
            const mark = i => {
                if (i === current) return;
                current = i;
                markers.forEach((m, k) => m.setAttribute('aria-current', String(k === i)));
            };
            const go = i => {
                pending = (i + slides.length) % slides.length;
                mark(pending);
                track.scrollTo({ left: slides[pending].offsetLeft - track.offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
            };
            $$('[data-direction]', carousel).forEach(btn => {
                btn.addEventListener('click', () => {
                    const base = pending ?? nearest();
                    go(btn.dataset.direction === 'next' ? base + 1 : base - 1); // loops at the ends
                });
            });

            let ticking = false;
            track.addEventListener('scroll', () => {
                if (pending !== null || ticking) return;
                ticking = true;
                requestAnimationFrame(() => { mark(nearest()); ticking = false; });
            }, { passive: true });

            const onSettle = () => {
                pending = null;
                const i = nearest();
                mark(i);
                if (i !== settled && status) status.textContent = `Slide ${i + 1} of ${slides.length}`;
                settled = i;
            };
            if ('onscrollend' in window) track.addEventListener('scrollend', onSettle);
            else {
                let t;
                track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(onSettle, 140); }, { passive: true });
            }
            mark(0);
        });
    }

    // ── 6. COPY TO CLIPBOARD + TOAST ───────────────────────────────
    let toastTimer;
    function toast(msg) {
        const el = $('#toast'), text = $('#toast-msg');
        if (!el || !text) return;
        text.textContent = msg;
        el.classList.add('is-shown');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('is-shown'), 2200);
    }
    function initCopy() {
        $$('[data-copy]').forEach(el => {
            el.addEventListener('click', async e => {
                if (!navigator.clipboard) return; // no API: let the link open normally
                e.preventDefault();
                try {
                    await navigator.clipboard.writeText(el.dataset.copy);
                    toast(el.dataset.copyLabel || 'Copied!');
                } catch (_) {
                    window.location.href = el.href;
                }
            });
        });
    }

    // ── 7. DRAGGABLE STICKERS (pointer events) ─────────────────────
    function initStickers() {
        $$('.draggable-sticker').forEach(sticker => {
            let sx = 0, sy = 0, ox = 0, oy = 0, dx = 0, dy = 0;
            sticker.addEventListener('pointerdown', e => {
                e.preventDefault();
                e.stopPropagation();
                sticker.setPointerCapture(e.pointerId);
                sticker.classList.add('is-dragging');
                sx = e.clientX; sy = e.clientY; ox = dx; oy = dy;
            });
            sticker.addEventListener('pointermove', e => {
                if (!sticker.hasPointerCapture(e.pointerId)) return;
                dx = ox + e.clientX - sx;
                dy = oy + e.clientY - sy;
                sticker.style.translate = `${dx}px ${dy}px`;
            });
            const end = e => {
                if (sticker.hasPointerCapture(e.pointerId)) sticker.releasePointerCapture(e.pointerId);
                sticker.classList.remove('is-dragging');
            };
            sticker.addEventListener('pointerup', end);
            sticker.addEventListener('pointercancel', end);
        });
    }

    // ── 8. BACK TO TOP + SCROLL PROGRESS FALLBACK ──────────────────
    function initScrollBits() {
        const btn = $('#back-to-top');
        const hero = $('#hero-section');
        if (btn && hero && 'IntersectionObserver' in window) {
            new IntersectionObserver(([e]) => btn.classList.toggle('is-visible', !e.isIntersecting)).observe(hero);
            btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
        }

        const bar = $('#scroll-progress');
        if (bar && !reduceMotion && !CSS.supports('animation-timeline: scroll()')) {
            let ticking = false;
            const update = () => {
                const max = document.documentElement.scrollHeight - window.innerHeight;
                bar.style.scale = `${max > 0 ? Math.min(window.scrollY / max, 1) : 0} 1`;
                ticking = false;
            };
            window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
            update();
        }
    }

    // ── 9. PAUSE LOOPS THAT ARE OFF SCREEN ─────────────────────────
    function initOffscreenPause() {
        if (!('IntersectionObserver' in window)) return;
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => e.target.classList.toggle('is-offscreen', !e.isIntersecting));
        }, { rootMargin: '120px 0px' });
        $$('.hero, .marquee-bands, .panel').forEach(el => io.observe(el));
    }

    // ── 10. FUN: placed blocks, pixel bursts, photo jump ───────────
    const TEX = ['--tex-grass-side', '--tex-dirt', '--tex-stone', '--tex-plank'];
    const BITS = ['#3FBF4A', '#F5C72E', '#4FE0D6', '#E0362C', '#9B5DE5', '#8B5E3C'];
    let fxLayer;
    const layer = () => {
        if (!fxLayer) {
            fxLayer = document.createElement('div');
            fxLayer.className = 'fx-layer';
            fxLayer.setAttribute('aria-hidden', 'true');
            document.body.appendChild(fxLayer);
        }
        return fxLayer;
    };
    const spawn = (cls, x, y, extra) => {
        const el = document.createElement(cls === 'fx-item' ? 'span' : 'span');
        el.className = cls;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        if (extra) extra(el);
        layer().appendChild(el);
        return el;
    };

    // clicking empty sky places a little cluster of blocks that then crumble
    const NOT_BG = 'a, button, input, textarea, label, select, dialog, .panel, .hotbar, .topbar, .footer-inner, .pop-photo, .draggable-sticker, .hero-text, .marquee-bands, #toast';
    function placeBlocks(x, y) {
        const S = 40;
        const cx = Math.floor(x / S) * S, cy = Math.floor(y / S) * S;
        const cells = [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, 1]].filter((c, i) => i === 0 || Math.random() < 0.55);
        cells.forEach(([gx, gy], k) => {
            const tex = TEX[Math.floor(Math.random() * TEX.length)];
            const b = spawn('fx-block', cx + gx * S, cy + gy * S, el => el.style.setProperty('--tex', `var(${tex})`));
            const delay = k * 45;
            b.animate([
                { transform: 'scale(0.2)', opacity: 0 },
                { transform: 'scale(1.08)', opacity: 1, offset: 0.25 },
                { transform: 'scale(1)', opacity: 1, offset: 0.4 },
                { transform: 'scale(1)', opacity: 1, offset: 0.8 },
                { transform: 'scale(0.6) translateY(20px)', opacity: 0 }
            ], { duration: 1300, delay, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }).finished.then(() => {
                burst(cx + gx * S + S / 2, cy + gy * S + S / 2, 4);
                b.remove();
            });
        });
    }

    function burst(x, y, n = 10) {
        if (reduceMotion) return;
        for (let i = 0; i < n; i++) {
            const bit = spawn('fx-bit', x, y, el => el.style.setProperty('--c', BITS[i % BITS.length]));
            const a = rand(0, Math.PI * 2), d = rand(30, 90);
            bit.animate([
                { transform: 'translate(-50%, -50%)', opacity: 1 },
                { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 40}px)) rotate(${rand(-90, 90)}deg)`, opacity: 0 }
            ], { duration: rand(450, 750), easing: 'cubic-bezier(.2,.7,.4,1)' }).finished.then(() => bit.remove());
        }
    }

    function popItems(x, y) {
        const items = ['px-heart', 'px-star', 'px-gem', 'px-coin'];
        for (let i = 0; i < 8; i++) {
            const el = spawn('fx-item', x, y);
            el.innerHTML = `<svg width="26" height="26"><use href="#${items[i % items.length]}"/></svg>`;
            const dx = rand(-140, 140), up = rand(110, 220);
            el.animate([
                { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 1 },
                { transform: `translate(calc(-50% + ${dx * 0.6}px), calc(-50% - ${up}px)) scale(1.1)`, opacity: 1, offset: 0.5 },
                { transform: `translate(calc(-50% + ${dx}px), calc(-50% - ${up * 0.4}px)) scale(0.8)`, opacity: 0 }
            ], { duration: rand(900, 1300), easing: 'ease-out' }).finished.then(() => el.remove());
        }
    }

    function initFun() {
        if (reduceMotion) return;
        document.addEventListener('pointerdown', e => {
            if (e.button !== 0 || !(e.target instanceof Element) || e.target.closest(NOT_BG)) return;
            placeBlocks(e.clientX, e.clientY);
        });
        $$('.px-btn--green, .px-btn--gold').forEach(btn => {
            btn.addEventListener('click', e => {
                const r = btn.getBoundingClientRect();
                burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, 10);
            });
        });
        const hero = $('#hero-avatar');
        const img = hero && $('.pop-img', hero);
        if (hero && img) {
            hero.addEventListener('click', e => {
                if (e.target.closest('.draggable-sticker')) return;
                popItems(e.clientX, e.clientY);
                img.animate([
                    { translate: '-50% 0' }, { translate: '-50% -28px', offset: 0.35 }, { translate: '-50% 0', offset: 0.7 }, { translate: '-50% -8px', offset: 0.85 }, { translate: '-50% 0' }
                ], { duration: 700, easing: 'ease-out' });
            });
        }
    }

    // ── 11. FAVICON: short bob every few seconds + "come back" title ─
    function initFavicon() {
        const original = document.title;
        document.addEventListener('visibilitychange', () => {
            document.title = document.hidden ? '👀 Hey, come back!' : original;
        });
        if (reduceMotion) return;
        const img = new Image();
        img.src = 'favicon.svg?v=20';
        img.onload = () => {
            const S = 64, c = document.createElement('canvas');
            c.width = c.height = S;
            const ctx = c.getContext('2d');
            if (!ctx) return;
            ctx.imageSmoothingEnabled = false;
            $$('link[rel="icon"]').forEach(l => l.remove());
            const link = document.createElement('link');
            link.rel = 'icon';
            link.type = 'image/png';
            document.head.appendChild(link);
            const frame = t => {
                const y = Math.round(Math.abs(Math.sin(t * Math.PI)) * -10);
                ctx.clearRect(0, 0, S, S);
                ctx.drawImage(img, 6, 12 + y, 52, 52);
                link.href = c.toDataURL('image/png');
            };
            frame(0);
            // 1.2 s hop every 6 s, 8 fps: cheap, the tab bar barely notices
            setInterval(() => {
                if (document.hidden) return;
                let f = 0;
                const iv = setInterval(() => { frame(f / 8); if (++f > 10) { clearInterval(iv); frame(0); } }, 125);
            }, 6000);
        };
    }

    // ── 12. SMALL BITS ─────────────────────────────────────────────
    function initSmall() {
        const msg = $('#msg-textarea'), count = $('#char-count');
        if (msg && count) msg.addEventListener('input', () => { count.textContent = msg.value.length; });
        const year = $('#year');
        if (year) year.textContent = new Date().getFullYear();
    }

    function init() {
        const run = fn => { try { fn(); } catch (err) { console.error(err); } };
        [initGate, initReveals, initTyped, initExperience, initCarousels, initCopy, initStickers,
         initScrollBits, initOffscreenPause, initFun, initFavicon, initSmall].forEach(run);
        if (window.AppTheme) run(window.AppTheme.init);
        if (window.AppMenu) run(window.AppMenu.init);
        if (window.AppModal) run(window.AppModal.init);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
