/**
 * PORTFOLIO — INDEX + CHAPTER ROUTER
 * Evreki Wan Refanja
 *
 * The editorial menu (#index) is the landing page. Each menu item opens one
 * chapter (a section of the page) on its own screen; a pager at the bottom
 * goes to the previous / next chapter or back to the index.
 *
 *  - URL hash = current chapter (#about, #experience, …), so links, the back
 *    button and reloads all work.
 *  - Same-document View Transitions: the menu word morphs into the chapter
 *    title; chapters slide in the direction you move. Falls back to an
 *    instant swap where unsupported.
 *  - Focus moves to the new chapter heading after every change.
 */

'use strict';

window.AppMenu = (function () {
    const CHAPTERS = [
        { id: 'hero-section', title: 'Profile' },
        { id: 'about',        title: 'About' },
        { id: 'experience',   title: 'Experience' },
        { id: 'journey',      title: 'Education' },
        { id: 'projects',     title: 'Projects' },
        { id: 'skills',       title: 'Skills' },
        { id: 'certificates', title: 'Certificates' },
        { id: 'contact',      title: 'Contact' }
    ];
    const IDS = CHAPTERS.map(c => c.id);
    const INDEX = 'index';

    let current = null;
    let clockEl, clockTimer = null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const isView = id => id === INDEX || IDS.includes(id);
    const viewFromHash = () => {
        const id = decodeURIComponent(location.hash.slice(1));
        return isView(id) ? id : INDEX;
    };
    const heading = id => id === INDEX
        ? document.getElementById('site-menu-title')
        : document.querySelector(`#${id} h1, #${id} .section-header`);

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

    // ── show one view (no animation here) ──
    function render(id) {
        document.body.dataset.view = id;
        document.querySelectorAll('[data-view]').forEach(el => {
            if (el === document.body) return;
            el.hidden = el.dataset.view !== id;
        });
        document.title = id === INDEX
            ? 'Evreki Wan Refanja | Software Engineer'
            : `${CHAPTERS.find(c => c.id === id).title} · Evreki Wan Refanja`;

        // menu marker + pager
        document.querySelectorAll('.site-menu-nav a').forEach(a => {
            if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });
        updatePager(id);

        // start at the top of the new view
        if (window.AppCore) window.AppCore.scrollTo(0, { immediate: true });
        else window.scrollTo(0, 0);

        // clock only runs on the index
        clearInterval(clockTimer);
        if (id === INDEX) { tick(); clockTimer = setInterval(tick, 1000); }

        // things that were measured while hidden need a refresh
        requestAnimationFrame(() => {
            window.dispatchEvent(new Event('resize'));
            if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
            const p = window.AppProjects;
            if (p) { p.getProjectsSwiper()?.update(); p.getCertsSwiper()?.update(); }
        });
    }

    function updatePager(id) {
        const pager = document.getElementById('view-pager');
        if (!pager || id === INDEX) return;
        const i = IDS.indexOf(id);
        const prev = CHAPTERS[i - 1];
        const next = CHAPTERS[i + 1];
        const set = (el, ch) => {
            el.hidden = !ch;
            if (!ch) return;
            el.href = `#${ch.id}`;
            el.querySelector('.pager-title').textContent = `${String(IDS.indexOf(ch.id) + 1).padStart(2, '0')} ${ch.title}`;
        };
        set(pager.querySelector('.pager-prev'), prev);
        set(pager.querySelector('.pager-next'), next);
    }

    // ── navigate with a view transition ──
    function go(id, { push = true } = {}) {
        if (!isView(id) || id === current) return;
        const from = current;

        // direction: into a chapter = forward, back to the index = backward,
        // between chapters = by order
        let type = 'forward';
        if (id === INDEX) type = 'backward';
        else if (from && from !== INDEX && IDS.indexOf(id) < IDS.indexOf(from)) type = 'backward';
        const morph = (from === INDEX) !== (id === INDEX); // index <-> chapter: the title morphs

        // the menu word and the chapter title share a view-transition-name
        const menuWord = id => document.querySelector(`.site-menu-nav a[href="#${id}"] .sm-label > span`);
        const tagged = [];
        const tag = el => { if (el) { el.style.viewTransitionName = 'chapter-title'; tagged.push(el); } };

        const update = () => {
            tagged.forEach(el => { el.style.viewTransitionName = ''; });
            tagged.length = 0;
            current = id;
            if (push) history.pushState({ view: id }, '', id === INDEX ? location.pathname + location.search : `#${id}`);
            render(id);
            if (morph) tag(id === INDEX ? menuWord(from) : heading(id));
        };

        const focusNew = () => {
            tagged.forEach(el => { el.style.viewTransitionName = ''; });
            const h = heading(id);
            if (h) {
                if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
                h.focus({ preventScroll: true });
            }
        };

        if (!document.startViewTransition || reduceMotion.matches || !from) {
            update();
            focusNew();
            return;
        }
        if (morph) tag(from === INDEX ? menuWord(id) : heading(from));

        let t;
        try {
            t = document.startViewTransition({ update, types: [type, morph ? 'morph' : 'slide'] });
        } catch (e) {
            // older implementations only accept a callback
            t = document.startViewTransition(update);
        }
        t.finished.finally(focusNew);
    }

    function init() {
        clockEl = document.getElementById('menu-clock');

        // Any in-page link to a view becomes a view change. Captured on the
        // document so the smooth-scroll anchor handler never sees it.
        document.addEventListener('click', e => {
            const a = e.target.closest('a[href^="#"]');
            if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
            const id = decodeURIComponent(a.getAttribute('href').slice(1));
            if (!isView(id)) return;
            e.preventDefault();
            e.stopPropagation();
            go(id);
        }, true);

        window.addEventListener('popstate', () => go(viewFromHash(), { push: false }));

        // Esc on a chapter = back to the index (unless the project modal / lightbox is open)
        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape' || current === INDEX) return;
            if (document.querySelector('#project-modal.modal-open, #image-lightbox.lightbox-open')) return;
            go(INDEX);
        });

        // first render
        current = null;
        const first = viewFromHash();
        current = first;
        history.replaceState({ view: first }, '', location.href);
        render(first);
    }

    return { init, go };
})();
