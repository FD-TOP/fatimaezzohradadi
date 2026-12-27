/* ===== MOTION — scroll fluide + révélations (inspiration LuminaProd / Alizyo) ===== */
(function () {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.__portfolioMotion = true;

    const curtain = document.createElement('div');
    curtain.className = 'page-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = '<span>FD</span>';
    document.body.appendChild(curtain);

    const grain = document.createElement('div');
    grain.className = 'page-grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);

    let lenis = null;

    function startLenis() {
        if (reduceMotion || typeof Lenis === 'undefined') return;
        lenis = new Lenis({
            lerp: 0.09,
            smoothWheel: true,
            wheelMultiplier: 1,
            touchMultiplier: 1.15,
            syncTouch: false
        });
        window.__lenis = lenis;
        document.documentElement.classList.add('lenis', 'lenis-smooth');

        function raf(time) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);

        lenis.on('scroll', onScrollFrame);
    }

    function scrollToTarget(target, immediate) {
        if (lenis) {
            lenis.scrollTo(target, { offset: 0, immediate: !!immediate, duration: 1.15 });
            return;
        }
        if (typeof target === 'number') {
            window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' });
        } else if (target && target.scrollIntoView) {
            target.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth' });
        }
    }

    window.portfolioScrollTo = scrollToTarget;

    function onScrollFrame() {
        updateWordReveal();
        updateHeroParallax();
        updateProjectParallax();
        updateProjectRail();
        revealVisible();
    }

    function playCurtainIn() {
        if (reduceMotion) {
            curtain.classList.add('is-gone');
            document.documentElement.classList.add('is-ready');
            return;
        }
        requestAnimationFrame(() => {
            curtain.classList.add('is-open');
            document.documentElement.classList.add('is-ready');
        });
        setTimeout(() => curtain.classList.add('is-gone'), 1100);
    }

    function isInternalLink(anchor) {
        if (!anchor || !anchor.getAttribute) return false;
        const href = anchor.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return false;
        if (anchor.target === '_blank' || anchor.hasAttribute('download')) return false;
        try {
            const url = new URL(anchor.href, location.href);
            return url.origin === location.origin;
        } catch (_) {
            return false;
        }
    }

    function bindPageTransitions() {
        document.addEventListener('click', (e) => {
            const anchor = e.target.closest('a');
            if (!isInternalLink(anchor) || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const url = new URL(anchor.href, location.href);
            if (url.pathname === location.pathname && url.search === location.search) return;
            e.preventDefault();
            if (reduceMotion) {
                location.href = url.href;
                return;
            }
            curtain.classList.remove('is-gone', 'is-open');
            curtain.classList.add('is-leaving');
            setTimeout(() => { location.href = url.href; }, 620);
        });
    }

    function splitTitle(el) {
        if (!el) return;
        const target = el.matches('.hero-title') ? el : (el.querySelector('[data-i18n]') || el);
        if (target.dataset.splitReady === '1') return;
        if (target.querySelector('br, .text-grad') || target.classList.contains('text-grad')) {
            target.classList.add('mo-hero-in');
            target.dataset.splitReady = '1';
            return;
        }
        const text = target.textContent.trim();
        if (!text) return;
        target.dataset.splitReady = '1';
        target.classList.add('mo-split');
        target.setAttribute('aria-label', text);
        target.innerHTML = text.split(/(\s+)/).map((part) => {
            if (/^\s+$/.test(part)) return part;
            return `<span class="mo-word"><span>${part}</span></span>`;
        }).join('');
    }

    function prepareReveals() {
        document.querySelectorAll('[data-aos]').forEach((el) => {
            const kind = el.getAttribute('data-aos') || 'fade-up';
            const delay = el.getAttribute('data-aos-delay');
            el.classList.add('mo-reveal');
            if (kind === 'fade-right') el.classList.add('mo-from-left');
            else if (kind === 'fade-left') el.classList.add('mo-from-right');
            else if (kind === 'zoom-in') el.classList.add('mo-zoom');
            if (delay) el.style.setProperty('--mo-delay', `${Number(delay)}ms`);
            el.removeAttribute('data-aos');
            el.removeAttribute('data-aos-delay');
            el.removeAttribute('data-aos-duration');
        });

        document.querySelectorAll('.page-hero-title, .section-title, .hero-title').forEach(splitTitle);
    }

    function revealVisible() {
        const limit = window.innerHeight * 0.92;
        document.querySelectorAll('.mo-reveal:not(.is-in), .mo-split:not(.is-in), .mo-hero-in:not(.is-in)').forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < limit && rect.bottom > 40) el.classList.add('is-in');
        });
    }

    function observeReveals() {
        const nodes = document.querySelectorAll('.mo-reveal, .mo-split, .mo-hero-in');
        if (reduceMotion) {
            nodes.forEach((el) => el.classList.add('is-in'));
            return;
        }
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-in');
                io.unobserve(entry.target);
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
        nodes.forEach((el) => io.observe(el));
        revealVisible();
    }

    function wrapWords(el) {
        if (!el || el.dataset.wordsReady === '1') return;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        const texts = [];
        while (walker.nextNode()) texts.push(walker.currentNode);
        texts.forEach((node) => {
            const value = node.nodeValue;
            if (!value || !value.trim()) return;
            const frag = document.createDocumentFragment();
            value.split(/(\s+)/).forEach((part) => {
                if (!part) return;
                if (/^\s+$/.test(part)) {
                    frag.appendChild(document.createTextNode(part));
                    return;
                }
                const span = document.createElement('span');
                span.className = 'mo-rw';
                span.textContent = part;
                frag.appendChild(span);
            });
            node.parentNode.replaceChild(frag, node);
        });
        el.dataset.wordsReady = '1';
        el.classList.add('mo-words');
    }

    function prepareWordReveal() {
        document.querySelectorAll('#about [data-i18n-html], #about [data-i18n]').forEach(wrapWords);
    }

    function updateWordReveal() {
        const block = document.querySelector('#about .mo-words');
        if (!block) return;
        const words = block.parentElement.querySelectorAll('.mo-rw');
        if (!words.length) return;
        const rect = block.parentElement.getBoundingClientRect();
        const start = window.innerHeight * 0.82;
        const end = window.innerHeight * 0.28;
        const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end + rect.height * 0.35)));
        const lit = Math.floor(progress * words.length);
        words.forEach((word, i) => word.classList.toggle('is-on', i <= lit));
    }

    function updateHeroParallax() {
        const hero = document.getElementById('home');
        if (!hero || reduceMotion) return;
        const y = Math.min(window.scrollY, window.innerHeight);
        hero.style.setProperty('--hero-shift', `${y * 0.22}px`);
        hero.style.setProperty('--hero-fade', `${Math.max(0.35, 1 - y / (window.innerHeight * 1.05))}`);
    }

    function updateProjectParallax() {
        if (reduceMotion) return;
        document.querySelectorAll('.proj-card:not(.hidden) .proj-img').forEach((img) => {
            const wrap = img.closest('.proj-img-wrap');
            if (!wrap) return;
            const rect = wrap.getBoundingClientRect();
            const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
            const shift = (progress - 0.5) * 28;
            img.style.transform = `translateY(${shift}px) scale(1.08)`;
        });
    }

    function initHeroCanvas() {
        const hero = document.getElementById('home');
        if (!hero || reduceMotion) return;
        const canvas = document.createElement('canvas');
        canvas.id = 'hero-wind';
        canvas.setAttribute('aria-hidden', 'true');
        hero.prepend(canvas);
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0, particles = [];
        const colors = ['rgba(255,45,117,0.55)', 'rgba(188,19,254,0.45)', 'rgba(255,255,255,0.28)'];

        function resize() {
            w = canvas.width = hero.clientWidth;
            h = canvas.height = hero.clientHeight;
            const count = Math.min(90, Math.floor((w * h) / 18000));
            particles = Array.from({ length: count }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                z: 0.35 + Math.random() * 0.9,
                c: colors[Math.floor(Math.random() * colors.length)]
            }));
        }

        function tick() {
            ctx.clearRect(0, 0, w, h);
            particles.forEach((p) => {
                p.x += 0.35 * p.z;
                p.y += 0.12 * p.z;
                if (p.x > w + 8) p.x = -8;
                if (p.y > h + 8) p.y = -8;
                ctx.fillStyle = p.c;
                ctx.fillRect(p.x, p.y, 1.4 * p.z, 1.4 * p.z);
            });
            requestAnimationFrame(tick);
        }

        resize();
        window.addEventListener('resize', resize);
        tick();
    }

    function marqueeItems() {
        if (document.getElementById('home')) {
            return ['Développement web', 'UX/UI', 'React', 'Figma', 'Sites vitrines', 'Applications', 'JavaScript', 'PHP', 'Design'];
        }
        if (document.getElementById('projectGrid')) {
            return ['SynAppco', 'ALIZYO', 'LuminaProd', 'ThaiJap', 'LA FAKH', 'KapAvenir', 'Portfolio', 'UX/UI'];
        }
        return ['Fatima Ezzohra Dadi', 'Développement web', 'UX/UI', 'Alternance SynAppco', 'Master MAALSI', 'Freelance'];
    }

    function initMarquee() {
        if (document.querySelector('.mo-marquee')) return;
        const items = marqueeItems();
        const track = items.concat(items).map((item) => `<span>${item}</span>`).join('<i></i>');
        const bar = document.createElement('div');
        bar.className = 'mo-marquee';
        bar.setAttribute('aria-hidden', 'true');
        bar.innerHTML = `<div class="mo-marquee-track">${track}</div>`;
        const hero = document.getElementById('home') || document.querySelector('.page-hero');
        if (hero) hero.after(bar);
    }

    function initProjectShowcase() {
        const grid = document.getElementById('projectGrid');
        if (!grid) return;
        document.body.classList.add('projets-page');
        const hero = document.querySelector('.page-hero');
        if (hero) hero.classList.add('page-hero-cine');

        const cards = [...grid.querySelectorAll('.proj-card')];
        cards.forEach((card, index) => {
            card.dataset.index = String(index + 1).padStart(2, '0');
            if (!card.querySelector('.proj-index')) {
                const badge = document.createElement('span');
                badge.className = 'proj-index';
                badge.textContent = card.dataset.index;
                card.querySelector('.proj-img-wrap')?.appendChild(badge);
            }
        });

        if (!document.querySelector('.proj-rail')) {
            const rail = document.createElement('nav');
            rail.className = 'proj-rail';
            rail.setAttribute('aria-label', 'Projets');
            rail.innerHTML = cards.map((card) => {
                const title = card.querySelector('.proj-title')?.textContent?.trim() || 'Projet';
                return `<button type="button" data-index="${card.dataset.index}"><span>${card.dataset.index}</span>${title}</button>`;
            }).join('');
            const layout = document.createElement('div');
            layout.className = 'proj-layout';
            grid.before(layout);
            layout.appendChild(rail);
            layout.appendChild(grid);
            rail.addEventListener('click', (e) => {
                const btn = e.target.closest('button');
                if (!btn) return;
                const card = cards.find((item) => item.dataset.index === btn.dataset.index);
                if (card) scrollToTarget(card);
            });
        }
        document.querySelectorAll('.filter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                requestAnimationFrame(() => {
                    updateProjectRail();
                    revealVisible();
                    if (lenis) lenis.resize();
                });
            });
        });
        updateProjectRail();
    }

    function updateProjectRail() {
        const rail = document.querySelector('.proj-rail');
        if (!rail) return;
        const cards = [...document.querySelectorAll('.proj-card:not(.hidden)')];
        let current = cards[0];
        cards.forEach((card) => {
            if (card.getBoundingClientRect().top < window.innerHeight * 0.42) current = card;
        });
        rail.querySelectorAll('button').forEach((btn) => {
            const card = document.querySelector(`.proj-card[data-index="${btn.dataset.index}"]`);
            btn.hidden = !card || card.classList.contains('hidden');
            btn.classList.toggle('is-active', current && btn.dataset.index === current.dataset.index);
        });
    }

    function bindAnchors() {
        document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
            anchor.addEventListener('click', (e) => {
                const id = anchor.getAttribute('href');
                if (!id || id === '#') return;
                const target = document.querySelector(id);
                if (!target) return;
                e.preventDefault();
                scrollToTarget(target);
            });
        });
    }

    function refreshAfterLang() {
        document.querySelectorAll('.page-hero-title, .section-title').forEach((el) => {
            const target = el.querySelector('[data-i18n]') || el;
            target.dataset.splitReady = '0';
            splitTitle(el);
            target.classList.add('is-in');
        });
        document.querySelectorAll('#about .mo-words').forEach((el) => {
            el.dataset.wordsReady = '0';
            el.classList.remove('mo-words');
        });
        prepareWordReveal();
        updateWordReveal();
        const rail = document.querySelector('.proj-rail');
        if (rail) {
            rail.querySelectorAll('button').forEach((btn) => {
                const card = document.querySelector(`.proj-card[data-index="${btn.dataset.index}"]`);
                const title = card?.querySelector('.proj-title')?.textContent?.trim();
                if (title) btn.innerHTML = `<span>${btn.dataset.index}</span>${title}`;
            });
        }
    }

    function syncLenisLock() {
        if (!lenis) return;
        const locked = document.body.classList.contains('modal-open')
            || document.getElementById('navbarNav')?.classList.contains('show');
        if (locked) lenis.stop();
        else lenis.start();
    }

    document.addEventListener('DOMContentLoaded', () => {
        prepareReveals();
        prepareWordReveal();
        initHeroCanvas();
        initMarquee();
        initProjectShowcase();
        startLenis();
        observeReveals();
        bindPageTransitions();
        bindAnchors();
        playCurtainIn();
        updateWordReveal();
        updateHeroParallax();
        updateProjectParallax();

        if (!lenis) {
            window.addEventListener('scroll', onScrollFrame, { passive: true });
        }

        document.addEventListener('portfolio:lang', refreshAfterLang);

        const modal = document.getElementById('projectModal');
        if (modal) modal.setAttribute('data-lenis-prevent', '');
        document.querySelector('.project-modal-body')?.setAttribute('data-lenis-prevent', '');
        document.getElementById('navbarNav')?.setAttribute('data-lenis-prevent', '');

        const lockObserver = new MutationObserver(syncLenisLock);
        lockObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        const nav = document.getElementById('navbarNav');
        if (nav) lockObserver.observe(nav, { attributes: true, attributeFilter: ['class'] });
    });
})();
