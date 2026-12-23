/**
 * Dark-valence English lexicon (0-100 darkness score) for deterministic scoring
 * of valid unbanked English answers (and translated Hindi/Gujarati answers).
 */
export const DARK_LEXICON: Record<string, number> = {
  // 90-100: Abyssal / pitch-black macabre, tragic finality, visceral dread
  corpse: 96, cadaver: 95, autopsy: 91, coffin: 92, casket: 93, shroud: 90,
  embalm: 93, embalming: 94, cremation: 88, crematorium: 90, necropolis: 92,
  stillborn: 98, miscarriage: 93, infanticide: 98, genocide: 98, massacre: 95,
  holocaust: 97, extermination: 95, atrocity: 92, mutilation: 96, dismember: 96,
  dismembered: 96, decapitation: 96, beheading: 95, guillotine: 94, cannibal: 96,
  cannibalism: 97, cyanide: 96, arsenic: 93, ricin: 95, anthrax: 94, sarin: 96,
  chlorine: 82, chloroform: 94, formaldehyde: 93, hemlock: 85, belladonna: 85,
  wolfsbane: 84, oleander: 82, nightshade: 85, prion: 94, rabies: 88,
  ebola: 88, sepsis: 80, gangrene: 80, necrosis: 88, rot: 72, rotting: 78,
  putrid: 82, putrefaction: 92, decomposition: 88, decompose: 84, maggot: 84,
  maggots: 84, carrion: 90, carcass: 85, slaughterhouse: 90, slaughter: 86,
  butcher: 78, torture: 94, torment: 86, agony: 88, anguish: 84, crucifixion: 92,
  execution: 90, executioner: 93, noose: 95, hanging: 90, gallows: 91,
  ransom: 82, hostage: 88, kidnapping: 86, kidnap: 84, abduction: 88,
  trafficking: 95, suicide: 94, overdose: 90, asphyxiation: 94, suffocation: 92,
  drowning: 78, drown: 74, starvation: 88, famine: 84, plague: 82,
  abyss: 84, oblivion: 88, charnel: 94, sepulcher: 86, ossuary: 90,
  mausoleum: 82, catacombs: 88, grave: 76, graveyard: 78, cemetery: 75,
  tomb: 78, tombstone: 78, headstone: 78, urn: 82, pyre: 88,
  murder: 92, murderess: 92, murderer: 92, homicide: 91, manslaughter: 86,
  assassin: 82, assassination: 85, serial: 72, psychopath: 84, sociopath: 82,
  stalker: 84, stalking: 82, predator: 80, abuse: 90, abusive: 88,
  neglect: 78, abandonment: 82, abandoned: 74, orphan: 80, orphanage: 78,
  widow: 76, mourning: 74, funeral: 76, eulogy: 74, obituary: 82,
  hospice: 84, palliative: 82, terminal: 86, inoperable: 88, malignant: 85,
  flatline: 94, coma: 80, paralysis: 84, dementia: 86, alzheimer: 86,
  alzheimers: 86, amnesia: 64, lobotomy: 92, electroshock: 86, asylum: 80,
  shriek: 72, screaming: 70, scream: 68, sobbing: 68, wailing: 74,
  bleeding: 74, blood: 76, bloodshed: 88, bloodbath: 92, gore: 90,
  hemorrhage: 84, severed: 95, amputated: 88, amputation: 88, bone: 64,
  bones: 70, skull: 76, skeleton: 70, flesh: 78, organs: 78,
  marrow: 74, entrails: 92, viscera: 90, corpseflower: 93, coffinbirth: 98,
  nuclear: 80, radiation: 82, fallout: 84, wasteland: 78, apocalypse: 82,
  extinction: 88, doomsday: 84, annihilation: 92, devastation: 78,
  napalm: 92, phosphorus: 90, landmine: 88, warhead: 88, missile: 82,
  grenade: 80, bomb: 78, arson: 88, inferno: 74, ash: 62, ashes: 68,

  // 60-85: Bleak / sinister / crime / psychological darkness
  poison: 80, toxin: 78, toxic: 66, venom: 72, venomous: 74,
  lethal: 82, fatal: 80, deadly: 78, death: 80, dying: 82, dead: 78,
  die: 72, kill: 80, killer: 84, weapon: 72, gun: 70, pistol: 70,
  rifle: 68, shotgun: 72, bullet: 70, knife: 66, blade: 68, dagger: 72,
  razor: 80, scalpel: 80, machete: 78, axe: 66, hatchet: 70,
  chainsaw: 76, hacksaw: 80, crowbar: 68, shovel: 62, rope: 68,
  chain: 60, chains: 62, handcuff: 68, handcuffs: 68, shackle: 72,
  shackles: 74, cage: 72, dungeon: 80, prison: 70, jail: 64,
  cell: 58, solitary: 82, inmate: 68, convict: 68, felon: 70,
  felony: 68, crime: 68, criminal: 66, warrant: 68, arrest: 62,
  subpoena: 68, indictment: 72, verdict: 56, guilty: 68, sentence: 64,
  confession: 68, alibi: 68, evidence: 66, witness: 62, informant: 70,
  blackmail: 84, extortion: 84, bribe: 70, bribery: 70, corruption: 70,
  fraud: 64, scam: 58, embezzlement: 72, betrayal: 78, betray: 74,
  treason: 78, traitor: 74, deceit: 66, deception: 64, manipulation: 72,
  gaslighting: 76, lie: 50, lies: 52, liar: 56, fraudster: 64,
  cheating: 60, affair: 62, infidelity: 68, divorce: 64, custody: 74,
  alimony: 58, eviction: 68, foreclosure: 70, bankruptcy: 66, debt: 58,
  poverty: 68, homeless: 70, homelessness: 74, beggar: 64, slum: 64,
  hunger: 62, starving: 74, starve: 72, cancer: 82, tumor: 78,
  disease: 64, illness: 58, infection: 62, virus: 58, parasite: 76,
  addiction: 78, addict: 74, alcoholism: 76, alcoholic: 72, withdrawal: 74,
  heroin: 86, fentanyl: 90, cocaine: 70, meth: 80, opioid: 74,
  opioids: 76, morphine: 80, sedative: 72, syringe: 76, needle: 66,
  depression: 76, despair: 82, hopelessness: 84, dread: 74, terror: 80,
  horror: 74, nightmare: 68, trauma: 80, ptsd: 82, anxiety: 56,
  paranoia: 70, delusion: 70, hallucination: 72, madness: 74, insane: 68,
  insanity: 74, grief: 76, sorrow: 68, regret: 68,
  guilt: 76, remorse: 74, shame: 70, humiliation: 66, rejection: 58,
  loneliness: 72, lonely: 66, isolation: 72, emptiness: 76, hollow: 68,
  numbness: 76, apathy: 70, bitterness: 64, resentment: 66, grudge: 58,
  revenge: 78, vengeance: 80, hatred: 76, hate: 64, loathing: 74,
  rage: 68, fury: 68, wrath: 74, violence: 78, brutality: 84,
  cruelty: 82, cruel: 78, sinister: 76, evil: 72, wicked: 66,
  curse: 72, cursed: 72, hex: 68, omen: 68, doom: 76,
  hell: 72, devil: 66, demon: 72, satan: 74, cult: 78,
  ritual: 64, sacrifice: 78, ghost: 60, phantom: 64, haunt: 66,
  haunted: 68, haunting: 70, wraith: 76, specter: 72, poltergeist: 68,
  vampire: 64, zombie: 62, monster: 68, beast: 56, shadow: 54,
  darkness: 60, dark: 50, midnight: 50, void: 74, silence: 52,
  whisper: 58, fog: 40, ruin: 66, ruins: 64, decay: 72,
  mold: 48, rust: 42, scar: 58, scars: 62, wound: 68,
  bruise: 62, injury: 54, fracture: 58, broken: 56, shattered: 64,
  crushed: 68, burned: 68, burnt: 68, charred: 78, scorched: 68,
  strangled: 88, choked: 82, stabbed: 84, shot: 76, beaten: 82,
  trapped: 70, buried: 78, sunken: 64, lost: 46, missing: 64,
  forgotten: 72, erased: 72, invisible: 54, silent: 48, empty: 56,
  cold: 44, frozen: 58, bleak: 72, grim: 70, morbid: 76,
  sin: 64, sinner: 66, punishment: 66, damnation: 84, purgatory: 76,
  vulture: 70, crow: 52, raven: 56, hyena: 62, snake: 52,
  spider: 44, rat: 46, roach: 44,
  leeches: 62, tick: 46, worm: 54, worms: 60, dust: 40,

  // 20-55: Mild / suspicious / uneasy / cynical everyday
  secret: 46, secrets: 48, mystery: 34, stranger: 38, ex: 36,
  argument: 38, fight: 42, angry: 38, anger: 42, jealous: 42,
  jealousy: 44, envy: 46, greed: 52, selfish: 44, ego: 34,
  stress: 38, burnout: 48, exhaustion: 42, fatigue: 36, insomnia: 50,
  tired: 26, bored: 20, boring: 16, awkward: 24, cringe: 22,
  embarrassment: 38, mistake: 36, failure: 50, fail: 42, quit: 32,
  fired: 52, layoff: 56, audit: 44, bill: 28, bills: 30,
  tax: 26, taxes: 28, rent: 32, mortgage: 36, fine: 24,
  scary: 40, fear: 56, spooky: 32, creepy: 46, weird: 28,
  strange: 26, eerie: 52, uncanny: 54, suspicious: 40, shady: 44,
  basement: 48, attic: 42, closet: 32, cellar: 48, alley: 46,
  tunnel: 40, cave: 38, sewer: 50, sewage: 52, swamp: 42,
  hospital: 44, clinic: 34, dentist: 32, doctor: 24, surgery: 54,
  pill: 38, pills: 46, medicine: 32, alcohol: 44, booze: 46,
  whiskey: 42, vodka: 42, wine: 28, beer: 24, cigarette: 42,
  smoke: 34, fire: 42, alarm: 32, siren: 46, sirens: 48,
  glass: 28, shard: 62, mirror: 32, clock: 26, lock: 32,
  key: 22, diary: 36, journal: 30, letter: 24, note: 24,
  photo: 20, camera: 36, tracker: 54, surveillance: 66, spy: 48,
  spyware: 68, hacker: 48, hacking: 50, malware: 58, phishing: 50,
  trash: 26, garbage: 26, vomit: 48, puke: 46,
  urine: 48, feces: 50, dirt: 24, mud: 24, stain: 38,
  bleach: 54, acid: 64, gasoline: 50, oil: 24, wire: 28,
  tape: 28, hammer: 36, wrench: 28, drill: 36, saw: 48,
  scissors: 30, pin: 26, nail: 34, nails: 36,
  ring: 24, watch: 22, doll: 46, clown: 48, puppet: 46,
  mask: 42, costume: 24, candle: 26, storm: 32, thunder: 30,
  lightning: 34, flood: 44, earthquake: 46, drought: 52, wildfire: 54,
  ice: 20, snow: 20, winter: 26, night: 36, rain: 22,
  ocean: 28, lake: 24, abyssal: 84, trench: 52, ship: 24,
  wreck: 52, crash: 58, accident: 48, tire: 20, car: 14,
  money: 26, cash: 28, gold: 24, diamond: 22, bank: 24,
  lawyer: 36, court: 42, courtroom: 48, judge: 36, jury: 42,
  police: 38, cop: 36, fbi: 52, military: 44, war: 74,
  battle: 54, soldier: 46, shield: 24, wall: 24,
  border: 34, fence: 28, door: 18, window: 18, floor: 16,
  bed: 18, phone: 20, laptop: 16, screen: 22, password: 28,
  history: 22, search: 22, memory: 36, memories: 38, dream: 24,
  sleep: 26, tears: 46, crying: 44, cry: 42, frown: 26,
  smile: 18, laugh: 20, laughter: 22, joke: 20, prank: 30,
  rule: 22, promise: 32, vow: 38, truth: 32, hope: 24,
  trust: 30, loyalty: 28, love: 20, kiss: 14, hug: 12,
  wedding: 22, marriage: 30, family: 20, parent: 20, parents: 22,
  child: 26, baby: 22, kid: 20, mom: 18, dad: 18,
  friend: 16, neighbor: 22, boss: 28, office: 18, job: 16,
  school: 18, teacher: 18, bully: 58, bullying: 66, rumor: 42,
  gossip: 34, scandal: 56, drama: 34, fame: 26, clout: 30,
  // Normal everyday anchor entries (low darkness)
  flower: 6, flowers: 6, rose: 6, milk: 4, bread: 4, water: 4,
  apple: 4, banana: 4, cheese: 6, cake: 6, cookie: 4, coffee: 8,
  tea: 4, soup: 4, pizza: 6, ramen: 8, sandwich: 4, chocolate: 6,
  salad: 4, shoe: 6, shoes: 6, sock: 4, hat: 4, shirt: 4,
  book: 6, pen: 4, paper: 6, pencil: 4, lamp: 4, chair: 4,
  table: 4, cup: 4, mug: 4, bowl: 4, spoon: 4, broom: 4,
  rake: 4, hose: 4, seed: 4, seeds: 4, tree: 6, leaf: 4,
  grass: 4, sun: 4, cloud: 4, bird: 6, robin: 4, duck: 4,
  dog: 6, puppy: 4, cat: 8, kitten: 4, fish: 6, rabbit: 4,
  butter: 4, sugar: 6, salt: 6, gift: 6, toy: 8, game: 6,
  music: 6, song: 6, park: 6, beach: 6, library: 6, house: 8,
  home: 6, package: 5, parcel: 5, box: 6, bag: 5, coat: 4,
};

/**
 * Computes average + peak darkness valence from an English phrase.
 * Peak dominates because one brutal word ("severed finger", "dead baby")
 * makes an entire short phrase drastically darker!
 */
export function estimateLexiconDarkness(englishPhrase: string): number {
  const words = englishPhrase
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 10;

  let peak = 0;
  const matched: number[] = [];
  for (const w of words) {
    const clean = w.replace(/^['-]+|['-]+$/g, '');
    const score =
      DARK_LEXICON[clean] ??
      (clean.endsWith('s') ? DARK_LEXICON[clean.slice(0, -1)] : undefined) ??
      (clean.endsWith('ed') ? DARK_LEXICON[clean.slice(0, -2)] : undefined) ??
      (clean.endsWith('ing') ? DARK_LEXICON[clean.slice(0, -3)] : undefined);
    if (typeof score === 'number') {
      matched.push(score);
      if (score > peak) peak = score;
    }
  }

  if (matched.length === 0) return 12; // Normal / neutral everyday word
  const avg = matched.reduce((sum, n) => sum + n, 0) / matched.length;
  // Blend peak heavily with average, plus slight bonus for dark combos ("bloody knife", "dead body")
  const comboBoost = matched.length >= 2 && peak >= 60 ? 6 : 0;
  return Math.min(96, Math.round(peak * 0.72 + avg * 0.28 + comboBoost));
}
