import englishWords from 'an-array-of-english-words';

/**
 * Extra valid English words, proper nouns, modern terms, acronyms, and game glossary
 * not always present in the base 274k word list.
 */
const EXTRA_VALID_WORDS = new Set<string>([
  'ai', 'api', 'atm', 'bf', 'ceo', 'cia', 'cjd', 'co', 'covid', 'cv', 'diy',
  'dm', 'dms', 'dmv', 'dmz', 'dna', 'dnr', 'dui', 'emt', 'er', 'faq', 'fbi',
  'fop', 'gf', 'ghb', 'gps', 'gsr', 'hipaa', 'hr', 'icu', 'id', 'ids', 'ip',
  'iq', 'irs', 'it', 'led', 'lsd', 'mlm', 'mp3', 'nda', 'nft', 'nicu', 'npc',
  'nsfw', 'od', 'ok', 'omw', 'osha', 'pdf', 'pe', 'pin', 'pr', 'pto', 'ptsd',
  'rip', 'roi', 'sd', 'sos', 'ssn', 'std', 'tmi', 'tnt', 'tsa', 'tv', 'ufo',
  'ui', 'uk', 'un', 'url', 'us', 'usa', 'usb', 'vip', 'vhs', 'vr', 'wifi',
  'zip', '2fa', '40k', '911', '23andme', '401k',
  // Modern / tech / slang / brand / pop culture / scientific nouns
  'airtag', 'alzheimer', 'alzheimers', 'amazon', 'ambien', 'anesthesia',
  'anglerfish', 'antidepressant', 'antidepressants', 'antifreeze', 'app',
  'apps', 'arkham', 'arrakis', 'auschwitz', 'auto', 'autoplay', 'babydoll',
  'bambi', 'barbie', 'basilisk', 'beanbag', 'bedbug', 'bedbugs', 'belladonna',
  'benzos', 'bipolar', 'bitcoin', 'blacklight', 'blackmail', 'bloodstain',
  'boogeyman', 'bot', 'botox', 'bots', 'brainrot', 'brainstem', 'breakup',
  'breakups', 'burnout', 'burner', 'catfish', 'cellphone', 'chatbot',
  'chernobyl', 'chloroform', 'chrysanthemum', 'cinderblock', 'columbus',
  'coraline', 'cordyceps', 'cotard', 'covid', 'crawlspace', 'crypto',
  'cybercrime', 'cyberpunk', 'cyberstalk', 'dashcam', 'deepfake', 'deepfakes',
  'demodex', 'disneyland', 'doomsday', 'doomscroll', 'doomscrolling',
  'doordash', 'doppelganger', 'dox', 'doxx', 'doxxed', 'doxxing', 'dracula',
  'dumbo', 'earphone', 'emoji', 'enron', 'epipen', 'everest', 'ex', 'exes',
  'facebook', 'facetiming', 'fargo', 'fentanyl', 'fermi', 'firenado',
  'fitbit', 'foie', 'foosball', 'frankenstein', 'freddy', 'furby',
  'gaslight', 'gaslighting', 'gattaca', 'ghb', 'ghostface', 'ghosting',
  'gilead', 'gofundme', 'goldilocks', 'google', 'gotham', 'gras', 'gretel',
  'griefbot', 'griefbots', 'gucci', 'guillotine', 'haboob', 'hacksaw',
  'hagfish', 'halloween', 'hannibal', 'hansel', 'hemlock', 'hiroshima',
  'hitler', 'hogwarts', 'homework', 'hospice', 'icloud', 'idiocracy',
  'incognito', 'inoperable', 'instagram', 'insulin', 'ipad', 'iphone',
  'jigsaw', 'jonestown', 'jurassic', 'karma', 'ketamine', 'keycard',
  'krampus', 'kramer', 'landline', 'landmine', 'landmines', 'laptop',
  'lawnmower', 'linkedin', 'liveleak', 'lockdown', 'login', 'malware',
  'manchineel', 'mariana', 'matrix', 'memento', 'meme', 'memes', 'methane',
  'microplastic', 'microplastics', 'midsommar', 'milgram', 'minecraft',
  'mkultra', 'mordor', 'mugshot', 'mugshots', 'muzak', 'nagasaki', 'narcan',
  'netflix', 'neuralink', 'newspeak', 'nocturne', 'nuke', 'nukes', 'online',
  'oreo', 'ortolan', 'ouija', 'overdose', 'overdoses', 'overwork',
  'oxycontin', 'painkiller', 'painkillers', 'panem', 'passwords', 'password',
  'paternity', 'payday', 'paywall', 'pegasus', 'pennywise', 'pharaoh',
  'phishing', 'photobooth', 'pinocchio', 'plastic', 'podcast', 'podcasts',
  'pokemon', 'pompeii', 'ponzi', 'pornhub', 'postit', 'postits', 'prenup',
  'prion', 'prions', 'pripyat', 'progeria', 'prozac', 'psycho', 'ramen',
  'ransomware', 'rapunzel', 'realtor', 'reddit', 'repo', 'ringtone', 'roko',
  'rolex', 'romcom', 'roofie', 'roofies', 'sahara', 'scaphism', 'screenshot',
  'screenshots', 'selfie', 'selfies', 'sextortion', 'shadowban', 'shopify',
  'sidehustle', 'skunk', 'slack', 'slenderman', 'smartwatch', 'snitch',
  'solipsism', 'spotify', 'spyware', 'stalin', 'stanford', 'subpoena',
  'sunsetting', 'supercar', 'supercars', 'superyacht', 'swatting',
  'tamagotchi', 'taser', 'taxidermy', 'teratoma', 'tesla', 'texting',
  'thanksgiving', 'therapist', 'tiktok', 'tinder', 'titanic', 'torrent',
  'torrenting', 'trepanation', 'tumblr', 'tuskegee', 'tweet', 'tweets',
  'twitter', 'uber', 'unblinking', 'unclaimed', 'unfiltered', 'unhoused',
  'unmissed', 'unresponsive', 'upside', 'username', 'vape', 'vaping',
  'veneer', 'veneers', 'versailles', 'vicodin', 'videogame', 'viral',
  'voicemail', 'voicemails', 'warhammer', 'webmd', 'wendigo', 'westeros',
  'westworld', 'whatsapp', 'wikipedia', 'wikihow', 'woodchipper', 'workout',
  'workweek', 'worldstar', 'xanax', 'xbox', 'xray', 'yearbook', 'youtube',
  'zillow', 'zoloft', 'zombie', 'zombies', 'zoom', 'zyklon', 'bloodstained',
  'bloodbath', 'bloody', 'heartbreak', 'heartbeat', 'headstone', 'gravestone',
  'deadbolt', 'deadbeat', 'backyard', 'bathroom', 'bedroom', 'childhood',
  'classmate', 'coworker', 'crossroads', 'daylight', 'doorbell', 'doorstep',
  'drywall', 'eyeglasses', 'eyeball', 'fingerprint', 'fingerprints',
  'fireplace', 'flashlight', 'floorboard', 'floorboards', 'footstep',
  'footsteps', 'girlfriend', 'boyfriend', 'grandparent', 'grandparents',
  'grandma', 'grandpa', 'groupchat', 'gunshot', 'gunshots', 'headlight',
  'headlights', 'housewife', 'manhole', 'nightstand', 'nightmare',
  'nosebleed', 'notebook', 'notebooks', 'overdose', 'overthink', 'paperwork',
  'pillowcase', 'playground', 'pothole', 'potholes', 'raincoat', 'roadkill',
  'roommate', 'roommates', 'schoolroom', 'searchbar', 'seatbelt', 'shoelace',
  'shoelaces', 'sidewalk', 'skylight', 'sleepwalk', 'sleepwalking',
  'soundproof', 'spiderweb', 'stepdad', 'stepmom', 'stepsister',
  'stopwatch', 'streetlight', 'streetlights', 'sunflower', 'sunlight',
  'tombstone', 'toothbrush', 'toothpaste', 'watchtower', 'waterfall',
  'wheelchair', 'whistleblower', 'whitewash', 'windshield', 'workplace',
  'workday', 'backstory', 'afterlife', 'lifespan', 'longevity', 'overdraft',
  'paycheck', 'paternity', 'maternity', 'unfaithful', 'unloved', 'unmarked',
  'unspoken', 'unsolved', 'burnout', 'stepfather', 'stepmother',
  'gunpowder', 'bloodlust', 'deathwatch', 'sleepover', 'hellhole',
  'deathbed', 'manhunt', 'bloodline', 'catwalk', 'lockout',
  'heartache', 'heartburn', 'nightfall', 'graveyard', 'flatbed',
  'snowmelt', 'snowfall', 'ashfall', 'headgear', 'headroom',
  'downsize', 'downsizing', 'rightsizing', 'offboard', 'onboard',
  'firearm', 'shoplift', 'shoplifting', 'jaywalk', 'jaywalking',
  'brainwash', 'mindset', 'overthink', 'overthinking', 'overexplain',
  'overexplaining', 'gaslight', 'underwater', 'overweight', 'underpaid',
  'unpaid', 'childlike', 'childish', 'poisonous', 'deadliest',
  'cemetery', 'morgue', 'coroner', 'mortician', 'coffins', 'caskets',
  'skeletons', 'shadows', 'ghosts', 'demons', 'vampires', 'zombies',
  'victorian', 'colosseum', 'pharaohs', 'pyramids', 'everest',
]);

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from',
  'and', 'or', 'is', 'are', 'was', 'were', 'be', 'been', 'it', 'its', 'my',
  'your', 'our', 'their', 'his', 'her', 'me', 'you', 'us', 'them', 'no', 'not',
  'never', 'always', 'too', 'very', 'just', 'still', 'all', 'one', 'two',
  'three', 'four', 'five', 'six', 'seven', 'ten', 'than', 'that', 'this',
  'who', 'what', 'when', 'where', 'why', 'how', 'if', 'up', 'out', 'off',
  'down', 'into', 'over', 'under', 'after', 'before', 'without', 'while',
  'dont', 'cant', 'wont', 'isnt', 'arent', 'didnt', 'doesnt', 'im', 'youre',
  'theyre', 'ive', 'weve', 'id', 'ill', 'youll', 'theyll', 'some', 'more',
  'nothing', 'nobody', 'someone', 'anyone', 'everyone', 'anything', 'something',
  'everything', 'other', 'own', 'so', 'as', 'do', 'does', 'did', 'has', 'have',
  'had', 'get', 'got', 'go', 'gone', 'going', 'can', 'will', 'would', 'could',
  'should', 'being', 'about', 'against', 'between', 'through', 'because',
  'every', 'each', 'many', 'much', 'less', 'few', 'only', 'first', 'last',
  'old', 'new', 'bad', 'good', 'real', 'fake', 'true', 'false', 'big', 'small',
]);

let cachedWordSet: Set<string> | null = null;

function getWordSet(): Set<string> {
  if (!cachedWordSet) {
    cachedWordSet = new Set<string>(englishWords);
  }
  return cachedWordSet;
}

export function isSingleEnglishWord(rawToken: string): boolean {
  const token = rawToken
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^['"-]+|['"-]+$/g, '');
  if (!token) return false;
  if (/^\d+$/.test(token)) return true; // numbers allowed as part of a phrase ("3 am", "1984")
  if (!/^[a-z0-9'-]+$/.test(token)) return false;

  // Reject keyboard-smash gibberish: 4+ identical letters or 6+ consonants in a row
  if (/(.)\1{3,}/.test(token)) return false;
  if (/[bcdfghjklmnpqrstvwxz]{6,}/.test(token)) return false;

  const dict = getWordSet();
  if (dict.has(token) || EXTRA_VALID_WORDS.has(token) || STOP_WORDS.has(token)) {
    return true;
  }

  // Handle possessives & contractions
  if (token.endsWith("'s")) {
    const base = token.slice(0, -2);
    if (base.length >= 2 && (dict.has(base) || EXTRA_VALID_WORDS.has(base))) return true;
  }
  if (token.includes("'")) {
    const stripped = token.replace(/'/g, '');
    if (dict.has(stripped) || EXTRA_VALID_WORDS.has(stripped) || STOP_WORDS.has(stripped)) {
      return true;
    }
    const parts = token.split("'").filter(Boolean);
    if (parts.length === 2 && isSingleEnglishWord(parts[0])) return true;
  }

  // Handle hyphenated words
  if (token.includes('-')) {
    const parts = token.split('-').filter(Boolean);
    if (parts.length >= 2 && parts.every((part) => isSingleEnglishWord(part))) {
      return true;
    }
  }

  // Light inflection checks
  if (token.length >= 4) {
    const candidates = [
      token.endsWith('s') ? token.slice(0, -1) : '',
      token.endsWith('es') ? token.slice(0, -2) : '',
      token.endsWith('ies') ? token.slice(0, -3) + 'y' : '',
      token.endsWith('ed') ? token.slice(0, -2) : '',
      token.endsWith('ed') ? token.slice(0, -1) : '',
      token.endsWith('ing') ? token.slice(0, -3) : '',
      token.endsWith('ing') ? token.slice(0, -3) + 'e' : '',
      token.endsWith('er') ? token.slice(0, -2) : '',
      token.endsWith('ly') ? token.slice(0, -2) : '',
      token.endsWith('ness') ? token.slice(0, -4) : '',
    ];
    for (const c of candidates) {
      if (c && (dict.has(c) || EXTRA_VALID_WORDS.has(c))) return true;
    }
  }

  return false;
}

/**
 * Checks whether an answer phrase actually carries real English meaning.
 * Rejects gibberish, single nonsense consonants, pure numbers, or unintelligible strings.
 */
export function isMeaningfulEnglishPhrase(phrase: string): boolean {
  const cleaned = phrase
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .trim();

  if (!cleaned || cleaned.length < 2) return false;
  if (/^\d[\d\s]*$/.test(cleaned)) return false; // pure numbers alone aren't English words

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 8) return false;

  // Reject single-letter answers (except "a" isn't a real trivia answer)
  if (tokens.length === 1 && tokens[0].replace(/[^a-z]/g, '').length < 2) return false;

  let validCount = 0;
  let alphaTokens = 0;
  for (const t of tokens) {
    if (/[a-z]/.test(t)) alphaTokens++;
    if (isSingleEnglishWord(t)) validCount++;
  }

  if (alphaTokens === 0) return false;
  // Require every word in 1-2 word answers to be valid English;
  // allow 1 proper noun / rare word inside longer 3+ word phrases if most are real English.
  if (tokens.length <= 2) return validCount === tokens.length;
  return validCount >= tokens.length - 1 && validCount / tokens.length >= 0.66;
}

/** Levenshtein distance for typo-tolerance against curated answer banks */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

export function extractContentTokens(phrase: string): string[] {
  return phrase
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}
