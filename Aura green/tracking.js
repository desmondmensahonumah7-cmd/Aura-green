/* global fbq, gtag */
/* ===== Visitor tracking: Meta (Facebook) Pixel and Google Analytics =====

   Both are OFF until you paste an ID below. While both are empty nothing is loaded
   and no cookie notice is shown.

   META_PIXEL_ID        the client's Pixel ID, from his Meta Events Manager, e.g. '123456789012345'
   GA_MEASUREMENT_ID    the client's Google Analytics ID, e.g. 'G-XXXXXXXXXX'

   What it records (only after the visitor taps Accept on the cookie notice):
   - every page view
   - which service a visitor looked at (service_view)
   - which "Book this service" button they tapped (service_click)
   - when they book a service on the contact page (lead)
   - when they tap a phone, WhatsApp or email link (contact_click)
   Only service names are sent. Names, phone numbers and messages are never sent. */

const META_PIXEL_ID = '';
const GA_MEASUREMENT_ID = '';

(function () {
    window.trackEvent = function () {};

    if (!META_PIXEL_ID && !GA_MEASUREMENT_ID) {
        return;
    }

    const CONSENT_KEY = 'auragreen-consent';
    let loaded = false;

    function getConsent() {
        try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
    }
    function setConsent(value) {
        try { localStorage.setItem(CONSENT_KEY, value); } catch (e) { /* ignore */ }
    }

    /* Load the Meta Pixel and Google Analytics (only after consent) */
    function loadTrackers() {
        if (loaded) {
            return;
        }
        loaded = true;

        if (META_PIXEL_ID) {
            !function (f, b, e, v, n, t, s) {
                if (f.fbq) return;
                n = f.fbq = function () {
                    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
                };
                if (!f._fbq) f._fbq = n;
                n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
                t = b.createElement(e); t.async = true; t.src = v;
                s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
            }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', META_PIXEL_ID);
            fbq('track', 'PageView');
        }

        if (GA_MEASUREMENT_ID) {
            const tag = document.createElement('script');
            tag.async = true;
            tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID;
            document.head.appendChild(tag);
            window.dataLayer = window.dataLayer || [];
            window.gtag = function () { window.dataLayer.push(arguments); };
            gtag('js', new Date());
            gtag('config', GA_MEASUREMENT_ID);
        }

        /* From now on, events are sent */
        window.trackEvent = function (name, data) {
            data = data || {};

            if (META_PIXEL_ID && window.fbq) {
                if (name === 'service_view') {
                    fbq('track', 'ViewContent', { content_name: data.service, content_category: data.group });
                } else if (name === 'service_click') {
                    fbq('trackCustom', 'ServiceRequestClick', { content_name: data.service });
                } else if (name === 'lead') {
                    fbq('track', 'Lead', { content_name: data.service });
                } else if (name === 'contact_click') {
                    fbq('track', 'Contact', { method: data.method });
                }
            }

            if (GA_MEASUREMENT_ID && window.gtag) {
                if (name === 'service_view') {
                    gtag('event', 'view_item', { items: [{ item_name: data.service, item_category: data.group }] });
                } else if (name === 'service_click') {
                    gtag('event', 'select_item', { items: [{ item_name: data.service }] });
                } else if (name === 'lead') {
                    gtag('event', 'generate_lead', { service: data.service });
                } else if (name === 'contact_click') {
                    gtag('event', 'contact_click', { method: data.method });
                }
            }
        };
    }

    /* Cookie notice */
    function showNotice() {
        const box = document.createElement('div');
        box.className = 'consent';
        box.setAttribute('role', 'region');
        box.setAttribute('aria-label', 'Cookie notice');
        const note = document.createElement('p');
        note.textContent = 'We use cookies to see which services visitors look at, so we can improve our website. No personal details are shared.';
        box.appendChild(note);

        const yes = document.createElement('button');
        yes.className = 'btn btn-small';
        yes.type = 'button';
        yes.textContent = 'Accept';
        yes.addEventListener('click', function () {
            setConsent('yes');
            loadTrackers();
            box.remove();
        });

        const no = document.createElement('button');
        no.className = 'btn btn-small btn-outline';
        no.type = 'button';
        no.textContent = 'Decline';
        no.addEventListener('click', function () {
            setConsent('no');
            box.remove();
        });

        box.appendChild(yes);
        box.appendChild(no);
        document.body.appendChild(box);
    }

    document.addEventListener('DOMContentLoaded', function () {
        const consent = getConsent();
        if (consent === 'yes') {
            loadTrackers();
        } else if (consent !== 'no') {
            showNotice();
        }

        /* A service counts as viewed when most of it is on screen */
        const seen = new Set();
        const watcher = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                const name = entry.target.getAttribute('data-track-service');
                if (entry.isIntersecting && !seen.has(name)) {
                    seen.add(name);
                    window.trackEvent('service_view', {
                        service: name,
                        group: document.title.split('|')[0].trim()
                    });
                }
            });
        }, { threshold: 0.6 });
        document.querySelectorAll('[data-track-service]').forEach(function (el) {
            watcher.observe(el);
        });

        /* Taps on request buttons and on phone, WhatsApp and email links */
        document.addEventListener('click', function (e) {
            const link = e.target.closest('a');
            if (!link) {
                return;
            }
            const href = link.getAttribute('href') || '';

            if (href.indexOf('contact.html?service=') !== -1) {
                const service = new URLSearchParams(href.split('?')[1]).get('service');
                window.trackEvent('service_click', { service: service });
            } else if (href.indexOf('tel:') === 0) {
                window.trackEvent('contact_click', { method: 'phone' });
            } else if (href.indexOf('wa.me') !== -1) {
                window.trackEvent('contact_click', { method: 'whatsapp' });
            } else if (href.indexOf('mailto:') === 0) {
                window.trackEvent('contact_click', { method: 'email' });
            }
        });
    });
})();
