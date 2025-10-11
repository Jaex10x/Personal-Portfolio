
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        document.querySelector(this.getAttribute('href')).scrollIntoView({
            behavior: 'smooth'
        });
    });
});


const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navMenu.classList.toggle('active');
});


const darkModeToggle = document.getElementById('darkModeToggle');
const body = document.body;

darkModeToggle.addEventListener('click', () => {
    body.classList.toggle('light-mode');
    const icon = darkModeToggle.querySelector('i');
    if (body.classList.contains('light-mode')) {
        darkModeToggle.innerHTML = '<i class="fas fa-lock-open"></i> Normal Mode';
    } else {
        darkModeToggle.innerHTML = '<i class="fas fa-shield-alt"></i> Secure Mode';
    }
});


const observerOptions = {
    threshold: 0.5,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const progress = entry.target.querySelector('.progress');
            const width = progress.getAttribute('data-width');
            progress.style.width = width;
        }
    });
}, observerOptions);

document.querySelectorAll('.progress').forEach(el => {
    observer.observe(el.parentElement);
});

// Contact Form Validation
const contactForm = document.getElementById('contactForm');
contactForm.addEventListener('submit', (e) => {
    const name = contactForm.querySelector('input[name="name"]').value;
    const email = contactForm.querySelector('input[name="email"]').value;
    const message = contactForm.querySelector('textarea[name="message"]').value;

    if (!name || !email || !message) {
        e.preventDefault();
        alert('Please fill in all fields.');
        return false;
    }

    if (!email.includes('@')) {
        e.preventDefault();
        alert('Please enter a valid email.');
        return false;
    }
    alert('Form submitted successfully!');
    return true;

});
