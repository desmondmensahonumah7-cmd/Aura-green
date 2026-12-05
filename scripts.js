/* global trackEvent */

/* 0. Make the menu bar a little smaller once you scroll down */
const navBar = document.querySelector('.nav');

if (navBar) {
    let compact = false;
    let waiting = false;

    const shrink = function () {
        waiting = false;
        const y = window.scrollY;

        /* Two switch points (shrink after 70px, grow back before 20px) stop the bar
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

/* 1. Reveal portfolio content as it enters view. Keep navigation native so the
      browser can load the next page immediately and preserve back/forward behavior. */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealTargets = document.querySelectorAll(
    '.cards > .card, .gallery > .shot, .steps > .step, .band-card, .area, .mission blockquote'
);

if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-revealed');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });

    revealTargets.forEach(function (element) {
        if (element.closest('.cards, .gallery, .steps')) {
            const siblings = Array.from(element.parentElement.children);
            element.style.setProperty('--reveal-index', siblings.indexOf(element));
        }

        element.classList.add('scroll-reveal');
        if (element.getBoundingClientRect().top < window.innerHeight * 0.9) {
            element.classList.add('is-revealed');
        } else {
            revealObserver.observe(element);
        }
    });
}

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

const FIELD_MESSAGES = new Map([
    ['fullname', 'Enter your name, so we know who to reply to.'],
    ['service', 'Choose the service you want to book.'],
    ['date', 'Pick the day you want us to start (today or later).'],
    ['phone', 'Enter 10 digits starting with 0, for example 0240000000.'],
    ['email', 'Enter a valid email address, for example name@example.com.']
]);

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
    const serviceSelect = document.getElementById('service');
    const dateInput = document.getElementById('date');

    /* Do not allow dates in the past */
    const today = new Date();
    dateInput.min = today.getFullYear() + '-' +
        String(today.getMonth() + 1).padStart(2, '0') + '-' +
        String(today.getDate()).padStart(2, '0');

    /* Links like contact.html?service=Crop%20production pre-select the service */
    const wantedService = new URLSearchParams(window.location.search).get('service');
    if (wantedService) {
        Array.from(serviceSelect.options).forEach(function (opt) {
            if (opt.text.toLowerCase() === wantedService.toLowerCase()) {
                serviceSelect.value = opt.value;
            }
        });
    }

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

        /* Build the WhatsApp message: name, service, start date and their own words */
        const data = new FormData(form);
        const p = data.get('date').split('-');
        const when = new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('en-GB', {
            day: 'numeric', month: 'long', year: 'numeric'
        });

        const fullname = cleanText(data.get('fullname'), 80);
        const notes = cleanText(data.get('notes'), 1000);
        const phone = cleanText(data.get('phone'), 10);
        const email = cleanText(data.get('email'), 120);

        let text = 'Hello Auragreen Innovations,\n\n';
        text += 'My name is ' + fullname + '.\n';
        text += 'I would like to book this service: ' + data.get('service') + '.\n';
        text += 'Date I would like you to start: ' + when + '.\n';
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
            trackEvent('lead', { service: data.get('service') });
        }

        const link = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);

        msg.textContent = 'Opening WhatsApp with your booking... ';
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