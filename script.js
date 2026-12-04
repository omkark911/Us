(() => {
  const accessGate = document.getElementById('accessGate');
  const accessForm = document.getElementById('accessForm');
  const accessCode = document.getElementById('accessCode');
  const accessError = document.getElementById('accessError');
  const accessCookieName = 'anniversary_access';
  const accessCookiePath = new URL('.', document.currentScript.src).pathname;
  const secureCookie = location.protocol === 'https:' ? '; Secure' : '';
  let accessTimeout;

  function getAccessExpiry() {
    const cookiePrefix = `${accessCookieName}=`;
    const cookie = document.cookie
      .split(';')
      .map(value => value.trim())
      .find(value => value.startsWith(cookiePrefix));
    if (!cookie) return 0;

    const expiry = Number(cookie.slice(cookiePrefix.length));
    return Number.isSafeInteger(expiry) && expiry > Date.now() ? expiry : 0;
  }

  function clearAccessCookie() {
    document.cookie = `${accessCookieName}=; Max-Age=0; Path=${accessCookiePath}; SameSite=Lax${secureCookie}`;
  }

  function lockPage() {
    clearTimeout(accessTimeout);
    clearAccessCookie();
    document.documentElement.classList.add('access-locked');
    accessGate.hidden = false;
    accessCode.value = '';
    accessError.textContent = '';
    accessError.hidden = true;
    accessCode.focus();
  }

  function unlockPage(expiresAt) {
    clearTimeout(accessTimeout);
    document.documentElement.classList.remove('access-locked');
    accessGate.hidden = true;
    accessError.textContent = '';
    accessError.hidden = true;
    accessTimeout = setTimeout(lockPage, Math.max(0, expiresAt - Date.now()));
  }

  const savedExpiry = getAccessExpiry();
  if (savedExpiry) {
    unlockPage(savedExpiry);
  } else {
    clearAccessCookie();
    accessCode.focus();
  }

  accessForm.addEventListener('submit', event => {
    event.preventDefault();
    if (accessCode.value !== '241222') {
      accessError.textContent = 'That code did not open the page. Try again.';
      accessError.hidden = false;
      accessCode.select();
      return;
    }

    const expiresAt = Date.now() + 86400000;
    document.cookie = `${accessCookieName}=${expiresAt}; Max-Age=86400; Path=${accessCookiePath}; SameSite=Lax${secureCookie}`;
    if (getAccessExpiry() !== expiresAt) {
      accessError.textContent = 'Could not save access. Please enable cookies and try again.';
      accessError.hidden = false;
      return;
    }

    unlockPage(expiresAt);
    if (audioReady) tryPlay();
  });

  accessCode.addEventListener('input', () => {
    accessError.textContent = '';
    accessError.hidden = true;
  });

  const counterValues = {
    years: document.getElementById('counterYears'),
    months: document.getElementById('counterMonths'),
    days: document.getElementById('counterDays'),
    hours: document.getElementById('counterHours'),
    minutes: document.getElementById('counterMinutes'),
    seconds: document.getElementById('counterSeconds')
  };
  const relationshipStart = new Date(2022, 11, 24, 5);

  function getElapsedTime(now) {
    if (now < relationshipStart) {
      return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
    }

    let years = now.getFullYear() - relationshipStart.getFullYear();
    let yearCursor = new Date(relationshipStart);
    yearCursor.setFullYear(relationshipStart.getFullYear() + years);
    if (yearCursor > now) {
      years -= 1;
      yearCursor.setFullYear(relationshipStart.getFullYear() + years);
    }

    let months =
      (now.getFullYear() - yearCursor.getFullYear()) * 12 +
      now.getMonth() -
      yearCursor.getMonth();
    let monthCursor = new Date(yearCursor);
    monthCursor.setMonth(yearCursor.getMonth() + months);
    if (monthCursor > now) {
      months -= 1;
      monthCursor = new Date(yearCursor);
      monthCursor.setMonth(yearCursor.getMonth() + months);
    }

    let days = Math.floor(
      (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
        Date.UTC(
          monthCursor.getFullYear(),
          monthCursor.getMonth(),
          monthCursor.getDate()
        )) /
        86400000
    );
    let dayCursor = new Date(monthCursor);
    dayCursor.setDate(dayCursor.getDate() + days);
    if (dayCursor > now) {
      days -= 1;
      dayCursor = new Date(monthCursor);
      dayCursor.setDate(dayCursor.getDate() + days);
    }

    let remainingMilliseconds = now.getTime() - dayCursor.getTime();
    const hours = Math.floor(remainingMilliseconds / 3600000);
    remainingMilliseconds -= hours * 3600000;
    const minutes = Math.floor(remainingMilliseconds / 60000);
    remainingMilliseconds -= minutes * 60000;
    const seconds = Math.floor(remainingMilliseconds / 1000);

    return { years, months, days, hours, minutes, seconds };
  }

  function updateRelationshipCounter() {
    const elapsedTime = getElapsedTime(new Date());
    Object.entries(counterValues).forEach(([unit, element]) => {
      const minimumDigits = unit === 'years' ? 1 : 2;
      element.textContent = String(elapsedTime[unit]).padStart(minimumDigits, '0');
    });
  }

  updateRelationshipCounter();
  setInterval(updateRelationshipCounter, 1000);

  const audio = document.getElementById('ourSong');
  const musicToggle = document.getElementById('musicToggle');
  const musicStatus = document.getElementById('musicStatus');
  const soundWave = document.getElementById('soundWave');
  const playIcon = musicToggle.querySelector('.play-icon');
  let audioReady = false;

  function setPlaying(isPlaying) {
    playIcon.textContent = isPlaying ? 'Ⅱ' : '▶';
    musicToggle.setAttribute('aria-label', isPlaying ? 'Pause our song' : 'Play our song');
    soundWave.classList.toggle('playing', isPlaying);
    musicStatus.textContent = isPlaying ? 'A little piece of that night…' : 'Paused — press play when you like';
  }

  async function tryPlay() {
    if (!audioReady || !accessGate.hidden) return;
    try {
      await audio.play();
      setPlaying(true);
    } catch (error) {
      // Browsers commonly require a user gesture before playing sound.
      musicStatus.textContent = 'Tap play to hear our song';
      setPlaying(false);
    }
  }

  audio.addEventListener('canplay', () => {
    audioReady = true;
    musicToggle.disabled = false;
    musicStatus.textContent = 'Tap play to revisit that moment';
    // This attempts autoplay on page open. If the browser blocks it, the player remains ready.
    tryPlay();
  }, { once: true });

  audio.addEventListener('error', () => {
    audioReady = false;
    musicToggle.disabled = true;
    musicStatus.textContent = 'Our song is waiting to be added';
  });

  audio.addEventListener('play', () => setPlaying(true));
  audio.addEventListener('pause', () => setPlaying(false));
  audio.addEventListener('ended', () => { setPlaying(false); audio.currentTime = 0; });

  musicToggle.addEventListener('click', async () => {
    if (!audioReady) return;
    if (audio.paused) await tryPlay();
    else audio.pause();
  });

  // Clicking any story link is a user gesture; use it as another chance to start the song.
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      if (audioReady && audio.paused) tryPlay();
    }, { passive: true });
  });

  const letterToggle = document.getElementById('letterToggle');
  const letterMessage = document.getElementById('letterMessage');
  letterToggle.addEventListener('click', () => {
    const isOpen = letterToggle.getAttribute('aria-expanded') === 'true';
    letterToggle.setAttribute('aria-expanded', String(!isOpen));
    letterMessage.hidden = isOpen;
    letterToggle.innerHTML = isOpen ? 'Open your note <span>＋</span>' : 'Close your note <span>−</span>';
  });

  const lightbox = document.getElementById('lightbox');
  const lightboxImage = document.getElementById('lightboxImage');
  const lightboxClose = document.getElementById('lightboxClose');
  let lastFocused = null;

  function openPhoto(card) {
    lastFocused = card;
    lightboxImage.src = card.dataset.full;
    lightboxImage.alt = card.querySelector('img').alt;
    lightbox.hidden = false;
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImage.src = '';
    if (lastFocused) lastFocused.focus();
  }

  const gallery = document.getElementById('memoryGallery');
  const galleryStatus = document.getElementById('galleryStatus');
  const galleryControls = document.getElementById('galleryControls');
  const galleryCount = document.getElementById('galleryCount');
  const galleryPrevious = document.getElementById('galleryPrevious');
  const galleryNext = document.getElementById('galleryNext');
  let gallerySlides = [];
  let activeGallerySlide = 0;

  function updateGalleryControls() {
    if (gallerySlides.length === 0) {
      galleryCount.textContent = '00 / 00';
      galleryPrevious.disabled = true;
      galleryNext.disabled = true;
      return;
    }

    activeGallerySlide = gallerySlides.reduce((closestIndex, slide, index) => {
      const currentDistance = Math.abs(gallerySlides[closestIndex].offsetLeft - gallery.scrollLeft);
      const slideDistance = Math.abs(slide.offsetLeft - gallery.scrollLeft);
      return slideDistance < currentDistance ? index : closestIndex;
    }, 0);

    galleryCount.textContent = `${String(activeGallerySlide + 1).padStart(2, '0')} / ${String(gallerySlides.length).padStart(2, '0')}`;
    galleryPrevious.disabled = activeGallerySlide === 0;
    galleryNext.disabled = activeGallerySlide === gallerySlides.length - 1;
  }

  function showGallerySlide(index) {
    if (index < 0 || index >= gallerySlides.length) return;

    const slide = gallerySlides[index];
    gallery.scrollTo({
      left: slide.offsetLeft,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    });
  }

  function createPhotoSlide(fileName, index) {
    const imagePath = `assets/slideshow/${encodeURIComponent(fileName)}`;
    const card = document.createElement('button');
    card.className = 'photo-card';
    card.type = 'button';
    card.dataset.full = imagePath;
    card.setAttribute('aria-label', `Open photo: ${fileName}`);

    const image = document.createElement('img');
    image.src = imagePath;
    image.alt = `Photo ${index + 1}: ${fileName}`;
    image.loading = 'lazy';
    card.append(image);

    const label = document.createElement('span');
    label.className = 'photo-label';
    const caption = document.createElement('span');
    caption.textContent = fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    const zoomIcon = document.createElement('b');
    zoomIcon.textContent = '↗';
    label.append(caption, zoomIcon);
    card.append(label);
    card.addEventListener('click', () => openPhoto(card));
    return card;
  }

  async function loadGallery() {
    try {
      const response = await fetch('slideshow.json');
      if (!response.ok) {
        throw new Error(`Photo list request failed with status ${response.status}`);
      }

      const fileNames = await response.json();
      if (!Array.isArray(fileNames) || fileNames.some(fileName => typeof fileName !== 'string')) {
        throw new Error('Photo list response was not a list of file names');
      }

      gallerySlides = fileNames.map(createPhotoSlide);
      if (gallerySlides.length === 0) {
        galleryStatus.textContent = 'No photos found. Add image files to assets/slideshow.';
        gallery.setAttribute('aria-busy', 'false');
        updateGalleryControls();
        return;
      }

      gallery.replaceChildren(...gallerySlides);
      gallery.hidden = false;
      galleryControls.hidden = false;
      galleryStatus.hidden = true;
      gallery.setAttribute('aria-busy', 'false');
      updateGalleryControls();
    } catch (error) {
      console.error('Unable to load slideshow photos:', error);
      galleryStatus.textContent = 'Could not load photos. Run node server.js locally or rebuild the GitHub Pages site.';
      gallery.setAttribute('aria-busy', 'false');
      updateGalleryControls();
    }
  }

  galleryPrevious.addEventListener('click', () => showGallerySlide(activeGallerySlide - 1));
  galleryNext.addEventListener('click', () => showGallerySlide(activeGallerySlide + 1));
  gallery.addEventListener('scroll', updateGalleryControls, { passive: true });
  updateGalleryControls();
  loadGallery();

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !lightbox.hidden) closeLightbox(); });
})();
