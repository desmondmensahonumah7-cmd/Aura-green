/* ===== Site-wide colour theme =====

   SITE_THEME         the colours the whole site uses. Choose one of:
                      'theme-green'  (green and gold)
                      'theme-navy'   (navy and copper)
                      'theme-teal'   (charcoal and teal)
                      'theme-sand'   (slate and sand)

   SHOW_THEME_PICKER  true  = a small colour button appears at the top left of every page.
                              Tap it, pick a colour, and the whole site changes while you browse.
                      false = no button. Set it to false when the colours are decided.

   The colours themselves are in style.css. */

const SITE_THEME = 'theme-green';
const SHOW_THEME_PICKER = true;

const THEMES = [
    { id: 'theme-green', label: 'Green & Gold',    main: '#1e4d2b', accent: '#f2a93b' },
    { id: 'theme-navy',  label: 'Navy & Copper',   main: '#14263f', accent: '#e08b4f' },
    { id: 'theme-teal',  label: 'Charcoal & Teal', main: '#1f2a30', accent: '#3cc2b8' },
    { id: 'theme-sand',  label: 'Slate & Sand',    main: '#2f4157', accent: '#d8bf94' }
    /* later: add  { id: 'theme-christmas', label: 'Christmas', main: '#8b1a1a', accent: '#f4c542' }
       (and switch on .theme-christmas in style.css) */
];

/* Pick the theme before the page is drawn, so there is no flash of the wrong colours */
let currentTheme = SITE_THEME;

if (SHOW_THEME_PICKER) {
    try {
        const saved = localStorage.getItem('auragreen-theme');
        if (saved && THEMES.some(function (t) { return t.id === saved; })) {
            currentTheme = saved;
        }
    } catch (e) {
        /* storage not available: use SITE_THEME */
    }
}
document.documentElement.className = currentTheme;

/* The colour of the phone's browser bar follows the theme */
function setBarColour(themeId) {
    const theme = THEMES.find(function (t) { return t.id === themeId; });
    const tag = document.querySelector('meta[name="theme-color"]');
    if (theme && tag) {
        tag.setAttribute('content', theme.main);
    }
}
setBarColour(currentTheme);

/* Show the opening animation only on the first page of a visit.
   After that, pages appear straight away. */
try {
    if (sessionStorage.getItem('auragreen-seen')) {
        document.documentElement.classList.add('seen');
    }
    sessionStorage.setItem('auragreen-seen', '1');
} catch (e) {
    /* storage not available: always show the animation */
}

/* The colour button and its pop-up menu */
document.addEventListener('DOMContentLoaded', function () {
    if (!SHOW_THEME_PICKER) {
        return;
    }

    const brand = document.querySelector('.nav-brand');
    if (!brand) {
        return;
    }

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'theme-toggle';
    toggle.setAttribute('aria-label', 'Change colours');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-haspopup', 'true');

    const menu = document.createElement('div');
    menu.className = 'theme-menu';
    menu.setAttribute('role', 'group');
    menu.setAttribute('aria-label', 'Choose a colour theme');

    const name = document.createElement('p');
    menu.appendChild(name);

    const swatches = document.createElement('div');
    swatches.className = 'theme-swatches';
    menu.appendChild(swatches);

    function show(theme) {
        name.textContent = theme.label;
    }
    function close() {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
    }

    THEMES.forEach(function (theme) {
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = 'theme-swatch';
        swatch.title = theme.label;
        swatch.setAttribute('aria-label', theme.label);
        swatch.style.background = 'linear-gradient(135deg, ' + theme.main + ' 50%, ' + theme.accent + ' 50%)';
        swatch.classList.toggle('on', theme.id === currentTheme);
        if (theme.id === currentTheme) {
            show(theme);
        }

        swatch.addEventListener('mouseenter', function () { show(theme); });
        swatch.addEventListener('click', function () {
            THEMES.forEach(function (t) {
                document.documentElement.classList.remove(t.id);
            });
            document.documentElement.classList.add(theme.id);
            currentTheme = theme.id;
            setBarColour(theme.id);
            try {
                localStorage.setItem('auragreen-theme', theme.id);
            } catch (e) {
                /* ignore */
            }
            swatches.querySelectorAll('.theme-swatch').forEach(function (s) {
                s.classList.toggle('on', s === swatch);
            });
            show(theme);
            setTimeout(close, 350);
        });

        swatches.appendChild(swatch);
    });

    toggle.addEventListener('click', function (e) {
        e.stopPropagation();
        const open = menu.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open);
    });

    /* Close when tapping anywhere else, or pressing Escape */
    document.addEventListener('click', function (e) {
        if (!menu.contains(e.target)) {
            close();
        }
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            close();
        }
    });

    brand.insertBefore(toggle, brand.firstChild);
    brand.appendChild(menu);
});

/* Load the heading font without holding up the page (replaces the inline onload in the HTML) */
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