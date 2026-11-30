/**
 * PORTFOLIO — THEME TOGGLE (light / dark)
 * Evreki Wan Refanja
 *
 * Two-state toggle on top of the system preference:
 *  - no stored value  -> follow the system (<meta name="color-scheme" content="light dark">)
 *  - "light" / "dark" -> pinned override, stored in localStorage
 * Toggling goes to the opposite of what is on screen; if that equals the
 * system setting, the override is removed instead of stored.
 * The inline script in <head> applies the stored value before first paint.
 */

'use strict';

window.AppTheme = (function () {
    const KEY = 'color-scheme';
    const meta = document.querySelector('meta[name="color-scheme"]');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

    function rendered() {
        const v = meta ? meta.content : 'light dark';
        if (v === 'light' || v === 'dark') return v;
        return systemDark.matches ? 'dark' : 'light';
    }

    function store(value) {
        try {
            if (value) localStorage.setItem(KEY, value);
            else localStorage.removeItem(KEY);
        } catch (e) { /* storage blocked: the theme still applies for this visit */ }
    }

    function apply(value) {
        if (meta) meta.content = value || 'light dark';
    }

    function toggle() {
        const target = rendered() === 'dark' ? 'light' : 'dark';
        const system = systemDark.matches ? 'dark' : 'light';
        const next = target === system ? null : target; // back to system = remove the override
        store(next);

        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (document.startViewTransition && !reduce) {
            document.startViewTransition(() => apply(next));
        } else {
            apply(next);
        }
    }

    function init() {
        const btns = document.querySelectorAll('.theme-toggle');
        if (!btns.length || !meta) return;
        btns.forEach(b => b.addEventListener('click', toggle));

        // keep other open tabs in sync
        window.addEventListener('storage', e => {
            if (e.key === KEY) apply(e.newValue);
        });
    }

    return { init, toggle };
})();
