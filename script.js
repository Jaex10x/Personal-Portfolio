const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ========== TYPING ANIMATION ==========
const titles = [
    'Full Stack Developer',
    'Frontend Developer',
    'Backend Developer',
    'Mobile App Developer',
    'Security-minded Engineer'
];

const typedTextEl = document.getElementById('typed-text');
let titleIndex = 0;
let charIndex = titles[0].length; // start fully typed so the role is readable immediately
let isDeleting = true;
const TYPING_SPEED = 75;
const DELETING_SPEED = 35;
const PAUSE_AFTER_TYPE = 2200;
const PAUSE_AFTER_DELETE = 400;

function type() {
    const currentTitle = titles[titleIndex];

    if (!isDeleting) {
        charIndex++;
        typedTextEl.textContent = currentTitle.substring(0, charIndex);
        if (charIndex === currentTitle.length) {
            isDeleting = true;
            setTimeout(type, PAUSE_AFTER_TYPE);
            return;
        }
        setTimeout(type, TYPING_SPEED);
    } else {
        charIndex--;
        typedTextEl.textContent = currentTitle.substring(0, charIndex);
        if (charIndex === 0) {
            isDeleting = false;
            titleIndex = (titleIndex + 1) % titles.length;
            setTimeout(type, PAUSE_AFTER_DELETE);
            return;
        }
        setTimeout(type, DELETING_SPEED);
    }
}

if (typedTextEl && !prefersReducedMotion) {
    typedTextEl.textContent = titles[0];
    setTimeout(type, PAUSE_AFTER_TYPE);
}

// ========== MOBILE MENU TOGGLE ==========
const menuToggle = document.getElementById('menu-toggle');
const mobileNav = document.getElementById('mobile-nav');

function setMenu(open) {
    mobileNav.classList.toggle('active', open);
    menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.addEventListener('click', () => {
    setMenu(!mobileNav.classList.contains('active'));
});

mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') setMenu(false);
});

// ========== HEADER SHADOW + ACTIVE NAV ==========
const header = document.getElementById('header');
const sections = document.querySelectorAll('main section[id]');
const navLinks = document.querySelectorAll('.nav-desktop a, .mobile-nav a');

function onScroll() {
    header.classList.toggle('scrolled', window.scrollY > 10);

    const scrollPos = window.scrollY + 120;
    sections.forEach(section => {
        const id = section.getAttribute('id');
        if (scrollPos >= section.offsetTop && scrollPos < section.offsetTop + section.offsetHeight) {
            navLinks.forEach(link => {
                link.classList.toggle('active', link.getAttribute('href') === '#' + id);
            });
        }
    });
}

window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ========== SCROLL REVEAL ==========
const revealTargets = document.querySelectorAll(
    '.about-text, .why-card, .portfolio-card, .service-card, .stack-group, .timeline-item, .edu-cert-grid .experience-block, .contact-card'
);

if ('IntersectionObserver' in window && !prefersReducedMotion) {
    revealTargets.forEach(el => el.classList.add('reveal'));
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealTargets.forEach(el => observer.observe(el));
}

// ========== COPY EMAIL ==========
const copyBtn = document.getElementById('copy-email');

if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
        const email = copyBtn.dataset.email;
        try {
            await navigator.clipboard.writeText(email);
            copyBtn.textContent = 'Copied!';
        } catch {
            copyBtn.textContent = email;
        }
        setTimeout(() => { copyBtn.textContent = 'Copy email'; }, 2000);
    });
}

// ========== FOOTER YEAR ==========
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
