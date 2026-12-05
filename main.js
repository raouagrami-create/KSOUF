const recipient = 'ksoufclothing@gmail.com';

function initIntroSplash() {
  const intro = document.getElementById('intro');
  const skipButton = intro?.querySelector('.intro-skip');
  const body = document.body;
  const root = document.documentElement;

  if (!intro || !root.classList.contains('has-intro')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    intro?.setAttribute('aria-hidden', 'true');
    intro?.remove();
    body.classList.add('intro-finished');
    return;
  }

  const siblings = Array.from(body.children).filter(element => element !== intro);
  const previousInert = siblings.map(element => element.inert);
  siblings.forEach(element => { element.inert = true; });
  root.style.overflow = 'hidden';
  body.style.overflow = 'hidden';
  skipButton?.focus({ preventScroll: true });

  let exitTimer;
  let cleanupTimer;
  let exiting = false;

  const finish = immediate => {
    if (exiting && !immediate) return;
    exiting = true;
    window.clearTimeout(exitTimer);
    intro.classList.add('is-exiting');

    const cleanup = () => {
      intro.setAttribute('aria-hidden', 'true');
      intro.remove();
      root.classList.remove('has-intro');
      root.style.removeProperty('overflow');
      body.style.removeProperty('overflow');
      siblings.forEach((element, index) => { element.inert = previousInert[index]; });
      body.classList.add('intro-finished');

      try {
        sessionStorage.setItem('ksouf-intro-played', 'true');
      } catch {
        // The splash still works when session storage is unavailable.
      }
    };

    if (immediate) {
      window.clearTimeout(cleanupTimer);
      cleanup();
    } else {
      cleanupTimer = window.setTimeout(cleanup, 450);
    }
  };

  exitTimer = window.setTimeout(() => finish(false), 5600);
  skipButton?.addEventListener('click', () => finish(true));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && root.classList.contains('has-intro')) finish(true);
  }, { once: false });
}

initIntroSplash();

const submitToEmail = async payload => {
  const response = await fetch(`https://formsubmit.co/ajax/${recipient}`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  if (!response.ok || (result.success !== true && result.success !== 'true')) {
    throw new Error(result.message || 'The email service did not accept the submission.');
  }
  return result;
};

const status = document.getElementById('status');
document.querySelectorAll('.product').forEach(product => {
  product.querySelector('.reserve').addEventListener('click', async event => {
    const button = event.currentTarget;
    const size = product.querySelector('input:checked').value;
    const emailInput = product.querySelector('.customer-email-input');

    if (!emailInput.reportValidity()) return;

    button.disabled = true;
    button.textContent = 'Sending...';

    try {
      await submitToEmail({
        name: 'KSOUF reservation',
        email: emailInput.value,
        product: product.dataset.name,
        size,
        color: document.querySelector('input[name="unisex-color"]:checked')?.value
          || document.querySelector('input[name="female-color"]:checked')?.value
          || document.querySelector('input[name="male-color"]:checked')?.value,
        _subject: `New ${product.dataset.name} reservation - size ${size}`,
        _template: 'table',
        _captcha: 'false'
      });
      status.textContent = `Reservation sent: ${product.dataset.name}, size ${size}.`;
      emailInput.value = '';
    } catch (error) {
      status.textContent = error instanceof Error
        ? `Reservation not sent: ${error.message}`
        : 'Reservation not sent. Please try again.';
    } finally {
      button.disabled = false;
      button.textContent = `Reserve ${product.dataset.name.replace('Eclipse ', '')}`;
    }
  });
});

document.getElementById('join-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const emailInput = form.querySelector('input[type=email]');
  const joinStatus = document.getElementById('join-status');
  const button = form.querySelector('button');

  if (!emailInput.reportValidity()) return;

  button.disabled = true;
  button.textContent = 'Sending...';

  try {
    await submitToEmail({
      name: 'KSOUF drop list',
      email: emailInput.value,
      source: 'Website launch list',
      _subject: 'New KSOUF drop list signup',
      _template: 'table',
      _captcha: 'false'
    });
    joinStatus.textContent = 'You are on the list.';
    form.reset();
  } catch (error) {
    joinStatus.textContent = error instanceof Error
      ? `Signup not sent: ${error.message}`
      : 'Signup not sent. Please try again.';
  } finally {
    button.disabled = false;
    button.textContent = 'Join the list';
  }
});

const cursorGlow = document.querySelector('.cursor-glow');

if (cursorGlow && window.matchMedia('(pointer:fine)').matches) {
  window.addEventListener('pointermove', event => {
    cursorGlow.style.left = `${event.clientX}px`;
    cursorGlow.style.top = `${event.clientY}px`;
    cursorGlow.style.opacity = '1';
  });
}

const revealItems = document.querySelectorAll('.section-heading, .collection-card, .look, .product, dl div, .tables');

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  revealItems.forEach(item => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(28px)';
    item.style.transition = 'opacity .8s ease, transform .8s cubic-bezier(.16,.8,.25,1)';
  });

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  revealItems.forEach(item => revealObserver.observe(item));
}