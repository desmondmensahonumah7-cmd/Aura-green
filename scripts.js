/* global trackEvent */

/* 0. Menu bar: it shrinks a little when you scroll down and returns to full size at the top.
      On a phone its links open in a side menu from the menu button. */
const navBar = document.querySelector('.nav');

if (navBar) {
    const phone = window.matchMedia('(max-width: 720px)');
    const toggle = navBar.querySelector('.nav-toggle');
    const menu = document.getElementById('site-menu');
    let compact = false;
    let waiting = false;

    /* The dark layer behind the side menu */
    const backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);

    const menuIsOpen = function () {
        return Boolean(menu) && menu.classList.contains('open');
    };
    const setMenu = function (open) {
        if (!menu || !toggle) {
            return;
        }
        menu.classList.toggle('open', open);
        backdrop.classList.toggle('open', open);
        document.body.classList.toggle('menu-open', open);
        document.documentElement.classList.toggle('menu-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    if (toggle && menu) {
        toggle.addEventListener('click', function () {
            setMenu(!menuIsOpen());
        });
        backdrop.addEventListener('click', function () {
            setMenu(false);
        });
        menu.addEventListener('click', function (e) {
            if (e.target.closest('a')) {
                setMenu(false);
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && menuIsOpen()) {
                setMenu(false);
                toggle.focus();
            }
        });
        /* If the screen grows past the phone size (for example a tablet turned sideways), close the side menu */
        phone.addEventListener('change', function () {
            setMenu(false);
        });
        /* Coming back to this page with the Back button: start with the menu closed */
        window.addEventListener('pageshow', function () {
            setMenu(false);
        });
    }

    const shrink = function () {
        waiting = false;
        const y = Math.max(0, window.scrollY);

        /* Two switch points (compact after 70px, full size again before 20px) stop the bar
           flickering when the page rests near one point */
        if (!compact && y > 70) {
            compact = true;
        } else if (compact && y < 20) {
            compact = false;
        }
        navBar.classList.toggle('scrolled', compact);
    };

    window.addEventListener('scroll', function () {
        if (!waiting) {
            waiting = true;
            window.requestAnimationFrame(shrink);
        }
    }, { passive: true });
    shrink();
}

/* 1. Gentle fade-in and movement as content enters the screen. It happens again whenever an
      item comes back into view, scrolling down or up.
      - Items start to appear just BEFORE they reach the screen, so they are ready when you get there.
      - While someone scrolls fast (a flick on a phone, the scrollbar dragged, a jump to a link) the
        movement and delays are switched off, so nothing arrives late or leaves a blank gap.
      - An item is only reset once it is well out of view, so it never flickers at the edge.
      Navigation stays native so the browser can load the next page immediately and keep back/forward working. */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealTargets = document.querySelectorAll(
    '.cards > .card, .gallery > .shot, .band-card, .area, .mission blockquote, ' +
    'section > h2, .section-intro, .about-text, .about-photo, .teaser a, .slider, .slider-cta, ' +
    '.form-card, .info-card, .cta > *'
);

if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    /* appear: from a little before the item enters the screen (top or bottom) */
    const appearObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-revealed');
            }
        });
    }, { threshold: 0, rootMargin: '12% 0px 12% 0px' });

    /* reset: only once the item is far away, ready to appear again later */
    const resetObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
                entry.target.classList.remove('is-revealed');
            }
        });
    }, { threshold: 0, rootMargin: '70% 0px 70% 0px' });

    revealTargets.forEach(function (element) {
        if (element.closest('.cards, .gallery, .teaser')) {
            const siblings = Array.from(element.parentElement.children);
            element.style.setProperty('--reveal-index', siblings.indexOf(element) % 3);
        }

        element.classList.add('scroll-reveal');
        const box = element.getBoundingClientRect();
        if (box.top < window.innerHeight * 1.12 && box.bottom > -window.innerHeight * 0.12) {
            element.classList.add('is-revealed');        /* already on or next to the first screen */
        }
        appearObserver.observe(element);
        resetObserver.observe(element);
    });

    /* Detect fast scrolling: more than about 2,000 pixels a second */
    let lastY = window.scrollY;
    let lastTime = performance.now();
    let calmTimer = null;
    window.addEventListener('scroll', function () {
        const now = performance.now();
        const distance = Math.abs(window.scrollY - lastY);
        const speed = distance / Math.max(1, now - lastTime);       /* pixels per millisecond */
        lastY = window.scrollY;
        lastTime = now;

        if (speed > 2 || distance > window.innerHeight * 0.6) {
            document.documentElement.classList.add('scrolling-fast');
        }
        window.clearTimeout(calmTimer);
        calmTimer = window.setTimeout(function () {
            document.documentElement.classList.remove('scrolling-fast');
        }, 220);
    }, { passive: true });
}

/* 1a. Photos lean gently towards the mouse on desktop and laptop screens */
if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.design-service-image, .gallery .shot img').forEach(function (img) {
        const host = img.closest('.card, .shot');
        img.classList.add('tilt');

        host.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse') {
                return;
            }
            const box = img.getBoundingClientRect();
            const x = Math.max(-0.5, Math.min(0.5, (e.clientX - box.left) / box.width - 0.5));    /* -0.5 (left) to 0.5 (right) */
            const y = Math.max(-0.5, Math.min(0.5, (e.clientY - box.top) / box.height - 0.5));    /* -0.5 (top) to 0.5 (bottom) */
            img.style.transform = 'perspective(900px) rotateX(' + (-y * 5).toFixed(2) + 'deg) ' +
                'rotateY(' + (x * 5).toFixed(2) + 'deg) scale(1.05)';
        });
        host.addEventListener('pointerleave', function () {
            img.style.transform = '';
        });
    });
}

/* Gentle magnetic tilt for the two homepage service panels. */
if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.area').forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse') return;
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.transform = 'perspective(1100px) rotateX(' + (-y * 2.2).toFixed(2) + 'deg) rotateY(' + (x * 2.2).toFixed(2) + 'deg)';
        });
        card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
}

/* 1b. Slideshow with a photo behind each slide (Home: how it works).
       Swipe or drag, use the arrows or dots, or the arrow keys. It never ends:
       after the last slide comes the first, and before the first comes the last. */
document.querySelectorAll('[data-slider]').forEach(function (slider) {
    const box = slider.querySelector('.slides');
    const slides = Array.from(box.children);
    const count = slides.length;

    if (count < 2) {
        return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const AUTOPLAY_MS = 7000;        /* how long each step stays on screen */
    const lastPlace = slides.map(function () { return null; });
    let timer = null;
    let onScreen = true;
    let index = 0;
    let dx = 0;                      /* how far the finger or mouse has dragged, in pixels */
    let tracking = false;
    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startTime = 0;

    const arrow = function (points) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" ' +
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + points + '"/></svg>';
    };

    /* Arrows and dots */
    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'slider-btn prev';
    prev.setAttribute('aria-label', 'Previous step');
    prev.innerHTML = arrow('M15 5l-7 7 7 7');

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'slider-btn next';
    next.setAttribute('aria-label', 'Next step');
    next.innerHTML = arrow('M9 5l7 7-7 7');

    const dotBox = document.createElement('div');
    dotBox.className = 'slider-dots';
    const dots = slides.map(function (slide, i) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider-dot';
        dot.setAttribute('aria-label', 'Go to step ' + (i + 1));
        dot.addEventListener('click', function () { show(i); });
        dotBox.appendChild(dot);
        return dot;
    });

    slider.appendChild(prev);
    slider.appendChild(next);
    slider.appendChild(dotBox);

    /* Keep advancing while visible; reduced-motion users get instant, not animated, transitions. */
    function schedule() {
        window.clearTimeout(timer);
        timer = null;
        const blocked = dragging || !onScreen || document.hidden;
        if (!blocked) {
            timer = window.setTimeout(function () { go(1); }, AUTOPLAY_MS);
        }
        box.setAttribute('aria-live', timer ? 'off' : 'polite');
    }

    /* Put every slide where it belongs: -1 = waiting on the left, 0 = showing, 1 = waiting on the right */
    function place(animate) {
        slides.forEach(function (slide, i) {
            const offset = (i - index + count) % count;
            const spot = offset === 0 ? 0 : (offset === 1 ? 1 : -1);
            /* a slide that jumps from one side to the other must do it unseen, so no animation */
            const jumps = lastPlace[i] !== null && Math.abs(spot - lastPlace[i]) > 1;

            slide.style.transition = (animate && !jumps && !reduceMotion) ? '' : 'none';
            slide.style.transform = 'translate3d(calc(' + (spot * 100) + '% + ' + dx + 'px), 0, 0)';
            slide.style.opacity = spot === 0 ? '1' : '0.42';
            slide.style.filter = spot === 0 ? 'blur(0)' : 'blur(8px)';
            slide.setAttribute('aria-hidden', spot === 0 ? 'false' : 'true');
            lastPlace[i] = spot;
        });
        dots.forEach(function (dot, i) {
            dot.setAttribute('aria-current', i === index ? 'true' : 'false');
        });
        schedule();                  /* every move (by hand or by itself) starts a fresh wait */
    }
    function go(step) {
        index = (index + step + count) % count;
        dx = 0;
        place(true);
    }
    function show(i) {
        index = i;
        dx = 0;
        place(true);
    }

    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });
    document.addEventListener('visibilitychange', schedule);
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            onScreen = entries[0].isIntersecting;
            schedule();
        }, { threshold: 0.35 }).observe(slider);
    }
    slider.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowLeft')  { e.preventDefault(); go(-1); }
    });

    /* Swipe on a phone, or drag with the mouse */
    box.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) {
            return;
        }
        tracking = true;
        dragging = false;
        pointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        startTime = performance.now();
        dx = 0;
    });
    box.addEventListener('pointermove', function (e) {
        if (!tracking || e.pointerId !== pointerId) {
            return;
        }
        const moved = e.clientX - startX;
        if (!dragging) {
            /* only treat it as a swipe when it is clearly sideways, so scrolling up and down still works */
            if (Math.abs(moved) > 8 && Math.abs(moved) > Math.abs(e.clientY - startY)) {
                dragging = true;
                box.classList.add('dragging');
                try { box.setPointerCapture(pointerId); } catch (err) { /* ignore */ }
            } else {
                return;
            }
        }
        dx = moved;
        place(false);
    });
    function endDrag(cancelled) {
        if (!tracking) {
            return;
        }
        tracking = false;
        if (!dragging) {
            return;
        }
        dragging = false;
        box.classList.remove('dragging');

        const width = box.clientWidth;
        const speed = dx / Math.max(1, performance.now() - startTime);     /* pixels per millisecond */
        if (!cancelled && (dx < -width * 0.18 || (speed < -0.5 && dx < -30))) {
            go(1);
        } else if (!cancelled && (dx > width * 0.18 || (speed > 0.5 && dx > 30))) {
            go(-1);
        } else {
            dx = 0;
            place(true);
        }
    }
    box.addEventListener('pointerup', function () { endDrag(false); });
    box.addEventListener('pointercancel', function () { endDrag(true); });

    place(false);
});

/* 2. Photo viewer (only runs on pages that have a gallery) */
const lightbox = document.getElementById('lightbox');

if (lightbox) {
    const photoArea = lightbox.querySelector('.lightbox-body');
    const closeButton = lightbox.querySelector('.lightbox-close');
    let opener = null;

    const openPhoto = function (button) {
        const small = button.querySelector('img');
        const big = document.createElement('img');
        big.src = small.currentSrc || small.src;
        big.alt = small.alt;
        photoArea.replaceChildren(big);
        opener = button;
        lightbox.hidden = false;
        document.body.classList.add('no-scroll');
        closeButton.focus();
    };

    const closePhoto = function () {
        if (lightbox.hidden) {
            return;
        }
        lightbox.hidden = true;
        photoArea.replaceChildren();
        document.body.classList.remove('no-scroll');
        if (opener) {
            opener.focus();
            opener = null;
        }
    };

    document.querySelectorAll('.shot-button').forEach(function (button) {
        button.addEventListener('click', function () { openPhoto(button); });
    });
    closeButton.addEventListener('click', closePhoto);
    lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox || e.target === photoArea) {
            closePhoto();
        }
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closePhoto();
        } else if (e.key === 'Tab' && !lightbox.hidden) {
            e.preventDefault();          /* the close button is the only thing to reach */
            closeButton.focus();
        }
    });
}

/* 3. Booking form: opens WhatsApp with the booking message already written */
const WHATSAPP_NUMBER = '233570604707';   /* the second WhatsApp number is 233256477120 */

/* A field that is not on the page is simply skipped, so you can add one back later
   (for example a name or email box) without changing this code */
const FIELD_MESSAGES = new Map([
    ['fullname', 'Enter your name, so we know who to reply to.'],
    ['date', 'Pick a start date that is today or later, or leave it empty.'],
    ['phone', 'Enter your phone number: 10 digits starting with 0, for example 0240000000.'],
    ['email', 'Enter a valid email address, for example name@example.com.']
]);
Array.from(FIELD_MESSAGES.keys()).forEach(function (id) {
    if (!document.getElementById(id)) {
        FIELD_MESSAGES.delete(id);
    }
});
const SERVICE_MESSAGE = 'Choose at least one service.';

/* Clean anything a visitor types before it goes into the WhatsApp message:
   remove hidden control characters, squeeze long runs of spaces and blank lines, and cap the length */
const cleanText = function (value, max) {
    return String(value || '')
        .replace(/\r\n?/g, '\n')
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .replace(/[ \t]{3,}/g, '  ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, max);
};

const form = document.getElementById('quote-form');

if (form) {
    const msg = document.getElementById('form-msg');
    const serviceBoxes = Array.from(form.querySelectorAll('input[name="service"]'));
    const serviceNote = document.getElementById('service-error');
    const dateInput = document.getElementById('date');

    /* Do not allow dates in the past */
    const today = new Date();
    dateInput.min = today.getFullYear() + '-' +
        String(today.getMonth() + 1).padStart(2, '0') + '-' +
        String(today.getDate()).padStart(2, '0');

    /* Links like contact.html?service=Crop%20production tick that service for the visitor.
       Several can be passed (?service=A&service=B), and the visitor can tick more. */
    new URLSearchParams(window.location.search).getAll('service').forEach(function (wanted) {
        serviceBoxes.forEach(function (box) {
            if (box.value.toLowerCase() === wanted.toLowerCase()) {
                box.checked = true;
            }
        });
    });

    /* At least one service must be ticked */
    const checkServices = function () {
        const bad = !serviceBoxes.some(function (box) { return box.checked; });
        serviceNote.hidden = !bad;
        serviceNote.textContent = bad ? SERVICE_MESSAGE : '';
        document.getElementById('service').setAttribute('aria-invalid', bad ? 'true' : 'false');
        return bad;
    };
    serviceBoxes.forEach(function (box) {
        box.addEventListener('change', function () {
            if (!serviceNote.hidden) {
                checkServices();
            }
        });
    });

    /* Show or clear the message under one field */
    const checkField = function (id) {
        const field = document.getElementById(id);
        const note = document.getElementById(id + '-error');
        const bad = !field.checkValidity();
        field.classList.toggle('invalid', bad);
        field.setAttribute('aria-invalid', bad ? 'true' : 'false');
        note.hidden = !bad;
        note.textContent = bad ? FIELD_MESSAGES.get(id) : '';
        return bad;
    };

    FIELD_MESSAGES.forEach(function (message, id) {
        document.getElementById(id).addEventListener('input', function () {
            if (document.getElementById(id).classList.contains('invalid')) {
                checkField(id);
            }
        });
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        let firstBad = null;

        if (checkServices()) {
            firstBad = serviceBoxes[0];
        }
        FIELD_MESSAGES.forEach(function (message, id) {
            if (checkField(id) && !firstBad) {
                firstBad = document.getElementById(id);
            }
        });

        if (firstBad) {
            msg.classList.add('error');
            msg.textContent = 'A few details need fixing before we can open WhatsApp.';
            firstBad.focus();
            return;
        }
        msg.classList.remove('error');

        /* Build the WhatsApp message: every ticked service, the start date if they gave one, phone, notes */
        const data = new FormData(form);
        const services = data.getAll('service');
        let when = '';
        if (data.get('date')) {
            const p = data.get('date').split('-');
            when = new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('en-GB', {
                day: 'numeric', month: 'long', year: 'numeric'
            });
        }

        const fullname = cleanText(data.get('fullname'), 80);
        const notes = cleanText(data.get('notes'), 1000);
        const phone = cleanText(data.get('phone'), 10);
        const email = cleanText(data.get('email'), 120);

        let text = 'Hello Auragreen Innovations,\n\n';
        if (fullname) {
            text += 'My name is ' + fullname + '.\n';
        }
        text += 'I would like to book:\n';
        services.forEach(function (service) {
            text += '- ' + service + '\n';
        });
        if (when) {
            text += '\nDate I would like you to start: ' + when + '.\n';
        }
        if (notes) {
            text += '\nDetails: ' + notes + '\n';
        }
        if (phone) {
            text += '\nMy phone number: ' + phone;
        }
        if (email) {
            text += '\nMy email: ' + email;
        }

        if (window.trackEvent) {
            trackEvent('lead', { service: services.join(', ') });
        }

        const link = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);

        msg.textContent = 'Opening WhatsApp... ';
        const again = document.createElement('a');
        again.href = link;
        again.textContent = 'Tap here if it does not open.';
        msg.appendChild(again);

        /* BACKEND: later, also send the form data to the server here. */

        form.reset();

        /* Go straight to WhatsApp (a short pause lets the tracking finish) */
        setTimeout(function () {
            window.location.href = link;
        }, 400);
    });
}

/* 4. Get the other pages ready in the background, so switching pages is instant */
const prefetched = new Set();

function prefetchPage(url) {
    if (prefetched.has(url)) {
        return;
    }
    prefetched.add(url);
    const hint = document.createElement('link');
    hint.rel = 'prefetch';
    hint.href = url;
    document.head.appendChild(hint);
}

document.querySelectorAll('a[href*=".html"]').forEach(function (link) {
    link.addEventListener('mouseenter', function () { prefetchPage(link.href); });
    link.addEventListener('touchstart', function () { prefetchPage(link.href); }, { passive: true });
});

window.addEventListener('load', function () {
    const later = window.requestIdleCallback || function (fn) { setTimeout(fn, 1500); };
    later(function () {
        ['index.html', 'design-build.html', 'agriculture.html', 'contact.html'].forEach(function (page) {
            if (!window.location.pathname.endsWith(page)) {
                prefetchPage(page);
            }
        });
    });
});

/* 5. Keep the site's files on the visitor's device (a "service worker"), so pages open
      instantly and still open on a weak connection. It only runs on the live https site,
      never on your computer while you are building, so you will not see old files by mistake. */
if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
    window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {
            /* not supported here: the site works normally without it */
        });
    });
}
