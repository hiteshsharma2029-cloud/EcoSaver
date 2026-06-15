/**
 * Shared utilities for EcoSaver / EnergyWatch pages.
 *
 * Provides:
 *  - Theme toggling with localStorage persistence
 *  - SPA-style page navigation with progress bar
 *  - Mobile menu toggle
 *  - Navbar scroll effect
 *  - Scroll progress indicator
 *  - IntersectionObserver-based scroll animations
 *  - Keyboard and swipe navigation between pages
 */

/* ===========================
   Theme Management
   =========================== */

/**
 * Initializes the theme system.
 * Reads saved preference from localStorage and applies it.
 * Attaches a click listener to the toggle button.
 *
 * @param {Object} options
 * @param {string} options.toggleId - ID of the theme toggle button
 * @param {string} options.iconSelector - CSS selector for the icon element inside the toggle
 * @param {Function} [options.onThemeChange] - Callback invoked after theme changes (receives newTheme)
 */
function initTheme({ toggleId = 'themeToggle', iconSelector = '.theme-icon', onThemeChange } = {}) {
    const toggle = document.getElementById(toggleId);
    if (!toggle) return;

    const iconEl = toggle.querySelector(iconSelector) || document.getElementById('themeIcon');
    const html = document.documentElement;

    const savedTheme = localStorage.getItem('theme') || 'light';
    html.setAttribute('data-theme', savedTheme);
    setThemeIcon(iconEl, savedTheme);

    toggle.addEventListener('click', () => {
        const current = html.getAttribute('data-theme');
        const next = current === 'light' ? 'dark' : 'light';
        html.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        setThemeIcon(iconEl, next);
        if (typeof onThemeChange === 'function') onThemeChange(next);
    });
}

function setThemeIcon(el, theme) {
    if (el) el.textContent = theme === 'light' ? '🌙' : '☀️';
}

/* ===========================
   Page Navigation
   =========================== */

/**
 * Initializes SPA-style page navigation.
 *
 * @param {Object} options
 * @param {string} options.linkSelector - CSS selector for nav links
 * @param {string} options.pageSelector - CSS selector for page containers
 * @param {string} [options.progressBarId] - ID of the progress bar element
 * @param {Function} [options.onPageChange] - Callback invoked after page changes (receives pageId)
 */
function initNavigation({ linkSelector = '.nav-link', pageSelector = '.page', progressBarId = 'progressBar', onPageChange } = {}) {
    const navLinks = document.querySelectorAll(linkSelector);
    const pages = document.querySelectorAll(pageSelector);
    const progressBar = document.getElementById(progressBarId);

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetPage = link.getAttribute('data-page');

            if (progressBar) {
                progressBar.style.width = '0%';
                progressBar.style.transition = 'width 0.5s ease';
                setTimeout(() => { progressBar.style.width = '100%'; }, 10);
            }

            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            setTimeout(() => {
                pages.forEach(page => {
                    page.classList.remove('active');
                    if (page.id === targetPage) {
                        page.classList.add('active');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        if (typeof onPageChange === 'function') {
                            setTimeout(() => onPageChange(targetPage), 300);
                        }
                    }
                });

                if (progressBar) {
                    setTimeout(() => {
                        progressBar.style.transition = 'width 0.3s ease, opacity 0.3s ease';
                        progressBar.style.opacity = '0';
                        setTimeout(() => {
                            progressBar.style.width = '0%';
                            progressBar.style.opacity = '1';
                        }, 300);
                    }, 100);
                }
            }, 200);

            // Close mobile menu
            const navLinksContainer = document.getElementById('navLinks');
            if (navLinksContainer) navLinksContainer.classList.remove('active');
        });
    });
}

/* ===========================
   Mobile Menu
   =========================== */

function initMobileMenu(toggleId = 'menuToggle', navContainerId = 'navLinks') {
    const menuToggle = document.getElementById(toggleId);
    const navLinksContainer = document.getElementById(navContainerId);
    if (!menuToggle || !navLinksContainer) return;

    menuToggle.addEventListener('click', () => {
        navLinksContainer.classList.toggle('active');
    });
}

/* ===========================
   Navbar Scroll Effect
   =========================== */

function initNavbarScroll(navbarId = 'navbar') {
    const navbar = document.getElementById(navbarId);
    if (!navbar) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
}

/* ===========================
   Scroll Progress Indicator
   =========================== */

function initScrollProgress(progressId = 'scrollProgress') {
    const scrollProgress = document.getElementById(progressId);
    if (!scrollProgress) return;

    window.addEventListener('scroll', () => {
        const activePage = document.querySelector('.page.active');
        if (activePage) {
            const windowHeight = window.innerHeight;
            const documentHeight = activePage.scrollHeight;
            const scrollTop = window.scrollY;
            const scrollPercent = (scrollTop / (documentHeight - windowHeight)) * 100;
            scrollProgress.style.width = Math.min(scrollPercent, 100) + '%';
        }
    });
}

/* ===========================
   Scroll Animations (IntersectionObserver)
   =========================== */

function initScrollAnimations(selectors = '.fade-in-up, .card, .solution-card, .helpline-card') {
    const observerOptions = {
        threshold: 0.15,
        rootMargin: '0px 0px -80px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                if (entry.target.classList.contains('card')) {
                    entry.target.style.animation = 'slideUp 0.6s ease forwards';
                }
            }
        });
    }, observerOptions);

    document.querySelectorAll(selectors).forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
}

/* ===========================
   Keyboard & Swipe Navigation
   =========================== */

function initKeyboardNav(linkSelector = '.nav-link', pageSelector = '.page') {
    const navLinks = document.querySelectorAll(linkSelector);
    const pages = document.querySelectorAll(pageSelector);

    document.addEventListener('keydown', (e) => {
        const currentPage = document.querySelector('.page.active');
        const currentIndex = Array.from(pages).indexOf(currentPage);

        if (e.key === 'ArrowRight' && currentIndex < pages.length - 1) {
            navLinks[currentIndex + 1].click();
        } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
            navLinks[currentIndex - 1].click();
        }
    });
}

function initSwipeNav(linkSelector = '.nav-link', pageSelector = '.page') {
    const navLinks = document.querySelectorAll(linkSelector);
    const pages = document.querySelectorAll(pageSelector);
    let touchStartX = 0;
    let touchEndX = 0;

    function handleSwipe() {
        const swipeThreshold = 100;
        const diff = touchStartX - touchEndX;

        if (Math.abs(diff) > swipeThreshold) {
            const currentPage = document.querySelector('.page.active');
            const currentIndex = Array.from(pages).indexOf(currentPage);

            if (diff > 0 && currentIndex < pages.length - 1) {
                navLinks[currentIndex + 1].click();
            } else if (diff < 0 && currentIndex > 0) {
                navLinks[currentIndex - 1].click();
            }
        }
    }

    document.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    });

    document.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    });
}

/* ===========================
   Parallax Headers
   =========================== */

function initParallaxHeaders() {
    window.addEventListener('scroll', () => {
        const scrolled = window.pageYOffset;
        document.querySelectorAll('.page-header').forEach(header => {
            if (header.getBoundingClientRect().top < window.innerHeight) {
                header.style.transform = `translateY(${scrolled * 0.1}px)`;
            }
        });
    });
}

/* ===========================
   Easing Utility
   =========================== */

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

/* ===========================
   Animated Counter
   =========================== */

function animateCounter(element, target, duration = 2000, suffix = '') {
    const startTime = Date.now();

    function update() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeProgress = easeOutCubic(progress);
        const current = Math.round(target * easeProgress);

        element.textContent = current + suffix;

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.textContent = target + suffix;
        }
    }

    update();
}
