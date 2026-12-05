/* Fixed brand colours, opening animation and heading font. */

/* Click-jacking guard: if another website shows this site inside its own frame,
   hide it and try to break out. */
if (window.top !== window.self) {
    document.documentElement.style.display = 'none';
    try {
        window.top.location = window.self.location.href;
    } catch (e) {
        /* stays hidden */
    }
}

try {
    if (sessionStorage.getItem('auragreen-seen')) {
        document.documentElement.classList.add('seen');
    }
    sessionStorage.setItem('auragreen-seen', '1');
} catch (e) {
    /* Storage may be unavailable; the site remains usable. */
}

(function () {
    const font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;800&display=swap';
    font.media = 'print';
    font.addEventListener('load', function () {
        font.media = 'all';
    });
    document.head.appendChild(font);
})();