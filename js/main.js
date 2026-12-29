/**
 * PORTFOLIO — MAIN SCRIPT
 * Evreki Wan Refanja
 *
 * No libraries. The explorable world (intro, planet, locations) lives in
 * js/world.js; this file adds reveals, counters, carousels and small fun.
 * Only transform / opacity are animated.
 * Every piece is optional: if something is missing the page still works.
 */

'use strict';

(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    const rand = (a, b) => a + Math.random() * (b - a);

    // ── 1. REVEALS: content enters as it comes into view ─────────
    function initReveals() {
        // stagger index for items inside the same parent
        const groups = new Map();
        $$('.reveal-item').forEach(el => {
            const n = groups.get(el.parentElement) || 0;
            el.style.setProperty('--i', n);
            groups.set(el.parentElement, n + 1);
        });
        // (in world mode the sections slide in sideways; the observer still sees them arrive)
        const targets = $$('.reveal, .reveal-item');
        if (!('IntersectionObserver' in window)) { targets.forEach(el => el.classList.add('is-in')); return; }
        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-in');
                io.unobserve(entry.target);
                if (entry.target.matches('.stats')) countUp(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
        targets.forEach(el => io.observe(el));
    }

    // stats count up once the stats is visible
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

    // ── 2. TYPED ROLE ──────────────────────────────────────────────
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

    // ── 3. EXPERIENCE: durations + "see more" ──────────────────────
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
            // decided by content, not measured: the box may be hidden (another location) right now
            if (box.querySelectorAll('li').length <= 3 && box.textContent.trim().length < 420) return;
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

    // ── 4. CAROUSELS (native scroll-snap + buttons + markers) ──────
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
                markers.forEach((m, k) => { if (k === i) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); });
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

    // ── 5. COPY TO CLIPBOARD + TOAST ───────────────────────────────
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

    // ── SMALL BITS ─────────────────────────────────────────────
    function initSmall() {
        const msg = $('#msg-textarea'), count = $('#char-count');
        if (msg && count) msg.addEventListener('input', () => { count.textContent = msg.value.length; });
        const year = $('#year');
        if (year) year.textContent = new Date().getFullYear();
        // back from the contact form provider (?sent=1): say thanks, clean the URL
        if (new URLSearchParams(location.search).has('sent')) {
            toast('Message sent! I will get back to you soon.');
            history.replaceState(null, '', location.pathname + location.hash);
        }
    }

    function init() {
        const run = fn => { try { fn(); } catch (err) { console.error(err); } };
        document.documentElement.classList.add('is-ready');
        setTimeout(() => document.getElementById('loader')?.classList.add('is-done'), 1100);
        [initReveals, initTyped, initExperience, initCarousels, initCopy, initSmall].forEach(run);
        if (window.AppTheme) run(window.AppTheme.init);
        if (window.AppMenu) run(window.AppMenu.init);
        if (window.AppModal) run(window.AppModal.init);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
