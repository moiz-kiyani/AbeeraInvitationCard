// ==========================================
// HERO ENTRANCE & AUDIO CONTROLS
// ==========================================
const audioToggle = document.getElementById('audioToggle');
const bgMusic = document.getElementById('bgMusic');

let audioPlaying = false;
let userMutedAudio = false; // guest pressed mute: never restart on their behalf

function showAudioState(isPlaying) {
  audioPlaying = isPlaying;
  if (!audioToggle) return;
  audioToggle.setAttribute('aria-pressed', String(isPlaying));
  audioToggle.setAttribute('aria-label', isPlaying ? 'Mute music' : 'Unmute music');
}

function setAudioState(shouldPlay) {
  if (!bgMusic) return;

  if (shouldPlay) {
    bgMusic.muted = false;
    bgMusic.volume = 0.7;
    bgMusic
      .play()
      .then(() => showAudioState(true))
      .catch(() => showAudioState(false));
  } else {
    bgMusic.pause();
    showAudioState(false);
  }
}

// Start the nasheed as soon as the card opens. Browsers only allow sound after the
// visitor interacts with the page, so if this first attempt is blocked, start it on
// their very first touch, click or key press anywhere.
// Resolves true if sound started without any tap, false if the browser blocked it.
function startNasheedEarly() {
  if (!bgMusic) return Promise.resolve(false);

  const gestureEvents = ['pointerdown', 'touchend', 'click', 'keydown'];
  const onFirstGesture = (event) => {
    if (event.target.closest && event.target.closest('#audioToggle')) return;
    gestureEvents.forEach((type) => document.removeEventListener(type, onFirstGesture, true));
    if (!userMutedAudio && !audioPlaying) setAudioState(true);
  };

  bgMusic.volume = 0.7;
  return bgMusic
    .play()
    .then(() => {
      showAudioState(true);
      return true;
    })
    .catch(() => {
      gestureEvents.forEach((type) => document.addEventListener(type, onFirstGesture, true));
      return false;
    });
}

const earlyAudioStarted = startNasheedEarly();

const ceremonyOverlay = document.getElementById('ceremonyOverlay');
const ceremonyStage = document.getElementById('ceremonyStage');
const ceremonyHandsWrap = document.getElementById('ceremonyHandsWrap');
const groomPlaceWrap = document.getElementById('groomPlaceWrap');
const brideHandWrap = document.getElementById('brideHandWrap');
const ringBack = document.getElementById('ringBack');
const ringFront = document.getElementById('ringFront');
const ringSparkle = document.getElementById('ringSparkle');

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function seg(p, start, end, easeFn = easeInOutCubic) {
  if (p <= start) return 0;
  if (p >= end) return 1;
  return easeFn((p - start) / (end - start));
}

function openCardFromCeremony() {
  if (!ceremonyOverlay || ceremonyOverlay.dataset.opening === 'true') return;
  ceremonyOverlay.dataset.opening = 'true';

  if (!userMutedAudio && !audioPlaying) setAudioState(true);
  ceremonyOverlay.classList.add('is-dissolving');

  setTimeout(() => {
    document.body.classList.remove('ceremony-locked');
    document.body.classList.add('is-revealed');
    ceremonyOverlay.classList.add('is-fading-out');
  }, 700);

  setTimeout(() => {
    ceremonyOverlay.hidden = true;
  }, 1550);
}

function runRingCeremonyIntro() {
  if (!ceremonyOverlay || !ceremonyHandsWrap) {
    document.body.classList.remove('ceremony-locked');
    document.body.classList.add('is-revealed');
    return;
  }

  document.body.classList.add('ceremony-locked');

  // If the phone allows sound right away, the hands animation and music start together.
  // If it blocks sound until a tap, show "Tap to begin": that tap starts both, and the
  // next tap opens the card.
  const ceremonyHint = ceremonyOverlay.querySelector('.ceremony-hint');
  let ceremonyStarted = false;
  if (ceremonyHint) ceremonyHint.textContent = '';

  function beginCeremony() {
    if (ceremonyStarted) return;
    ceremonyStarted = true;
    if (ceremonyHint) ceremonyHint.textContent = 'TAP ANYWHERE TO OPEN';
    requestAnimationFrame(renderFrame);
  }

  if (ceremonyStage) {
    ceremonyStage.addEventListener('click', () => {
      if (!ceremonyStarted) {
        if (!userMutedAudio && !audioPlaying) setAudioState(true);
        beginCeremony();
        return;
      }
      openCardFromCeremony();
    });
  }

  const showTapToBegin = () => {
    if (!ceremonyStarted && ceremonyHint) ceremonyHint.textContent = 'TAP TO BEGIN';
  };
  // A blocked browser answers immediately; an allowed one answers once the song is ready.
  earlyAudioStarted.then((soundStarted) => (soundStarted ? beginCeremony() : showTapToBegin()));
  setTimeout(showTapToBegin, 2500); // slow connection: don't leave the screen without a hint

  // Fade in header (Bismillah + "It's happening...")
  setTimeout(() => {
    ceremonyOverlay.classList.add('is-approaching');
  }, 150);

  const TOTAL_DURATION = 6600; // 6.6s slow, romantic 60fps ceremony
  let startTime = null;

  function renderFrame(now) {
    if (!startTime) startTime = now;
    const p = clamp01((now - startTime) / TOTAL_DURATION);

    const W = ceremonyHandsWrap.clientWidth || 390;
    const H = ceremonyHandsWrap.clientHeight || 320;

    // Close-up proportional hand dimensions (both cuffs/sleeves fit cleanly inside card)
    const brideW = W * 0.64;
    const brideH = brideW * (336 / 800);
    const placeW = W * 0.56;
    const placeH = placeW * (388 / 800);

    // 1. Female LEFT Hand: relaxed natural pose, subtle knuckle yield (0.54-0.68), centers gently at end
    const tBrideIn = seg(p, 0.0, 0.20, easeOutCubic);
    const tCenterSettle = seg(p, 0.81, 0.98, easeInOutCubic);
    const knucklePulse = Math.sin(seg(p, 0.54, 0.68, (x) => x) * Math.PI);
    const breathWave = Math.sin(p * Math.PI * 2) * 0.8;

    const brideX = lerp(-W * 0.14, 0, tBrideIn) + lerp(0, W * 0.015, tCenterSettle) - knucklePulse * 1.4;
    const brideY =
      H * 0.48 -
      brideH * 0.5 +
      lerp(4, 0, tBrideIn) +
      knucklePulse * 1.6 +
      breathWave;
    const brideRot = lerp(-1.5, 0, tBrideIn) + knucklePulse * 0.4;
    const brideAlpha = clamp01(tBrideIn * 1.6);

    if (brideHandWrap) {
      brideHandWrap.style.opacity = brideAlpha.toFixed(3);
      brideHandWrap.style.transform = `translate3d(${brideX.toFixed(2)}px, ${brideY.toFixed(2)}px, 0) rotate(${brideRot.toFixed(2)}deg)`;
    }

    // 2. Single Gold Ring Path along Female LEFT 4th (Ring) Finger
    let ringU = 1.15;
    let ringV = 0.48;
    let ringScale = 1.02;
    let ringAlpha = 0;

    if (p < 0.14) {
      ringAlpha = 0;
    } else if (p < 0.34) {
      // Male RIGHT hand enters holding the one ring toward the ring fingertip
      const t = seg(p, 0.14, 0.34, easeOutCubic);
      ringU = lerp(1.16, 0.948, t);
      ringV = lerp(0.49, 0.430, t);
      ringScale = lerp(1.04, 0.92, t);
      ringAlpha = clamp01(t * 1.5);
    } else if (p < 0.42) {
      // Step 3: Careful alignment with the 4th ring fingertip
      const tAlign = seg(p, 0.34, 0.42, easeInOutCubic);
      ringU = lerp(0.948, 0.945, tAlign);
      ringV = lerp(0.430, 0.428, tAlign);
      ringScale = 0.92;
      ringAlpha = 1;
    } else if (p < 0.56) {
      // Step 4a: Smoothly slide over fingertip & distal joint
      const t = seg(p, 0.42, 0.56, easeInOutCubic);
      ringU = lerp(0.945, 0.885, t);
      ringV = lerp(0.428, 0.395, t);
      ringScale = lerp(0.92, 0.96, t);
      ringAlpha = 1;
    } else if (p < 0.67) {
      // Step 4b: Pass naturally over knuckle
      const t = seg(p, 0.56, 0.67, easeInOutCubic);
      ringU = lerp(0.885, 0.832, t);
      ringV = lerp(0.395, 0.363, t);
      ringScale = lerp(0.96, 1.0, t);
      ringAlpha = 1;
    } else if (p < 0.74) {
      // Step 4c: Slide to base of fourth finger
      const t = seg(p, 0.67, 0.74, easeOutCubic);
      ringU = lerp(0.832, 0.772, t);
      ringV = lerp(0.363, 0.333, t);
      ringScale = 1.0;
      ringAlpha = 1;
    } else if (p < 0.81) {
      // Step 5: Slight gentle adjustment to seat the ring at the base of the finger
      const tAdj = seg(p, 0.74, 0.81, easeInOutCubic);
      const settleBack = Math.sin(tAdj * Math.PI) * 0.006;
      ringU = 0.775 - settleBack;
      ringV = 0.335 - settleBack * 0.55;
      ringScale = 1.0;
      ringAlpha = 1;
    } else {
      // Step 7: Ring remains securely attached at base of 4th ring finger
      ringU = 0.775;
      ringV = 0.335;
      ringScale = 1.0;
      ringAlpha = 1;
    }

    // Position split 3D ring pieces inside brideHandWrap (0px lag, locked to finger)
    const ringW = brideW * 0.053;
    const ringH = ringW * (32 / 24);
    const ringLocalX = ringU * brideW - ringW * 0.5;
    const ringLocalY = ringV * brideH - ringH * 0.5;
    const ringTransform = `translate3d(${ringLocalX.toFixed(2)}px, ${ringLocalY.toFixed(2)}px, 0) rotate(13.5deg) scale(${ringScale.toFixed(3)})`;

    if (ringBack && ringFront) {
      ringBack.style.opacity = ringAlpha.toFixed(3);
      ringBack.style.transform = ringTransform;
      ringFront.style.opacity = ringAlpha.toFixed(3);
      ringFront.style.transform = ringTransform;
    }

    // 3. Male RIGHT Hand (thumb-index pinch locked 1:1 to ring through Step 5, then withdraws)
    const pinchU = 0.14;
    const pinchV = 0.20;
    const ringStageX = brideX + ringU * brideW;
    const ringStageY = brideY + ringV * brideH;

    let placeX = ringStageX - pinchU * placeW;
    let placeY = ringStageY - pinchV * placeH;
    let placeRot = lerp(-2.5, 0, seg(p, 0.14, 0.36, easeOutCubic));
    let placeAlpha = ringAlpha;

    if (p >= 0.81) {
      // Gently relax grip slightly while keeping both hands centered and uncut
      const tRelease = seg(p, 0.81, 0.98, easeInOutCubic);
      placeX += lerp(0, W * 0.012, tRelease);
      placeY += lerp(0, H * 0.015, tRelease);
      placeRot += lerp(0, 1.5, tRelease);
      placeAlpha = 1;
    }

    if (groomPlaceWrap) {
      groomPlaceWrap.style.opacity = placeAlpha.toFixed(3);
      groomPlaceWrap.style.transform = `translate3d(${placeX.toFixed(2)}px, ${placeY.toFixed(2)}px, 0) rotate(${placeRot.toFixed(2)}deg)`;
    }

    // 4. Subtle golden sparkle after ring settles
    if (ringSparkle) {
      const tSp = seg(p, 0.80, 0.91, easeOutCubic);
      const tSpFade = seg(p, 0.91, 1.0, easeInOutCubic);
      const spScale = tSp > 0 ? lerp(0.2, 1.15, tSp) - tSpFade * 0.25 : 0;
      const spAlpha = tSp > 0 ? clamp01(tSp * 1.2) * (1 - tSpFade * 0.35) : 0;
      const spRot = tSp * 25 + tSpFade * 15;
      ringSparkle.style.opacity = spAlpha.toFixed(3);
      ringSparkle.style.transform = `translate(-50%, -50%) scale(${spScale.toFixed(3)}) rotate(${spRot.toFixed(1)}deg)`;
    }

    if (p < 1) {
      requestAnimationFrame(renderFrame);
    }
  }
}

window.addEventListener('DOMContentLoaded', runRingCeremonyIntro);

// Scroll Reveal Observer for lower sections
const revealTargets = document.querySelectorAll(
  '.countdown-card, .venue-section, .schedule-arch-wrap, .schedule-item, .rsvp-section'
);
revealTargets.forEach((el) => el.classList.add('reveal-on-scroll'));

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.14 }
);

revealTargets.forEach((el) => revealObserver.observe(el));

// Target date: December 27, 2026 at 12:30 PM PKT (guest arrival) (Islamabad, Pakistan)
const WEDDING_DATE = new Date('2026-12-27T12:30:00+05:00').getTime();

function updateCountdown() {
  const now = Date.now();
  const diff = Math.max(0, WEDDING_DATE - now);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minutesEl = document.getElementById('cd-minutes');
  const secondsEl = document.getElementById('cd-seconds');

  if (daysEl) daysEl.textContent = String(days).padStart(2, '0');
  if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
  if (minutesEl) minutesEl.textContent = String(minutes).padStart(2, '0');
  if (secondsEl) secondsEl.textContent = String(seconds).padStart(2, '0');
}

updateCountdown();
setInterval(updateCountdown, 1000);

// Add to Calendar (.ics download)
const addToCalendarBtn = document.getElementById('addToCalendarBtn');
if (addToCalendarBtn) {
  addToCalendarBtn.addEventListener('click', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Abeera & Mustafa Nikkah//EN',
      'BEGIN:VEVENT',
      'UID:abeera-mustafa-20261227@nikkah',
      'DTSTAMP:20261208T120000Z',
      // Local (floating) times: calendars show 12:30 PM - 5:00 PM with no second time zone
      'DTSTART:20261227T123000',
      'DTEND:20261227T170000',
      'SUMMARY:Nikkah of Abeera with Mustafa',
      'LOCATION:Des Pardes Restaurant\\, Saidpur Village\\, Islamabad\\, Pakistan',
      'DESCRIPTION:Guest Arrival at 12:30 PM\\, Nikkah at 2:00 PM\\, Lunch at 3:00 PM (Pakistan time).',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'abeera-mustafa-nikkah.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });
}

if (audioToggle) {
  audioToggle.addEventListener('click', () => {
    userMutedAudio = audioPlaying;
    setAudioState(!audioPlaying);
  });
}

// RSVP Form Submission
// RSVP via WhatsApp: opens WhatsApp with the guest's reply ready to send to the family.
// Each submit button carries its number in data-whatsapp (international format, digits only).

const rsvpForm = document.getElementById('rsvpForm');
const rsvpSuccess = document.getElementById('rsvpSuccess');
const rsvpSuccessText = document.getElementById('rsvpSuccessText');
const rsvpResetBtn = document.getElementById('rsvpResetBtn');

function buildRsvpMessage({ name, attending, guests, note }) {
  const lines = [
    'Assalam o Alaikum!',
    "RSVP for Abeera & Mustafa's Nikkah (27 December 2026)",
    '',
    `Name: ${name}`,
    `Attending: ${attending === 'yes' ? 'Yes, joyfully accept' : 'No, regretfully decline'}`,
  ];
  if (attending === 'yes') lines.push(`Number of guests: ${guests}`);
  if (note) lines.push(`Message: ${note}`);
  return lines.join('\n');
}

if (rsvpForm && rsvpSuccess) {
  rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('fullName');
    const name = nameInput.value.trim();

    if (!name) {
      nameInput.focus();
      return;
    }

    const attending = rsvpForm.querySelector('input[name="attending"]:checked')?.value;
    const guests = document.getElementById('guests').value || '1';
    const note = document.getElementById('message').value.trim();

    const number =
      e.submitter?.dataset.whatsapp ||
      rsvpForm.querySelector('[data-whatsapp]').dataset.whatsapp;
    const url = `https://wa.me/${number}?text=${encodeURIComponent(
      buildRsvpMessage({ name, attending, guests, note })
    )}`;
    const opened = window.open(url, '_blank');
    if (!opened) window.location.href = url;

    rsvpSuccessText.textContent =
      attending === 'yes'
        ? `We cannot wait to celebrate with you, ${name}. Please tap Send in WhatsApp to deliver your RSVP.`
        : `Thank you for letting us know, ${name}. Please tap Send in WhatsApp to deliver your reply.`;

    rsvpForm.hidden = true;
    rsvpSuccess.hidden = false;
  });

  if (rsvpResetBtn) {
    rsvpResetBtn.addEventListener('click', () => {
      rsvpSuccess.hidden = true;
      rsvpForm.hidden = false;
    });
  }
}
