/**
 * ============================================================================
 * CENTRAL BIRTHDAY PERSONALISATION CONFIG
 * ============================================================================
 * Edit ANY text, names, age, messages, gallery categories, drone show settings,
 * music settings, or theme colors here without modifying any React components.
 */

export const birthdayConfig = {
  // --------------------------------------------------------------------------
  // 1. RECIPIENT & SENDER DETAILS
  // --------------------------------------------------------------------------
  recipientName: 'Kairavi',
  recipientNickname: 'You',
  senderName: 'Someone Special',

  birthdayAge: '',
  showAge: false,
  decorativeNumber: '01',
  numberBalloonNote: 'Day one of your brightest chapter yet.',

  birthdayTitle: 'Happy Birthday!',
  experienceSubtitle: 'An interactive aurora & starlight birthday keepsake.',

  // --------------------------------------------------------------------------
  // 2. WELCOME / DEVICE RECOMMENDATION SCREEN
  // --------------------------------------------------------------------------
  welcome: {
    eyebrow: 'A Starlight Velvet Keepsake',
    heading: 'Someone made something special for you...',
    subheading:
      "A little surprise is waiting. But first, let's make sure you experience it the best way.",
    laptopButton: 'Open on Laptop for the Best Experience',
    mobileButton: 'Continue on My Phone',
    laptopHint:
      'Desktop & laptop screens unlock the wider sky, cursor wand sparkles, interactive drone formations, and spatial parallax — though every interaction is crafted for your phone too.',
    desktopContinueHint: 'You are already on a wide screen — ready when you are.',
    mobileQuickHint:
      'Tailored for portrait touch screens with swipe gestures & tap surprises.',
    skipIntroLabel: 'Skip Intro & Jump to Balloon Sky',
  },

  // --------------------------------------------------------------------------
  // 3. CINEMATIC OPENING SCENE
  // --------------------------------------------------------------------------
  intro: {
    lines: [
      { text: 'Hey, You...', pauseAfterMs: 950, style: 'whisper' },
      { text: "Today isn't just another day.", pauseAfterMs: 1200, style: 'editorial' },
      {
        text: 'Because today, the world got a little more beautiful.',
        pauseAfterMs: 1350,
        style: 'editorial',
      },
      { text: 'Happy Birthday!', pauseAfterMs: 850, style: 'hero' },
    ],
    ctaLabel: "Let's Begin ✨",
    envelopeLabel: 'Sealed with champagne light — tap to open',
  },

  // --------------------------------------------------------------------------
  // 4. BALLOON WORLD SETTINGS
  // --------------------------------------------------------------------------
  balloonWorld: {
    heading: 'The Sky of Little Surprises',
    subheading:
      'Pop each floating balloon to reveal heartfelt memory photos and folded starlight notes at your own pace.',
    mobileSubheading: 'Tap each glowing balloon to reveal a photo memory or folded note.',
    totalBalloons: 7,
    unlockedHeading: 'You just unlocked all the little surprises!',
    unlockedSubheading:
      'Every balloon in tonight’s sky held a piece of this celebration.',
    nextChapterLabel: "There's Still More...",
    relaunchLabel: 'Float Balloons Again',
  },

  // --------------------------------------------------------------------------
  // 5. BIRTHDAY CAKE & CANDLE BLOWING
  // --------------------------------------------------------------------------
  cake: {
    heading: 'Make a Wish',
    preBlowPrompt: 'Make a wish...',
    preBlowInstruction: 'Now blow out your candles!',
    candleCount: 5,
    micButtonLabel: 'Use Microphone to Blow',
    micListeningLabel: 'Listening... blow softly toward your mic',
    micDeniedHint:
      'Microphone access is turned off — no worries at all! Tap the button or swipe across the flames below.',
    touchButtonLabel: 'Tap to Blow Out Candles',
    swipeHint: 'Or gently swipe across the candle flames',
    postBlowHeading: 'May every wish you make find its way to you.',
    postBlowSubtext:
      'May this new year bring radiant mornings, effortless laughter, and dreams that outgrow everything you imagined.',
    relightLabel: 'Relight Candles',
    nextLabel: 'Unseal Your Letter',
  },

  // --------------------------------------------------------------------------
  // 6. SEALED BIRTHDAY LETTER
  // --------------------------------------------------------------------------
  letter: {
    eyebrow: 'Sealed Starlight Note',
    heading: 'Words Kept Just for Today',
    envelopePrompt: 'Tap the wax seal to unseal and unfold your birthday letter',
    salutation: 'Dearest Kairavi,',
    paragraphs: [
      "Happy Birthday, Kairavi! 😍🥰🥳 May God always bless you, may all your dreams come true, and may all your wishes be fulfilled. May you always stay happy and energetic, and please don't ruin your cute smile with overthinking. I don't know why I am so happy today — mari excitement no koi par nathi — and the thing is, I can't express this feeling to you in words, but I know you will understand.",
      'Thank you for being there at every moment, thank you for your care and politeness, thank you for making my memories the best, thank you for talking with me, and thank you for everything.',
      "Sorry for disturbing you every time, and sorry for forcing you to talk to me — I force you because I don't have anyone like you 😭. You complete my feelings. Sorry for hurting you, and sorry for raising my voice on Chicham Bridge; I didn't mean to scare you or shout at you, sorry yarr.",
      "My bad luck is that I don't know you that well, so I can't even write more about that — and right now the situation is, tu mane pase nai ava da tari, and agar tu ava da to ana thi saru koi nath, but it's just a dream.",
      "Let's change the topic — anyway, it's your birthday! Enjoy your day and stay happy all day. Tari hasi tara modha thi javi na joia, bus atly kar je, and enjoy your day.",
    ],
    closing: '',
    signature: 'Your Pratham',
    nextLabel: 'Open the Memory Showcase',
  },

  // --------------------------------------------------------------------------
  // 7. CURATED 5-MEMORY SHOWCASE
  // --------------------------------------------------------------------------
  gallery: {
    eyebrow: 'Curated Keepsake',
    heading: 'The Memory Showcase',
    subheading:
      'Five cherished photographs gliding slowly in a 3D circular orbit. Hover to pause, drag to turn, or tap any portrait to inspect.',
    nextLabel: 'Launch the Drone Show ✨',
  },

  // --------------------------------------------------------------------------
  // 8. SKY DRONE LIGHT SHOW SETTINGS
  // --------------------------------------------------------------------------
  droneShow: {
    eyebrow: '3D Sky Hologram Choreography',
    heading: '3D Portrait Drone Light Show',
    // Dedicated single curated portrait (replaceable via /public/assets/photos/drone-portrait.png)
    defaultPhoto: '/assets/photos/drone-portrait.png',
    defaultName: 'HAPPY BIRTHDAY KIKI',
    colorfulModeDefault: true,
    nextLabel: 'Enter the Grand Finale',
  },

  // --------------------------------------------------------------------------
  // 9. FINAL CELEBRATION
  // --------------------------------------------------------------------------
  finale: {
    eyebrow: 'Chapter 07 · The End',
    heading: 'HAPPY BIRTHDAY!',
    subtext:
      'Every balloon wish, glowing candle, unsealed note, memory, and sky portrait stays tucked right here with you. May the year ahead bring effortless peace and a thousand bright mornings.',
    closingTag: 'The End · Wishes Kept Forever',
    replayLabel: 'Replay the Journey',
    revisitGalleryLabel: 'Revisit Memories',
  },

  // --------------------------------------------------------------------------
  // 10. AUDIO & MUSIC SETTINGS
  // --------------------------------------------------------------------------
  music: {
    trackPath: '/assets/audio/background-music.mp3',
    popSoundPath: '/assets/audio/pop.mp3',
    magicSoundPath: '/assets/audio/magic.mp3',
    trackTitle: 'Midnight Music Box',
    defaultVolume: 0.45,
    autoplayAfterGesture: true,
  },

  // --------------------------------------------------------------------------
  // 11. NOCTURNE EMERALD & CHAMPAGNE VELVET PALETTE TOKENS
  // --------------------------------------------------------------------------
  theme: {
    midnight: '#060E14',
    deepSlate: '#0D1E27',
    roseBlush: '#F29F9E',
    coral: '#F49C74',
    seafoam: '#7CE0C3',
    cream: '#F7E7CE',
    champagneGold: '#F4CE86',
    warmWhite: '#FFF8F0',
  },
};
