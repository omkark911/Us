(() => {
  const accessGate = document.getElementById("accessGate");
  const accessForm = document.getElementById("accessForm");
  const accessCode = document.getElementById("accessCode");
  const accessError = document.getElementById("accessError");
  const accessCookieName = "anniversary_access";
  const accessCookiePath = new URL(".", document.currentScript.src).pathname;
  const secureCookie = location.protocol === "https:" ? "; Secure" : "";
  let accessTimeout;

  function getAccessExpiry() {
    const cookiePrefix = `${accessCookieName}=`;
    const cookie = document.cookie
      .split(";")
      .map((value) => value.trim())
      .find((value) => value.startsWith(cookiePrefix));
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
    document.documentElement.classList.add("access-locked");
    accessGate.hidden = false;
    accessCode.value = "";
    accessError.textContent = "";
    accessError.hidden = true;
    accessCode.focus();
  }

  function unlockPage(expiresAt) {
    clearTimeout(accessTimeout);
    document.documentElement.classList.remove("access-locked");
    accessGate.hidden = true;
    accessError.textContent = "";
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

  accessForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (accessCode.value !== "241222") {
      accessError.textContent = "That code did not open the page. Try again.";
      accessError.hidden = false;
      accessCode.select();
      return;
    }

    const expiresAt = Date.now() + 86400000;
    document.cookie = `${accessCookieName}=${expiresAt}; Max-Age=86400; Path=${accessCookiePath}; SameSite=Lax${secureCookie}`;
    if (getAccessExpiry() !== expiresAt) {
      accessError.textContent =
        "Could not save access. Please enable cookies and try again.";
      accessError.hidden = false;
      return;
    }

    unlockPage(expiresAt);
    if (audioReady) tryPlay();
  });

  accessCode.addEventListener("input", () => {
    accessError.textContent = "";
    accessError.hidden = true;
  });

  const counterValues = {
    years: document.getElementById("counterYears"),
    months: document.getElementById("counterMonths"),
    days: document.getElementById("counterDays"),
    hours: document.getElementById("counterHours"),
    minutes: document.getElementById("counterMinutes"),
    seconds: document.getElementById("counterSeconds"),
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
          monthCursor.getDate(),
        )) /
        86400000,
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
      const minimumDigits = unit === "years" ? 1 : 2;
      element.textContent = String(elapsedTime[unit]).padStart(
        minimumDigits,
        "0",
      );
    });
  }

  updateRelationshipCounter();
  setInterval(updateRelationshipCounter, 1000);

  const audio = document.getElementById("ourSong");
  const musicToggle = document.getElementById("musicToggle");
  const musicStatus = document.getElementById("musicStatus");
  const soundWave = document.getElementById("soundWave");
  const playIcon = musicToggle.querySelector(".play-icon");
  let audioReady = false;

  function setPlaying(isPlaying) {
    playIcon.textContent = isPlaying ? "Ⅱ" : "▶";
    musicToggle.setAttribute(
      "aria-label",
      isPlaying ? "Pause our song" : "Play our song",
    );
    soundWave.classList.toggle("playing", isPlaying);
    musicStatus.textContent = isPlaying
      ? "A little piece of that night…"
      : "Paused — press play when you like";
  }

  async function tryPlay() {
    if (!audioReady || !accessGate.hidden) return;
    try {
      await audio.play();
      setPlaying(true);
    } catch (error) {
      // Browsers commonly require a user gesture before playing sound.
      musicStatus.textContent = "Tap play to hear our song";
      setPlaying(false);
    }
  }

  audio.addEventListener(
    "canplay",
    () => {
      audioReady = true;
      musicToggle.disabled = false;
      musicStatus.textContent = "Tap play to revisit that moment";
      // This attempts autoplay on page open. If the browser blocks it, the player remains ready.
      tryPlay();
    },
    { once: true },
  );

  audio.addEventListener("error", () => {
    audioReady = false;
    musicToggle.disabled = true;
    musicStatus.textContent = "Our song is waiting to be added";
  });

  audio.addEventListener("play", () => setPlaying(true));
  audio.addEventListener("pause", () => setPlaying(false));
  audio.addEventListener("ended", () => {
    setPlaying(false);
    audio.currentTime = 0;
  });

  musicToggle.addEventListener("click", async () => {
    if (!audioReady) return;
    if (audio.paused) await tryPlay();
    else audio.pause();
  });

  // Clicking any story link is a user gesture; use it as another chance to start the song.
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener(
      "click",
      () => {
        if (audioReady && audio.paused) tryPlay();
      },
      { passive: true },
    );
  });

  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxClose = document.getElementById("lightboxClose");
  let lastFocused = null;

  const letterToggle = document.getElementById("letterToggle");
  const letterPopup = document.getElementById("letterPopup");
  const letterPopupClose = document.getElementById("letterPopupClose");
  const letterEnvelope = document.getElementById("letterEnvelope");
  let letterRevealTimer;

  function closeLetter() {
    window.clearTimeout(letterRevealTimer);
    letterPopup.hidden = true;
    letterPopup.classList.remove("is-opening", "is-revealed");
    letterEnvelope.classList.remove("is-opening");
    letterToggle.focus();
  }

  letterToggle.addEventListener("click", () => {
    letterPopup.hidden = false;
    letterPopup.classList.add("is-opening");
    letterEnvelope.classList.add("is-opening");
    const revealDelay = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
      ? 0
      : 750;
    letterRevealTimer = window.setTimeout(() => {
      letterPopup.classList.remove("is-opening");
      letterPopup.classList.add("is-revealed");
      letterPopupClose.focus();
    }, revealDelay);
  });

  letterPopupClose.addEventListener("click", closeLetter);
  letterPopup.addEventListener("click", (event) => {
    if (event.target === letterPopup) closeLetter();
  });

  function openPhoto(card) {
    lastFocused = card;
    lightboxImage.src = card.dataset.full;
    lightboxImage.alt = card.querySelector("img").alt;
    lightbox.hidden = false;
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImage.src = "";
    if (lastFocused) lastFocused.focus();
  }

  const gallery = document.getElementById("memoryGallery");
  const galleryStatus = document.getElementById("galleryStatus");
  const galleryControls = document.getElementById("galleryControls");
  let gallerySlides = [];

  function updatePhotoCardSize(card) {
    const image = card.querySelector("img");
    if (!image.naturalWidth || !card.clientWidth) return;

    const galleryStyle = getComputedStyle(gallery);
    const cardStyle = getComputedStyle(card);
    const rowHeight = parseFloat(galleryStyle.gridAutoRows);
    const rowGap = parseFloat(galleryStyle.rowGap);
    const horizontalExtras =
      parseFloat(cardStyle.borderLeftWidth) +
      parseFloat(cardStyle.borderRightWidth) +
      parseFloat(cardStyle.paddingLeft) +
      parseFloat(cardStyle.paddingRight);
    const verticalExtras =
      parseFloat(cardStyle.borderTopWidth) +
      parseFloat(cardStyle.borderBottomWidth) +
      parseFloat(cardStyle.paddingTop) +
      parseFloat(cardStyle.paddingBottom);

    if (!rowHeight || !Number.isFinite(rowGap)) return;

    const imageWidth = Math.max(1, card.clientWidth - horizontalExtras);
    const imageHeight = imageWidth * (image.naturalHeight / image.naturalWidth);
    const rowSpan = Math.ceil(
      (imageHeight + verticalExtras + rowGap) / (rowHeight + rowGap),
    );
    card.style.gridRowEnd = `span ${Math.max(1, rowSpan)}`;
  }

  function createPhotoSlide(fileName, index) {
    const imagePath = `assets/slideshow/${encodeURIComponent(fileName)}`;

    const card = document.createElement("button");
    card.className = "photo-card";
    card.type = "button";
    card.dataset.full = imagePath;
    card.setAttribute("aria-label", `Open photo: ${fileName}`);

    // Vary card widths to create an uneven, randomized gallery.
    const desktopSpan = [3, 4, 5, 6][Math.floor(Math.random() * 4)];
    const tabletSpan = [2, 3, 4][Math.floor(Math.random() * 3)];
    const mobileSpan = Math.random() > 0.85 ? 2 : 1;

    card.style.setProperty("--span", desktopSpan);
    card.style.setProperty("--tablet-span", tabletSpan);
    card.style.setProperty("--mobile-span", mobileSpan);

    const image = document.createElement("img");
    image.alt = `Photo ${index + 1}: ${fileName}`;
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("load", () => updatePhotoCardSize(card), {
      once: true,
    });
    image.addEventListener(
      "error",
      () => {
        card.classList.add("photo-card--unavailable");
        card.style.gridRowEnd = "span 12";
      },
      { once: true },
    );

    const zoomIcon = document.createElement("span");
    zoomIcon.className = "photo-label";
    zoomIcon.textContent = "↗";
    zoomIcon.setAttribute("aria-hidden", "true");

    card.append(image, zoomIcon);

    card.addEventListener("click", () => openPhoto(card));

    return card;
  }

  async function loadGallery() {
    try {
      const response = await fetch("slideshow.json");
      if (!response.ok) {
        throw new Error(
          `Photo list request failed with status ${response.status}`,
        );
      }

      const fileNames = await response.json();
      if (
        !Array.isArray(fileNames) ||
        fileNames.some((fileName) => typeof fileName !== "string")
      ) {
        throw new Error("Photo list response was not a list of file names");
      }

      const shuffledFileNames = [...fileNames];
      for (let index = shuffledFileNames.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [shuffledFileNames[index], shuffledFileNames[randomIndex]] = [
          shuffledFileNames[randomIndex],
          shuffledFileNames[index],
        ];
      }

      gallerySlides = shuffledFileNames.map(createPhotoSlide);
      if (gallerySlides.length === 0) {
        galleryStatus.textContent =
          "No photos found. Add image files to assets/slideshow.";
        gallery.setAttribute("aria-busy", "false");
        return;
      }

      gallery.replaceChildren(...gallerySlides);
      gallery.hidden = false;
      gallerySlides.forEach((card) => {
        card.querySelector("img").src = card.dataset.full;
      });
      galleryControls.hidden = false;
      galleryStatus.hidden = true;
      gallery.setAttribute("aria-busy", "false");
    } catch (error) {
      console.error("Unable to load slideshow photos:", error);
      galleryStatus.textContent =
        "Could not load photos. Run node server.js locally or rebuild the GitHub Pages site.";
      gallery.setAttribute("aria-busy", "false");
    }
  }

  window.addEventListener(
    "resize",
    () => gallerySlides.forEach(updatePhotoCardSize),
    { passive: true },
  );
  loadGallery();

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!letterPopup.hidden) closeLetter();
      else if (!lightbox.hidden) closeLightbox();
    }
  });
})();
