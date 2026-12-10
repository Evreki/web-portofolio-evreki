/**
 * PORTFOLIO — PLAYFUL INTERACTIONS
 * Evreki Wan Refanja
 *
 *  - Background grid: a highlight square follows the cursor cell by cell,
 *    and clicking the background makes the grid squares ripple out in colour.
 *  - A small colourful confetti burst from buttons when they're clicked.
 *  - Clicking the hero photo makes it jump and throws confetti.
 * Movement is toned down when the visitor prefers reduced motion.
 */

'use strict';

window.AppFun = (function () {
    const COLORS = ['#3EF07D', '#FFE500', '#FF6AD5', '#4D9BFF', '#FF8A2B', '#2CE6FF', '#A879FF'];
    const CELL = 44;                      // must match the grid size in style.css
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');

    // Clicks/hover on these are "content", not background
    const NOT_BG = 'a, button, input, textarea, select, label, .li-card.section, .stats-strip, .navbar, .site-menu, ' +
                   '#project-modal, .image-lightbox, .pop-photo, .draggable-sticker, .footer-inner, .marquee-band, ' +
                   '.hero-content, .social-links-hero, #back-to-top, #toast';
    const isBackground = el => !!el && !el.closest(NOT_BG);

    let layer = null;   // fixed layer behind the content, above the background
    const pick = () => COLORS[Math.floor(Math.random() * COLORS.length)];

    function burst(x, y, amount) {
        if (reduce.matches || typeof confetti !== 'function') return;
        confetti({
            particleCount: amount || 26,
            spread: 70,
            startVelocity: 32,
            gravity: 1.1,
            ticks: 120,
            scalar: 0.9,
            shapes: ['square', 'circle'],
            colors: COLORS,
            origin: { x: x / window.innerWidth, y: y / window.innerHeight },
            disableForReducedMotion: true
        });
    }

    // ── grid ripple on background click ──
    function cell(col, row, delay, color) {
        const el = document.createElement('span');
        el.className = 'grid-cell';
        el.style.cssText = `left:${col * CELL}px;top:${row * CELL}px;--d:${delay}ms;--c:${color}`;
        layer.appendChild(el);
        el.addEventListener('animationend', () => el.remove(), { once: true });
        // safety net in case the animation never runs
        setTimeout(() => el.remove(), 2000 + delay);
    }

    function ripple(x, y) {
        const col = Math.floor(x / CELL);
        const row = Math.floor(y / CELL);
        const base = pick();
        cell(col, row, 0, base);
        if (reduce.matches) return;
        const RINGS = 3;
        for (let ring = 1; ring <= RINGS; ring++) {
            for (let dx = -ring; dx <= ring; dx++) {
                for (let dy = -ring; dy <= ring; dy++) {
                    if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
                    // outer rings are sparser, so the ripple feels organic
                    if (ring > 1 && Math.random() > 0.75 - ring * 0.12) continue;
                    cell(col + dx, row + dy, ring * 70 + Math.random() * 40, Math.random() < 0.5 ? base : pick());
                }
            }
        }
    }

    // ── highlight cell that follows the cursor over the background ──
    function initHover() {
        if (!finePointer.matches) return;
        const hover = document.createElement('span');
        hover.className = 'grid-hover';
        layer.appendChild(hover);
        let x = 0, y = 0, queued = false, lastCol = -1, lastRow = -1;

        const update = () => {
            queued = false;
            const col = Math.floor(x / CELL), row = Math.floor(y / CELL);
            if (col === lastCol && row === lastRow) return;
            lastCol = col; lastRow = row;
            hover.style.translate = `${col * CELL}px ${row * CELL}px`;
            hover.style.setProperty('--c', pick());
        };
        document.addEventListener('pointermove', e => {
            const onBg = isBackground(e.target);
            hover.classList.toggle('is-on', onBg);
            if (!onBg) return;
            x = e.clientX; y = e.clientY;
            if (!queued) { queued = true; requestAnimationFrame(update); }
        }, { passive: true });
        document.addEventListener('pointerleave', () => hover.classList.remove('is-on'));
    }

    function initGrid() {
        layer = document.createElement('div');
        layer.className = 'grid-fx';
        layer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(layer);

        document.addEventListener('pointerdown', e => {
            if (e.button !== 0 || !isBackground(e.target)) return;
            ripple(e.clientX, e.clientY);
        });
        initHover();
    }

    function initButtonBursts() {
        document.addEventListener('click', e => {
            const btn = e.target.closest('.brutal-btn, .menu-btn, .contact-submit-btn');
            if (!btn) return;
            const r = btn.getBoundingClientRect();
            burst(r.left + r.width / 2, r.top + r.height / 2, 22);
        });
    }

    function initHeroPhoto() {
        const photo = document.getElementById('hero-avatar');
        if (!photo) return;
        photo.addEventListener('click', e => {
            if (e.target.closest('.draggable-sticker')) return;
            burst(e.clientX, e.clientY, 60);
            if (reduce.matches || !photo.animate) return;
            const img = photo.querySelector('.pop-img');
            if (img) {
                img.animate(
                    [
                        { transform: 'translateY(0) rotate(0deg)' },
                        { transform: 'translateY(-22px) rotate(-4deg)' },
                        { transform: 'translateY(0) rotate(3deg)' },
                        { transform: 'translateY(0) rotate(0deg)' }
                    ],
                    { duration: 650, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }
                );
            }
        });
    }

    // Looping decorations only run while their block is on (or near) the
    // screen; off-screen ones are paused so the browser has less to do.
    function initOffscreenPause() {
        if (!("IntersectionObserver" in window)) return;
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => e.target.classList.toggle("is-offscreen", !e.isIntersecting));
        }, { rootMargin: "150px 0px" });
        document.querySelectorAll(".hero, .marquee-bands, .li-card.section, .stats-strip").forEach(el => io.observe(el));
    }

    function init() {
        initOffscreenPause();
        // a pause preference saved by the old pause button is no longer used
        try { localStorage.removeItem('motion-paused'); } catch (e) {}
        initGrid();
        initButtonBursts();
        initHeroPhoto();
    }

    return { init, burst };
})();
