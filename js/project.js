document.addEventListener('DOMContentLoaded', () => {
    const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motionOK = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined' && !reducedMotion;

    /* ---------- Screen previews: lazy load, scale from 1440px, opt-in interaction ---------- */
    const mockups = $$('.mockup');
    const fit = mockup => {
        const view = mockup.querySelector('.mockup-view');
        const frame = view.querySelector('iframe');
        const scale = view.clientWidth / 1440;
        if (!scale) return;
        frame.style.height = `${view.clientHeight / scale}px`;
        frame.style.transform = `scale(${scale})`;
    };
    const load = mockup => {
        const frame = mockup.querySelector('iframe');
        if (!frame.src) frame.src = frame.dataset.src;
    };
    const release = mockup => {
        mockup.classList.remove('is-active');
        mockup.querySelector('iframe').tabIndex = -1;
        mockup.querySelector('.mockup-release').hidden = true;
    };

    mockups.forEach(mockup => {
        fit(mockup);
        const frame = mockup.querySelector('iframe');
        const activate = mockup.querySelector('.mockup-activate');
        const releaseButton = mockup.querySelector('.mockup-release');
        activate.addEventListener('click', () => {
            mockups.forEach(release);
            mockup.classList.add('is-active');
            frame.tabIndex = 0;
            releaseButton.hidden = false;
            frame.focus();
        });
        releaseButton.addEventListener('click', () => {
            release(mockup);
            activate.focus();
        });
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') mockups.forEach(release);
    });
    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(entries => entries.forEach(entry => fit(entry.target.closest('.mockup'))));
        mockups.forEach(mockup => ro.observe(mockup.querySelector('.mockup-view')));
    }
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) { load(entry.target); io.unobserve(entry.target); }
        }), { rootMargin: '300px 0px' });
        mockups.forEach(mockup => io.observe(mockup));
    } else {
        mockups.forEach(load);
    }

    if (motionOK) initMotion();
});

function initMotion() {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    const $$ = selector => [...document.querySelectorAll(selector)];
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* Intro */
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    intro.from('.topline > *', { y: -12, opacity: 0, duration: 0.8, stagger: 0.08 })
        .from('.p-hero .eyebrow', { y: 12, opacity: 0, duration: 0.8 }, 0.15);
    const headline = document.querySelector('.js-headline');
    if (headline && window.SplitText) {
        const split = SplitText.create(headline, { type: 'lines, chars', mask: 'lines' });
        intro.from(split.chars, { yPercent: 110, duration: 1, stagger: 0.03, onComplete: () => split.revert() }, 0.2);
    }
    intro.from('.tagline, .spec, .links', { y: 20, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.6)
        .from('.cover-card', { scale: 0.85, rotate: -12, opacity: 0, duration: 1.3, ease: 'back.out(1.5)' }, 0.3);

    /* Scroll reveals */
    $$('.reveal').forEach(el => gsap.from(el, {
        y: 36, opacity: 0, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    }));
    gsap.to('.cover-card', {
        yPercent: -12, ease: 'none',
        scrollTrigger: { trigger: '.p-hero', start: 'top top', end: 'bottom top', scrub: true },
    });

    if (!fine) return;

    /* Cover tilts toward the cursor */
    const cover = document.querySelector('.cover-card');
    if (cover) {
        gsap.set(cover, { transformPerspective: 900 });
        const rx = gsap.quickTo(cover, 'rotationX', { duration: 0.8, ease: 'power3' });
        const ry = gsap.quickTo(cover, 'rotationY', { duration: 0.8, ease: 'power3' });
        window.addEventListener('pointermove', event => {
            if (window.scrollY > window.innerHeight) return;
            ry((event.clientX / window.innerWidth - 0.5) * 16);
            rx(-(event.clientY / window.innerHeight - 0.5) * 12);
        }, { passive: true });
    }

    /* Magnetic buttons */
    $$('.magnetic').forEach(el => {
        const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
        const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
        el.addEventListener('pointermove', event => {
            const r = el.getBoundingClientRect();
            xTo((event.clientX - (r.left + r.width / 2)) * 0.3);
            yTo((event.clientY - (r.top + r.height / 2)) * 0.3);
        });
        el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' }));
    });

    /* Cursor follower */
    const cursor = document.querySelector('.cursor');
    if (cursor) {
        const cx = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
        const cy = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
        gsap.set(cursor, { opacity: 0 });
        window.addEventListener('pointermove', event => {
            cx(event.clientX); cy(event.clientY);
            gsap.to(cursor, { opacity: 1, duration: 0.3, overwrite: 'auto' });
        }, { passive: true });
        document.addEventListener('pointerleave', () => gsap.to(cursor, { opacity: 0, duration: 0.3 }));
        document.addEventListener('pointerover', event => {
            cursor.classList.toggle('is-hover', !!event.target.closest('a, button'));
        });
    }
}
