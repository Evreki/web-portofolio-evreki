/**
 * PORTFOLIO — ANIMATED FAVICON
 * Evreki Wan Refanja
 *
 * Browsers don't animate favicons on their own, so the icon is redrawn on a
 * small canvas a few times a second and swapped in as a PNG: the green "E"
 * tile wiggles and its pink dot bounces. When the visitor switches to another
 * tab the title changes to call them back.
 * The static favicon.svg / favicon.png stay as the fallback (no JS, reduced
 * motion, or a browser that ignores runtime favicon changes).
 */

'use strict';

window.AppFavicon = (function () {
    const SIZE = 64;
    const FPS = 10;

    function roundedRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function draw(ctx, t) {
        ctx.clearRect(0, 0, SIZE, SIZE);
        ctx.save();
        // gentle wiggle of the whole tile
        ctx.translate(SIZE / 2, SIZE / 2);
        ctx.rotate(Math.sin(t * 2.2) * 0.09);
        ctx.translate(-SIZE / 2, -SIZE / 2);

        // tile: green with a black border
        roundedRect(ctx, 3, 3, SIZE - 6, SIZE - 6, 13);
        ctx.fillStyle = '#3EF07D';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#111111';
        ctx.stroke();

        // the "E"
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.moveTo(42, 19); ctx.lineTo(22, 19); ctx.lineTo(22, 45); ctx.lineTo(42, 45);
        ctx.moveTo(22, 32); ctx.lineTo(36, 32);
        ctx.stroke();

        // bouncing pink dot
        const bounce = Math.abs(Math.sin(t * 3.2)) * 9;
        ctx.beginPath();
        ctx.arc(46, 34 - bounce, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#FF6AD5';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
    }

    function initTitleCallback() {
        const original = document.title;
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                window.__titleBeforeHide = document.title;
                document.title = '👀 Hey, come back!';
            } else {
                document.title = window.__titleBeforeHide || original;
            }
        });
    }

    function init() {
        initTitleCallback();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx || !canvas.toDataURL) return;

        // one live icon link takes over from the static ones
        document.querySelectorAll('link[rel="icon"]').forEach(l => l.remove());
        const link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/png';
        document.head.appendChild(link);

        // Swapping the favicon is not free (PNG encode + the browser re-decodes
        // the tab icon), so it plays in short bursts: a 1.5 s wiggle every 6 s,
        // at a low frame rate, instead of running non-stop.
        const BURST_MS = 1500, GAP_MS = 6000;
        const start = performance.now();
        const frame = () => {
            draw(ctx, (performance.now() - start) / 1000);
            link.href = canvas.toDataURL('image/png');
        };
        const burst = () => {
            const t0 = performance.now();
            const iv = setInterval(() => {
                frame();
                if (performance.now() - t0 > BURST_MS) clearInterval(iv);
            }, 1000 / FPS);
        };
        frame();
        burst();
        setInterval(burst, GAP_MS);
    }

    return { init };
})();
