/**
 * Английский словарь: основной язык и источник формы для остальных.
 * Тексты из документа «Название и тексты osu! итогов 2026» (тред нейминга).
 * В фигурных скобках подставляемые значения, см. fill() в i18n/format.ts.
 * Слово Wrapped в интерфейсе не используем (товарный знак Spotify).
 */
export const en = {
  meta: {
    title: "Reverse Arrow: your osu! 2026 year in review",
    description:
      "Play back your year. Your osu! 2026 recap: maps played, hours, top play, mods, mapper of the year and rank. Sign in with osu! and share the story.",
  },
  brand: {
    name: "Reverse Arrow",
    tagline: "your osu! year 2026",
    slogan: "Play back your year.",
  },
  rulesets: {
    osu: "osu!standard",
    taiko: "osu!taiko",
    fruits: "osu!catch",
    mania: "osu!mania",
  },
  home: {
    lead: "Your 2026 in osu! as a story: maps, hours, your best play, mods and the player you became.",
    login: "Sign in with osu!",
    loginHint: "Hit the year.",
    privacy:
      "We only read your public osu! profile. We never see your password, and you can delete your data at any time.",
    languageLabel: "Language",
    greeting: "Hi, {name}!",
    greetingNoName: "Hi!",
    signedInBody: "You're signed in. Your year is ready.",
    openYear: "See my year",
    logout: "Sign out",
    deleteData: "Delete my data",
    deleteExplain:
      "We'll sign you out, revoke our access to your osu! account and erase everything we stored about you. This can't be undone.",
    deleteConfirm: "Yes, delete everything",
    consent: "By signing in with osu!, you accept the {terms} and {privacy}.",
    consentTerms: "Terms of Use",
    consentPrivacy: "Privacy Policy",
    deleted: "Done. Your data has been deleted.",
    deleteFailed:
      "We couldn't delete your data: the server didn't respond. Nothing was erased and you are still signed in. Please try again in a minute.",
  },
  legal: {
    back: "Home",
    notSet: "[not set]",
  },
  footer: {
    disclaimer: "Unofficial fan project. Not affiliated with ppy Pty Ltd or Spotify.",
    privacy: "Privacy Policy",
    terms: "Terms of Use",
  },
  share: {
    pageTitle: "{name}'s osu! year {year}",
    pageDescription: "What was your year like? Play back your 2026 in osu!",
    heading: "What was your year like?",
    lead: "{name} played back their 2026 in osu! Your turn.",
    cta: "See mine",
    cardAlt: "{name}'s osu! year {year} card",
    notFoundTitle: "This link is switched off",
    notFoundBody: "The player removed it or deleted their data. You can still see your own year.",
  },
  loading: {
    title: "Building your year…",
    phrases: [
      "Counting your misses…",
      "Finding that one sliderbreak…",
      "Warming up your wrist…",
      "Every click counted.",
    ],
    slow: "osu! is busy right now. This can take up to a minute.",
  },
  errors: {
    cancelled: {
      title: "Sign-in cancelled",
      body: "No worries. When you're ready, sign in with osu! and we'll build your year.",
    },
    expired: {
      title: "Your session has expired",
      body: "Sign in with osu! again and we'll pick up where you left off.",
    },
    unavailable: {
      title: "osu! isn't answering",
      body: "The osu! servers are busy or down for a moment. Try again in a minute.",
    },
    invalid: {
      title: "Sign-in didn't go through",
      body: "Something went wrong on the way back from osu!. Please try once more.",
    },
    retry: "Try again",
    dismiss: "Close",
  },
  notFound: {
    code: "404",
    frame: "Miss",
    title: "This page doesn't exist",
    body: "Missed. Go train your aim.",
    home: "Back home",
  },
  crash: {
    frame: "Fail",
    comboLabel: "combo",
    soundHint: "Tap the combo to hear it break",
    title: "Combo broken",
    body: "Something went wrong on our side, not yours. Try again, it usually works on the second go.",
    retry: "Try again",
    home: "Back home",
  },
  reliability: {
    estimate: "about",
    all_time: "all-time",
    last_90_days: "last 90 days",
    allModes: "across all osu! modes",
  },
  /** Пояснение по нажатию на метку точности: откуда цифра и почему она не точная. */
  reliabilityHint: {
    open: "How is this counted?",
    close: "Close",
    archetype:
      "We look at your 2026 plays from your top 200: mods, map length, BPM, accuracy and mappers. Your type is the one you match most closely.",
    favourites: "Counted from your 2026 plays in your top 200, not from every map you played.",
    all_time:
      "osu! counts plays on a map for all time, not by year. So this number covers every year you've played, not just 2026.",
    last_90_days: "osu! keeps rank history for the last 90 days only.",
    allModes:
      "osu! counts monthly plays across all modes together, so taiko, catch and mania are included.",
  },
  comparison: {
    moreThan: "More than {x}% of Reverse Arrow players.",
    top: "You're in the top {y}% of Reverse Arrow players.",
  },
  units: {
    maps: ["map", "maps"],
    hours: ["hour", "hours"],
    days: ["day", "days"],
    times: ["time", "times"],
    spots: ["spot", "spots"],
    newMedals: ["new medal", "new medals"],
  },
  months: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
  slides: {
    intro: { title: "{name}, your 2026 in osu! is ready.", body: "Tap to start." },
    plays: {
      title: "You played {maps}.",
      body: "That's {delta}% more than in 2025.",
      bodyDown: "Every one of them on your own terms.",
    },
    peakMonth: { title: "{month} was your month.", body: "{maps} in 30 days." },
    hours: { title: "About {hours} in osu!", body: "That's {days} straight." },
    topPlay: { title: "Your best play of 2026.", body: "{pp}pp · {mods} · {acc}% · {date}" },
    newTopPlays: {
      title: "{n} of your top 100 were set this year.",
      body: "A growth year, no doubt.",
    },
    mods: { title: "{mods} in {p}% of your top plays.", body: "You know what you like." },
    mostPlayed: {
      title: "All-time, you've played it {times}.",
      body: "Not just in 2026: osu! only counts map plays for all time.",
    },
    favourites: {
      title: "Your mapper of the year: {mapper}.",
      body: "And {artist} owned your headphones.",
    },
    rank: {
      title: "Your rank: #{rank}.",
      body: "Up {spots} in 90 days.",
      peak: "New personal best: #{peak}.",
      /** Точный топ по рангу среди всех игроков режима (из API), не путать с comparison. */
      topAll: "You're in the top {y}% of all {mode} players.",
      bodyDown: "This year's peak: #{peak}. Room to climb back.",
    },
    medals: {
      title: "{medals} in 2026.",
      body: "Rarest: {medal}, held by {r}% of players.",
      comparisonPrefix: "More medals than {x}% of Reverse Arrow players.",
    },
    archetype: { title: "You're a {archetype}.", body: "{why}" },
    capsule: {
      title: "Seal your goals for 2027.",
      body: "Write what you want to achieve. The bottle opens in your 2027 recap.",
      goalLabel: "Goal {i}",
      placeholder: "My goal",
      hint: "Don't include your real name, contacts or other personal details.",
      pick: "Ideas from your stats",
      pickEmpty: "Pick an idea…",
      seal: "Seal it in the bottle",
      working: "Sealing…",
      sealedTitle: "The bottle has set sail.",
      sealedBody: "Sealed on {date}, opens in your 2027 recap. Not before, not even for you.",
      discard: "Take the bottle out and delete",
      discardConfirm: "Really delete? Tap again",
      error: "Something went wrong, try again.",
      loading: "Looking for the bottle…",
      unavailable: "The capsule isn't available right now.",
      ideas: {
        rank: "Rank above #{rank}",
        plays: "{n} maps this year",
        pp: "A {pp}pp play",
        accuracy: "{acc}% accuracy",
        stubbornMap: "Clear that one stubborn map",
        streak: "Play every day for a week",
      },
    },
    summary: {
      title: "Your 2026 in osu!",
      body: "{n} maps · ~{h} h · best play {pp}pp · {archetype}",
      download: "Download",
      share: "Share",
    },
    short: {
      title: "osu! missed you this year.",
      body: "The maps are waiting.",
    },
    noMods: "No mods",
  },
  /** id архетипов совпадают с конфигом архетипов в lib/stats (T4). */
  archetypes: {
    speedDemon: { name: "Speed demon", why: "DT in most of your top plays." },
    aimFarmer: { name: "Aim farmer", why: "Jump maps and big pp numbers." },
    marathoner: { name: "Marathoner", why: "Long maps don't scare you." },
    precisionSurgeon: { name: "Precision surgeon", why: "98%+ average accuracy." },
    hiddenEnjoyer: { name: "Hidden enjoyer", why: "HD on almost everything." },
    explorer: { name: "Explorer", why: "So many different mappers." },
  },
};

/** Форма словаря: строки любые, ключи как в английском. */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { [K in keyof T]: Widen<T[K]> };

export type Dictionary = Widen<typeof en>;
