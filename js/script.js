document.addEventListener('DOMContentLoaded', () => {
    const $ = (selector, scope = document) => scope.querySelector(selector);
    const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motionOK = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined' && !reducedMotion;

    /* ---------- Live preview iframe (lazy + scaled from 1440px) ---------- */
    const views = $$('.browser-view');
    const fit = view => {
        const frame = $('iframe', view);
        const scale = view.clientWidth / 1440;
        if (!frame || !scale) return;
        frame.style.height = `${view.clientHeight / scale}px`;
        frame.style.transform = `scale(${scale})`;
    };
    const load = view => {
        const frame = $('iframe', view);
        if (!frame || frame.src) return;
        frame.addEventListener('load', () => frame.classList.add('is-loaded'), { once: true });
        frame.src = frame.dataset.src;
    };
    views.forEach(fit);
    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(entries => entries.forEach(entry => fit(entry.target)));
        views.forEach(view => ro.observe(view));
    }
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => entries.forEach(entry => {
            if (entry.isIntersecting) { load(entry.target); io.unobserve(entry.target); }
        }), { rootMargin: '300px 0px' });
        views.forEach(view => io.observe(view));
    } else {
        views.forEach(load);
    }

    /* ---------- Email copy + toast ---------- */
    const toast = $('.toast');
    let toastTimer;
    const showToast = message => {
        $('span', toast).textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    };
    const copyText = async text => {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
            document.body.append(area);
            area.select();
            let ok = false;
            try { ok = document.execCommand('copy'); } catch { ok = false; }
            area.remove();
            return ok;
        }
    };
    $$('.js-copy').forEach(button => button.addEventListener('click', async () => {
        const ok = await copyText(button.dataset.email);
        showToast(ok ? '이메일이 복사되었습니다' : '복사에 실패했어요. 직접 복사해 주세요.');
        if (motionOK) gsap.fromTo(button, { scale: 0.96 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
    }));

    /* ---------- Artwork lightbox ---------- */
    const lightbox = $('.lightbox');
    const arts = $$('.art');
    const lbImage = $('img', lightbox);
    const lbCaption = $('figcaption', lightbox);
    let artIndex = 0;
    let lastTrigger = null;
    const showArt = index => {
        artIndex = (index + arts.length) % arts.length;
        const art = arts[artIndex];
        lbImage.src = art.dataset.src;
        lbImage.alt = `${art.dataset.title} 작업 원본`;
        lbCaption.textContent = `${art.dataset.title} · ${artIndex + 1} / ${arts.length}`;
        if (motionOK) gsap.fromTo(lbImage, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
    };
    const openArt = index => {
        lastTrigger = document.activeElement;
        showArt(index);
        lightbox.hidden = false;
        document.body.style.overflow = 'hidden';
        $('.lb-close', lightbox).focus();
    };
    const closeArt = () => {
        lightbox.hidden = true;
        lbImage.src = '';
        document.body.style.overflow = '';
        lastTrigger?.focus();
    };
    arts.forEach((art, index) => art.addEventListener('click', () => openArt(index)));
    $('.lb-close', lightbox).addEventListener('click', closeArt);
    $('.lb-nav.prev', lightbox).addEventListener('click', () => showArt(artIndex - 1));
    $('.lb-nav.next', lightbox).addEventListener('click', () => showArt(artIndex + 1));
    lightbox.addEventListener('click', event => { if (event.target === lightbox) closeArt(); });
    document.addEventListener('keydown', event => {
        if (lightbox.hidden) return;
        if (event.key === 'Escape') closeArt();
        if (event.key === 'ArrowRight') showArt(artIndex + 1);
        if (event.key === 'ArrowLeft') showArt(artIndex - 1);
    });

    if (motionOK) initMotion();
});

/* =========================================================
   Motion (GSAP + ScrollTrigger + SplitText)
   ========================================================= */
function initMotion() {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    const $$ = selector => [...document.querySelectorAll(selector)];
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    /* 1. Hero intro */
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    intro.from('.hero-top > *', { y: -14, opacity: 0, duration: 0.8, stagger: 0.08 })
        .from('.hero-copy .eyebrow', { y: 12, opacity: 0, duration: 0.8 }, 0.15);
    const headline = document.querySelector('.js-headline');
    if (headline && window.SplitText) {
        const split = SplitText.create(headline, { type: 'lines, chars', mask: 'lines' });
        intro.from(split.chars, { yPercent: 110, duration: 1.1, stagger: 0.025, onComplete: () => split.revert() }, 0.25);
    }
    intro.from('.hero-sub, .hero-actions', { y: 20, opacity: 0, duration: 1, stagger: 0.1 }, 0.75)
        .from('.turntable', { scale: 0.85, rotate: -14, opacity: 0, duration: 1.4, ease: 'back.out(1.5)' }, 0.35)
        .from('.now-caption, .scroll-cue', { opacity: 0, y: 10, duration: 0.8, stagger: 0.1 }, 1.0);

    /* Hero parallax on scroll */
    gsap.to('.hero-visual', {
        yPercent: -14, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
    gsap.to('.hero-copy', {
        yPercent: -8, opacity: 0.25, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom top', scrub: true },
    });

    /* 2. Scroll reveals */
    $$('.reveal').forEach(el => {
        gsap.from(el, {
            y: 36, opacity: 0, duration: 1, ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        });
    });
    $$('.sec-head h2').forEach(title => {
        if (!window.SplitText) return;
        SplitText.create(title, {
            type: 'words, chars', mask: 'words', autoSplit: true,
            onSplit: self => gsap.from(self.chars, {
                yPercent: 100, duration: 0.9, ease: 'expo.out', stagger: 0.025,
                scrollTrigger: { trigger: title, start: 'top 88%', once: true },
            }),
        });
    });

    /* Featured browser: clip reveal + gentle parallax */
    gsap.from('.reveal-media .browser', {
        clipPath: 'inset(10% 10% 10% 10% round 28px)', scale: 0.94, opacity: 0, duration: 1.4, ease: 'expo.out', clearProps: 'clipPath',
        scrollTrigger: { trigger: '.featured', start: 'top 80%', once: true },
    });
    gsap.fromTo('.reveal-media', { yPercent: 6 }, {
        yPercent: -4, ease: 'none',
        scrollTrigger: { trigger: '.featured', start: 'top bottom', end: 'bottom top', scrub: true },
    });

    /* Tags pop in */
    $$('.tags').forEach(list => gsap.from(list.children, {
        y: 10, opacity: 0, scale: 0.9, duration: 0.6, ease: 'back.out(2)', stagger: 0.04,
        scrollTrigger: { trigger: list, start: 'top 92%', once: true },
    }));

    /* Artworks stagger */
    gsap.from('.art', {
        y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.artworks', start: 'top 85%', once: true },
    });

    /* Email chars */
    const mail = document.querySelector('.mail-text');
    if (mail && window.SplitText) {
        const mailSplit = SplitText.create(mail, { type: 'chars' });
        gsap.from(mailSplit.chars, {
            yPercent: 60, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.02,
            scrollTrigger: { trigger: '.mail', start: 'top 90%', once: true },
            onComplete: () => mailSplit.revert(),
        });
    }

    if (!fine) return;

    /* 3. Turntable tilts toward the cursor */
    const turntable = document.querySelector('.turntable');
    const hero = document.querySelector('.hero');
    if (turntable && hero) {
        gsap.set(turntable, { transformPerspective: 900 });
        const rx = gsap.quickTo(turntable, 'rotationX', { duration: 0.8, ease: 'power3' });
        const ry = gsap.quickTo(turntable, 'rotationY', { duration: 0.8, ease: 'power3' });
        hero.addEventListener('pointermove', event => {
            ry((event.clientX / window.innerWidth - 0.5) * 18);
            rx(-(event.clientY / window.innerHeight - 0.5) * 14);
        });
        hero.addEventListener('pointerleave', () => { rx(0); ry(0); });
    }

    /* 4. Magnetic buttons */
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

    /* 5. Cursor follower */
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
            cursor.classList.toggle('is-hover', !!event.target.closest('a, button, .track'));
        });
    }
}
