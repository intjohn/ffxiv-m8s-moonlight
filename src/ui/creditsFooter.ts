let initialized = false;
let allowed = true;

function getEls() {
  const footer = document.getElementById('creditsFooter')!;
  const toggle = document.getElementById('creditsToggle') as HTMLButtonElement;
  return { footer, toggle };
}

function setExpanded(expanded: boolean) {
  const { footer } = getEls();
  footer.setAttribute('aria-expanded', String(expanded));
}

export function initCreditsFooter() {
  if (initialized) return;
  initialized = true;

  const { toggle } = getEls();
  toggle.addEventListener('click', () => {
    if (!allowed) return;
    const { footer } = getEls();
    const next = footer.getAttribute('aria-expanded') !== 'true';
    setExpanded(next);
  });
}

export function setCreditsFooterAllowed(nextAllowed: boolean) {
  initCreditsFooter();
  allowed = nextAllowed;
  const { footer } = getEls();
  if (!nextAllowed) {
    setExpanded(false);
    footer.classList.add('is-hidden');
  } else {
    footer.classList.remove('is-hidden');
    setExpanded(false);
  }
}
