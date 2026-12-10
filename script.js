/**
 * PORTFOLIO — MAIN ENTRY (script.js)
 * Evreki Wan Refanja — Creative Developer & Software Engineer
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
    // Safety net: if GSAP didn't load (or something stalls), never leave the
    // loader / curtain covering the page.
    const uncover = () => {
        const loader = document.getElementById('brutal-loader');
        const curtain = document.getElementById('curtain');
        if (loader) loader.style.display = 'none';
        if (curtain) curtain.classList.add('is-done');
    };
    if (typeof gsap === 'undefined') uncover();
    else setTimeout(uncover, 9000);

    // 1. Initialize Lucide Icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    // 1b. Light / dark theme toggle
    if (window.AppTheme) {
        window.AppTheme.init();
    }

    // 2. Initialize Core Smooth Scrolling & GSAP integration
    if (window.AppCore) {
        window.AppCore.init();
    }


    // 4. Initialize GSAP Animation Timelines & ScrollTriggers
    if (window.AppAnimations) {
        window.AppAnimations.init();
    }

    // 5. Initialize Micro-Interactions (Cursor, Audio, Tilt, Magnet, Stickers, Toast)
    if (window.AppInteractions) {
        window.AppInteractions.init();
    }


    // 6. Initialize Swiper.js Showcases (Projects & Certificates)
    if (window.AppProjects) {
        window.AppProjects.init();
    }

    // 7. Initialize Project Modal & Fullscreen Lightbox
    if (window.AppModal) {
        window.AppModal.init();
    }


    // 9. Contact Message Character Counter & Form Feedback
    const msgInput = document.getElementById('msg-textarea');
    const charCounter = document.getElementById('char-count');
    if (msgInput && charCounter) {
        msgInput.addEventListener('input', () => {
            charCounter.textContent = msgInput.value.length;
        });
    }

    // 10b. Playful interactions (pause button, confetti bursts, hero photo)
    if (window.AppFun) {
        window.AppFun.init();
    }

    // 10c. Animated favicon + "come back" tab title
    if (window.AppFavicon) {
        window.AppFavicon.init();
    }

    // 11. Fullscreen menu
    if (window.AppMenu) {
        window.AppMenu.init();
    }

    // 10. Barba.js Architectural Preparation Hook
    window.AppBarbaHook = {
        beforeEnter: () => {
            if (window.AppCore) window.AppCore.stop();
        },
        afterEnter: () => {
            if (window.AppCore) {
                window.AppCore.start();
                window.AppCore.scrollTo(0, { immediate: true });
            }
            if (typeof lucide !== 'undefined') lucide.createIcons();
            if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
        }
    };
});

// Refresh triggers when all images & fonts finish loading
window.addEventListener('load', () => {
    if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.refresh();
    }
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});
