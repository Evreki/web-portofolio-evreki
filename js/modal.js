/**
 * PORTFOLIO — PROJECT DETAIL + FULLSCREEN IMAGE
 * Evreki Wan Refanja
 *
 * Both are native modal <dialog>s: the browser handles focus, Esc / back
 * gesture and the inert page. closedby="any" adds light dismiss; a small
 * fallback covers browsers without it. Exit animations use the same
 * data-closing fallback as the menu where top-layer exit isn't supported.
 */

'use strict';

window.AppModal = (function () {
    let modal, lightbox, track, counter, images = [], title = '';

    // ── shared helpers ──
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

    async function closeDialog(d) {
        if (!d.open) return;
        if (!supportsTopLayerExit()) {
            d.setAttribute('data-closing', '');
            const anims = d.getAnimations({ subtree: true });
            if (anims.length) await Promise.race([Promise.allSettled(anims.map(a => a.finished)), new Promise(r => setTimeout(r, 600))]);
            if (!d.hasAttribute('data-closing')) return;
            d.removeAttribute('data-closing');
        }
        d.close();
    }

    function wire(d) {
        d.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeDialog(d)));
        d.addEventListener('cancel', e => { if (!supportsTopLayerExit()) { e.preventDefault(); closeDialog(d); } });
        if (!('closedBy' in HTMLDialogElement.prototype)) {
            d.addEventListener('click', e => {
                if (e.target !== d) return;
                const r = d.getBoundingClientRect();
                const inside = r.top <= e.clientY && e.clientY <= r.bottom && r.left <= e.clientX && e.clientX <= r.right;
                if (!inside) closeDialog(d);
            });
        }
    }

    // ── project detail ──
    function open(btn) {
        title = btn.dataset.title || 'Project';
        images = (btn.dataset.images || '').split(',').map(s => s.trim()).filter(Boolean);
        modal.querySelector('#modal-category').textContent = btn.dataset.category || 'Project detail';
        modal.querySelector('#modal-title').textContent = title;
        modal.querySelector('#modal-desc').textContent = btn.dataset.desc || '';

        const tech = modal.querySelector('#modal-tech');
        tech.replaceChildren(...(btn.dataset.tech || '').split(',').filter(t => t.trim()).map(t => {
            const s = document.createElement('span');
            s.className = 'chip';
            s.textContent = t.trim();
            return s;
        }));

        const link = modal.querySelector('#modal-link');
        const href = btn.dataset.link || '';
        link.hidden = !href || href === '#';
        if (!link.hidden) {
            link.href = href;
            const gh = href.includes('github.com');
            link.querySelector('use').setAttribute('href', gh ? '#i-github' : '#i-external-link');
            link.querySelector('span').textContent = gh ? 'View source code' : 'Open live site';
        }

        track.replaceChildren(...images.map((src, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'gallery-slide';
            b.setAttribute('aria-label', `View screenshot ${i + 1} full size`);
            const img = document.createElement('img');
            img.src = src;
            img.alt = `${title} screenshot ${i + 1}`;
            img.loading = i === 0 ? 'eager' : 'lazy';
            img.decoding = 'async';
            b.appendChild(img);
            b.addEventListener('click', () => openLightbox(src, `${title} · ${i + 1} / ${images.length}`));
            return b;
        }));
        modal.querySelector('.gallery').toggleAttribute('data-single', images.length <= 1);
        updateCounter(0);
        modal.showModal();
        track.scrollLeft = 0;
    }

    const currentIndex = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    function updateCounter(i) { counter.textContent = images.length ? `${Math.min(i + 1, images.length)} / ${images.length}` : '0 / 0'; }
    function step(dir) {
        if (images.length < 2) return;
        const next = (currentIndex() + dir + images.length) % images.length;
        track.scrollTo({ left: next * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }

    // ── fullscreen image ──
    function openLightbox(src, caption) {
        const img = lightbox.querySelector('#lightbox-img');
        img.src = src;
        img.alt = caption || '';
        lightbox.querySelector('#lightbox-caption').textContent = caption || '';
        lightbox.showModal();
    }

    function init() {
        modal = document.getElementById('project-modal');
        lightbox = document.getElementById('image-lightbox');
        if (!modal || !lightbox || typeof modal.showModal !== 'function') return;
        track = document.getElementById('gallery-track');
        counter = document.getElementById('gallery-counter');
        wire(modal);
        wire(lightbox);

        document.querySelectorAll('.open-modal-btn').forEach(btn => btn.addEventListener('click', () => open(btn)));
        modal.querySelector('.gallery-prev').addEventListener('click', () => step(-1));
        modal.querySelector('.gallery-next').addEventListener('click', () => step(1));
        track.addEventListener('scroll', () => updateCounter(currentIndex()), { passive: true });
        track.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
        });
        lightbox.addEventListener('close', () => { lightbox.querySelector('#lightbox-img').removeAttribute('src'); });

        // graduation photo + certificates open full size
        const about = document.querySelector('.about-photo-btn');
        if (about) about.addEventListener('click', () => openLightbox(about.querySelector('img').src, 'Evreki Wan Refanja, S.Kom · Bachelor of Informatics Engineering'));
        document.querySelectorAll('.cert-img').forEach(b => b.addEventListener('click', () => openLightbox(b.dataset.full, b.querySelector('img').alt)));
    }

    return { init, openLightbox };
})();
