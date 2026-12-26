// Page behavior that does not need 3D. The 3D stage is in js/scene.js.
const root = document.documentElement;

// ---------- 3D: index.html has already checked that the browser can draw it ----------
const goToHash = () => { if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); };
if (root.classList.contains('has-3d')) {
    import('./js/scene.js').then((m) => m.start())
        .catch((err) => { console.error(err); root.classList.remove('has-3d'); goToHash(); });
}

// ---------- menu on small screens ----------
const menuButton = document.getElementById('menu-button'), menu = document.getElementById('menu');
const setMenu = (open) => { menu.classList.toggle('open', open); menuButton.setAttribute('aria-expanded', String(open)); };
menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuButton.focus(); } });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('header')) setMenu(false); });

// ---------- the header takes the color of what is under it ----------
const header = document.getElementById('top');
const zones = [['light', document.querySelector('.plain')], ['dark', document.getElementById('contact')]];
const tint = () => { for (const [name, el] of zones) { const r = el.getBoundingClientRect(); header.classList.toggle('on-' + name, r.top < 40 && r.bottom > 40); } };
addEventListener('scroll', tint, { passive: true }); addEventListener('resize', tint); tint();

// ---------- copy the email address ----------
const copy = document.getElementById('copy-email');
copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Select the address to copy it'; }
    setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
});

document.getElementById('year').textContent = new Date().getFullYear();
