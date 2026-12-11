/**
 * PORTFOLIO — MENU (native modal dialog)
 * Evreki Wan Refanja
 *
 * The MENU button
 * opens a native modal <dialog>: the browser handles focus, Esc / back
 * gesture, the inert page and focus return. This file adds:
 *  - a fallback for browsers without `command` / `commandfor` buttons
 *  - an animated exit where the browser can't transition out of the top layer
 *  - section links that close the menu, then scroll to the section
 *  - a live Bandung (WIB) clock and the "current section" marker
 */

'use strict';

window.AppMenu = (function () {
    let dialog, clockEl, clockTimer = null;

    // ── exit animation support (see animate-to-from-top-layer) ──
    let displayTransition;
    function canTransitionDisplay() {
        if (displayTransition !== undefined) return displayTransition;
        if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) return (displayTransition = false);
        const probe = document.createElement('div');
        probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
        document.body.appendChild(probe);
        getComputedStyle(probe).display;
        probe.style.display = 'none';
        displayTransition = getComputedStyle(probe).display === 'block';
        probe.remove();
        return displayTransition;
    }
    const supportsTopLayerExit = () => window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();

    async function closeMenu() {
        if (!dialog.open) return;
        if (!supportsTopLayerExit()) {
            dialog.setAttribute('data-closing', '');
            const anims = dialog.getAnimations({ subtree: true });
            if (anims.length) {
                await Promise.race([
                    Promise.allSettled(anims.map(a => a.finished)),
                    new Promise(r => setTimeout(r, 900))
                ]);
            }
            if (!dialog.hasAttribute('data-closing')) return;
            dialog.removeAttribute('data-closing');
        }
        dialog.close();
    }

    function openMenu() {
        if (!dialog.open) dialog.showModal();
    }

    // ── clock (Bandung = Asia/Jakarta, WIB) ──
    const timeFmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    function tick() {
        if (!clockEl) return;
        const now = new Date();
        clockEl.textContent = timeFmt.format(now);
        clockEl.dateTime = now.toISOString();
    }

    function init() {
        dialog = document.getElementById('site-menu');
        if (!dialog || typeof dialog.showModal !== 'function') return;
        clockEl = document.getElementById('menu-clock');

        // Fallback for browsers without invoker commands (`command` / `commandfor`)
        if (!('commandForElement' in HTMLButtonElement.prototype)) {
            document.querySelectorAll('[commandfor="site-menu"]').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (btn.getAttribute('command') === 'show-modal') openMenu();
                    else closeMenu();
                });
            });
        } else {
            // native "close" would skip the exit animation where it isn't supported
            dialog.querySelectorAll('[command="close"]').forEach(btn => {
                btn.addEventListener('click', e => {
                    if (!supportsTopLayerExit()) { e.preventDefault(); closeMenu(); }
                });
            });
        }

        // Esc / back gesture also animate out
        dialog.addEventListener('cancel', e => {
            if (!supportsTopLayerExit()) { e.preventDefault(); closeMenu(); }
        });

        // Light dismiss (click on the backdrop) where closedby="any" isn't supported
        if (!('closedBy' in HTMLDialogElement.prototype)) {
            dialog.addEventListener('click', e => {
                if (e.target !== dialog) return;
                const r = dialog.getBoundingClientRect();
                const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
                if (!inside) closeMenu();
            });
        }

        // Run the clock only while the menu is open
        dialog.addEventListener('toggle', e => {
            clearInterval(clockTimer);
            if (e.newState === 'open') { tick(); clockTimer = setInterval(tick, 1000); }
        });

        // Section links: close first, then scroll (the page's scroll-padding
        // keeps the section clear of the fixed top bar)
        const nav = dialog.querySelector('.site-menu-nav');
        nav.addEventListener('click', async e => {
            const link = e.target.closest('a[href^="#"]');
            if (!link) return;
            e.preventDefault();
            const target = document.querySelector(link.getAttribute('href'));
            await closeMenu();
            if (!target) return;
            if (window.AppWorld && window.AppWorld.isOn()) { window.AppWorld.goTo(target.id); return; }
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (target.id === 'hero-section') window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
            else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
            history.replaceState(null, '', link.getAttribute('href'));
        });

        // Mark the section currently on screen (in world mode js/world.js marks the current location)
        const links = [...nav.querySelectorAll('a[href^="#"]')];
        const byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
        if ('IntersectionObserver' in window && !(window.AppWorld && window.AppWorld.isOn())) {
            const io = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    links.forEach(a => a.removeAttribute('aria-current'));
                    const a = byId.get(entry.target.id);
                    if (a) a.setAttribute('aria-current', 'true');
                });
            }, { rootMargin: '-40% 0px -55% 0px' });
            byId.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
        }
    }

    return { init, open: openMenu, close: closeMenu };
})();
