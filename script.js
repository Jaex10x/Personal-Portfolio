// ========== TYPING ANIMATION ==========
const titles = [
    'Cyber Security Engineer',
    'Penetration Tester',
    'Network Analyst',
    'Ethical Hacker'
];

const typedTextEl = document.getElementById('typed-text');
let titleIndex = 0;
let charIndex = 0;
let isDeleting = false;
const TYPING_SPEED = 80;
const DELETING_SPEED = 40;
const PAUSE_AFTER_TYPE = 2000;
const PAUSE_AFTER_DELETE = 500;

function type() {
    const currentTitle = titles[titleIndex];

    if (!isDeleting) {
        // Typing
        typedTextEl.textContent = currentTitle.substring(0, charIndex + 1);
        charIndex++;

        if (charIndex === currentTitle.length) {
            // Finished typing — pause then start deleting
            isDeleting = true;
            setTimeout(type, PAUSE_AFTER_TYPE);
            return;
        }
        setTimeout(type, TYPING_SPEED);
    } else {
        // Deleting
        typedTextEl.textContent = currentTitle.substring(0, charIndex - 1);
        charIndex--;

        if (charIndex === 0) {
            // Finished deleting — move to next title
            isDeleting = false;
            titleIndex = (titleIndex + 1) % titles.length;
            setTimeout(type, PAUSE_AFTER_DELETE);
            return;
        }
        setTimeout(type, DELETING_SPEED);
    }
}

// Start typing on load
document.addEventListener('DOMContentLoaded', () => {
    type();
});

// ========== MOBILE MENU TOGGLE ==========
const menuToggle = document.getElementById('menu-toggle');
const mobileNav = document.getElementById('mobile-nav');

menuToggle.addEventListener('click', () => {
    mobileNav.classList.toggle('active');
});

// Close mobile nav when a link is clicked
mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
        mobileNav.classList.remove('active');
    });
});

// ========== HEADER SCROLL SHADOW ==========
const header = document.getElementById('header');

window.addEventListener('scroll', () => {
    if (window.scrollY > 10) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});

// ========== ACTIVE NAV LINK HIGHLIGHT ==========
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-desktop a, .mobile-nav a');

function updateActiveNav() {
    const scrollY = window.scrollY + 120;

    sections.forEach(section => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        const id = section.getAttribute('id');

        if (scrollY >= top && scrollY < top + height) {
            navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === '#' + id) {
                    link.classList.add('active');
                }
            });
        }
    });
}

window.addEventListener('scroll', updateActiveNav);

// ========== SKILL BAR ANIMATION ==========
const skillFills = document.querySelectorAll('.skill-fill');
let skillsAnimated = false;

function animateSkills() {
    const skillsSection = document.getElementById('skills');
    if (!skillsSection) return;

    const rect = skillsSection.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0 && !skillsAnimated) {
        skillsAnimated = true;
        skillFills.forEach(bar => {
            const width = bar.getAttribute('data-width');
            bar.style.width = width + '%';
        });
    }
}

window.addEventListener('scroll', animateSkills);
window.addEventListener('load', animateSkills);

// ========== SCROLL REVEAL ==========
function addRevealClasses() {
    const revealTargets = [
        '.hero-text', '.hero-image',
        '.about-image', '.about-text',
        '.portfolio-card',
        '.service-card',
        '.skill-item',
        '.experience-card',
        '.contact-buttons'
    ];

    revealTargets.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => {
            el.classList.add('reveal');
        });
    });
}

function handleReveal() {
    document.querySelectorAll('.reveal').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight - 60) {
            el.classList.add('visible');
        }
    });
}

addRevealClasses();
handleReveal(); // Check on load
window.addEventListener('scroll', handleReveal);
