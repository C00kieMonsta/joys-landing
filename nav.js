// Header menu and "where to find us" dialog on the About and privacy pages.
const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
}

menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

document.querySelectorAll('[data-dialog]').forEach(button => {
  const dialog = document.getElementById(button.dataset.dialog);
  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
});

// Floating "back to top" button.
const toTop = document.querySelector('.to-top');
toTop.hidden = false;
const darkAreas = [...document.querySelectorAll('footer, .ribbon, .about-ribbon')];
const showToTop = () => {
  toTop.classList.toggle('shown', scrollY > innerHeight * .8);
  // Turn cream while it sits over a brown section, so it stays visible.
  const button = toTop.getBoundingClientRect();
  const middle = (button.top + button.bottom) / 2;
  const over = darkAreas.filter(area => {
    const box = area.getBoundingClientRect();
    return middle > box.top && middle < box.bottom;
  });
    toTop.classList.toggle('on-dark', over.length > 0);
    toTop.classList.toggle('expanded', over.some(area => area.matches('footer')));
};
addEventListener('scroll', showToTop, { passive: true });
showToTop();
toTop.addEventListener('click', () => {
  scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  document.querySelector('.brand').focus({ preventScroll: true });
});

// Keep the header visible, and make it slimmer once the page scrolls.
const header = document.querySelector(".site-header");
// It hides while scrolling down and comes back as soon as you scroll up.
let lastScroll = scrollY;
const compactHeader = () => {
  const y = Math.max(scrollY, 0);
  header.classList.toggle("compact", y > 40);
  const menuOpen = document.querySelector("#navigation").classList.contains("open");
  if (y > lastScroll + 6 && y > 160 && !menuOpen) header.classList.add("tucked");
  else if (y < lastScroll - 6 || y <= 160) header.classList.remove("tucked");
  if (Math.abs(y - lastScroll) > 6) lastScroll = y;
};
addEventListener("scroll", compactHeader, { passive: true });
compactHeader();
