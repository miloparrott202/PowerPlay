import { TECH_TREE, type TechCategory } from "./techTree";

// ── Types ────────────────────────────────────────────────────

export interface EventEffects {
  budgetDelta?: number;
  envScoreDelta?: number;
  publicOpinionDelta?: number;
  demandMultiplier?: number;
  gridCapacityDelta?: number;
  lockCategory?: { category: TechCategory; turns: number };
  costPenalty?: { category: TechCategory; multiplier: number; turns: number };
}

export interface EventChoice {
  id: string;
  label: string;
  effects: EventEffects;
}

export interface GameEvent {
  id: string;
  name: string;
  description: string;
  year?: number;
  /** If undefined, probability is 1.0 (fixed event) */
  probability?: number;
  /** Condition: only roll for this event if predicate passes */
  condition?: (state: EventCheckState) => boolean;
  effects: EventEffects;
  /** If present, player must pick one; chosen effects replace `effects` */
  choices?: EventChoice[];
}

/** Minimal slice of game state the event engine needs for condition checks */
export interface EventCheckState {
  year: number;
  turn: number;
  budget: number;
  envScore: number;
  publicOpinion: number;
  gridDemand: number;
  gridCapacity: number;
  purchasedTechIds: string[];
  cumulativeRD: number;
  turnsSinceLastRD: number;
  demandMultiplier: number;
}

// ── Helpers ──────────────────────────────────────────────────

function countTechsByCategory(
  purchasedIds: string[],
  category: TechCategory
): number {
  return purchasedIds.filter((id) => {
    const node = TECH_TREE.find((t) => t.id === id);
    return node?.category === category;
  }).length;
}

// ═════════════════════════════════════════════════════════════
//  FIXED HISTORICAL EVENTS (100% trigger rate in their year)
// ═════════════════════════════════════════════════════════════

export const FIXED_EVENTS: GameEvent[] = [
  // ── 1954: Atoms for Peace ──────────────────────────────────
  {
    id: "atoms_for_peace_1954",
    name: "Atoms for Peace",
    description:
      "The President unveils 'Atoms for Peace'—a bold initiative proposing that the same technology capable of reducing entire cities to glass could also, with minor adjustments, boil water for electricity. The public cautiously embraces the notion that harnessing the power of the sun itself is a perfectly safe neighborhood activity.",
    year: 1954,
    effects: {
      publicOpinionDelta: 10,
      costPenalty: { category: "nuclear", multiplier: 0.8, turns: 5 },
    },
  },

  // ── 1973: OPEC Oil Embargo ─────────────────────────────────
  {
    id: "opec_embargo_1973",
    name: "OPEC Oil Embargo",
    description:
      "OPEC turns off the spigot, and suddenly every barrel of crude costs roughly its weight in vintage Bordeaux. Motorists queue for hours at gas stations displaying 'Sorry, No Gas Today' signs, while your fossil-fuel-dependent grid hemorrhages money faster than a senator at a lobster dinner. Perhaps that 'energy independence' memo deserved more than a cursory glance.",
    year: 1973,
    effects: {
      costPenalty: { category: "fossil", multiplier: 2.0, turns: 4 },
      publicOpinionDelta: -10,
      budgetDelta: -5.0,
    },
  },

  // ── 1979: Three Mile Island ────────────────────────────────
  {
    id: "three_mile_island_1979",
    name: "Three Mile Island Incident",
    description:
      "A partial meltdown at a Pennsylvania reactor introduces the phrase 'nuclear incident' into suburban vocabulary. While the actual radiation release is statistically less dangerous than a cross-country flight, the PR damage is—as industry spokespersons will spend decades explaining—somewhat more significant. The anti-nuclear lobby sends a fruit basket to the plant's operators.",
    year: 1979,
    effects: {
      publicOpinionDelta: -8,
      costPenalty: { category: "nuclear", multiplier: 1.3, turns: 3 },
    },
  },

  // ── 1986: Chernobyl Disaster ───────────────────────────────
  {
    id: "chernobyl_1986",
    name: "Chernobyl Disaster",
    description:
      "A catastrophic reactor meltdown in Soviet Ukraine creates a 30-kilometer exclusion zone and a permanent entry in every anti-nuclear pamphlet ever printed. The word 'meltdown' officially transitions from corporate metaphor to evening news staple, and the global nuclear industry enters what PR consultants will euphemistically call a 'period of public re-engagement.'",
    year: 1986,
    effects: {
      publicOpinionDelta: -25,
      envScoreDelta: -10,
      lockCategory: { category: "nuclear", turns: 3 },
    },
  },

  // ── 1992: Rio Earth Summit ─────────────────────────────────
  {
    id: "rio_earth_summit_1992",
    name: "Rio Earth Summit",
    description:
      "World leaders gather in Rio de Janeiro to collectively agree that someone should probably do something about the environment, eventually, resources permitting. A historic framework is signed with all the binding authority of a New Year's resolution. Nevertheless, the word 'sustainability' enters the mainstream lexicon, and renewable energy stocks enjoy a modest bump.",
    year: 1992,
    effects: {
      envScoreDelta: 5,
      publicOpinionDelta: 5,
      costPenalty: { category: "renewable", multiplier: 0.9, turns: 4 },
    },
  },

  // ── 2003: Northeast Blackout ───────────────────────────────
  {
    id: "northeast_blackout_2003",
    name: "The Great Northeast Blackout",
    description:
      "Fifty-five million people across the northeastern United States and Canada discover what happens when an untrimmed tree branch meets a software bug in Ohio and nobody notices for an hour. The largest blackout in North American history makes a devastatingly persuasive case for grid modernization—right after everyone finds their flashlights.",
    year: 2003,
    effects: {
      publicOpinionDelta: -12,
      budgetDelta: -4.0,
    },
  },

  // ── 2011: Fukushima Daiichi ────────────────────────────────
  {
    id: "fukushima_2011",
    name: "Fukushima Daiichi Disaster",
    description:
      "An earthquake and tsunami conspire to remind the world that building nuclear reactors on seismically active coastlines involves certain inherent design considerations. Germany immediately announces plans to shutter its entire nuclear fleet, a decision that will surely have no consequences for carbon emissions or energy prices whatsoever. Global nuclear safety regulations multiply like concerned regulators at a budget hearing.",
    year: 2011,
    effects: {
      publicOpinionDelta: -15,
      costPenalty: { category: "nuclear", multiplier: 1.5, turns: 5 },
    },
  },

  // ── 2015: Paris Climate Agreement ──────────────────────────
  {
    id: "paris_agreement_2015",
    name: "Paris Climate Agreement",
    description:
      "Nearly every nation on Earth signs a landmark agreement to limit global warming to 1.5°C—a target requiring the complete transformation of the global energy system within a few decades. The celebrations are somewhat tempered by the agreement's innovative enforcement mechanism: asking nicely. Regardless, renewable investment surges as 'climate commitments' become the must-have diplomatic accessory.",
    year: 2015,
    effects: {
      envScoreDelta: 8,
      publicOpinionDelta: 8,
      costPenalty: { category: "renewable", multiplier: 0.85, turns: 5 },
      budgetDelta: -3.0,
    },
  },

  // ── 2018: Clean Energy Incentives Slashed ──────────────────
  {
    id: "clean_energy_rollback_2018",
    name: "Clean Energy Incentives Slashed",
    description:
      "Federal subsidies for wind, solar, and battery storage are slashed with the legislative precision of a machete. The administration explains that the free market will sort everything out, which is technically true in the same way that gravity sorts out skydivers. Renewable project costs spike as private investors suddenly remember they have risk-averse shareholders.",
    year: 2018,
    effects: {
      budgetDelta: -8.0,
      costPenalty: { category: "renewable", multiplier: 1.6, turns: 4 },
    },
  },

  // ── 2024: AI Data Center Boom ──────────────────────────────
  {
    id: "datacenter_boom_2024",
    name: "AI Data Center Boom",
    description:
      "Explosive growth in AI compute, cryptocurrency mining, and cloud services permanently reshapes electricity demand as Silicon Valley discovers that teaching computers to generate cat pictures requires approximately the same power output as a medium-sized nation. Your grid must expand rapidly or prepare to explain rolling blackouts to an increasingly AI-dependent populace.",
    year: 2024,
    effects: {
      demandMultiplier: 1.20,
    },
  },
];

// ═════════════════════════════════════════════════════════════
//  RANDOM EVENTS (probabilistic, conditional)
// ═════════════════════════════════════════════════════════════

export const RANDOM_EVENTS: GameEvent[] = [
  // ── Oil Price Shock ────────────────────────────────────────
  {
    id: "oil_crisis",
    name: "Oil Price Shock",
    description:
      "Global oil prices spike due to geopolitical instability in a region where geopolitical instability is essentially the national pastime. Fossil fuel operating costs surge across your fleet, and your finance department starts making concerning noises about 'exposure to commodity volatility.'",
    probability: 0.08,
    condition: (s) =>
      s.year >= 1970 &&
      countTechsByCategory(s.purchasedTechIds, "fossil") >= 1,
    effects: {
      costPenalty: { category: "fossil", multiplier: 1.3, turns: 3 },
      publicOpinionDelta: -4,
    },
  },

  // ── Environmental Protest Movement ─────────────────────────
  {
    id: "green_movement",
    name: "Environmental Protest Movement",
    description:
      "A wave of impassioned activists chains themselves to your administrative building, unfurls banners with compelling slogans, and livestreams the entire affair. Your environmental track record has attracted exactly the kind of attention your PR department specifically asked you to avoid.",
    probability: 0.10,
    condition: (s) => s.envScore < 50 && s.year >= 1990,
    effects: {
      publicOpinionDelta: -10,
      envScoreDelta: 5,
    },
  },

  // ── Unexpected Research Breakthrough ───────────────────────
  {
    id: "tech_breakthrough",
    name: "Unexpected Research Breakthrough",
    description:
      "A national lab physicist, surviving on grant money and vending machine coffee, publishes a paper that sends shockwaves through the nuclear engineering community. Reactor design costs plummet as every university department scrambles to claim they were working on something similar.",
    probability: 0.08,
    condition: (s) =>
      s.year >= 2000 &&
      s.cumulativeRD > 10 &&
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 1,
    effects: {
      costPenalty: { category: "nuclear", multiplier: 0.7, turns: 5 },
    },
  },

  // ── Regional Blackout Crisis ───────────────────────────────
  {
    id: "blackout",
    name: "Regional Blackout Crisis",
    description:
      "Insufficient grid capacity causes widespread rolling blackouts. Hospitals switch to generators, traffic lights go dark, and millions of citizens discover that modern civilization is approximately three missed meals and one dead phone battery away from complete societal breakdown.",
    probability: 0.10,
    condition: (s) => s.gridCapacity < s.gridDemand * 0.9,
    effects: {
      publicOpinionDelta: -12,
      budgetDelta: -4.0,
    },
  },

  // ── Economic Boom ──────────────────────────────────────────
  {
    id: "economic_boom",
    name: "Economic Boom",
    description:
      "A strong economy swells tax revenues, and Congress—in a rare display of bipartisan agreement—authorizes additional energy development funding. Presumably they'll want it back when the next recession hits, but for now, enjoy the windfall.",
    probability: 0.10,
    condition: (s) => s.publicOpinion > 50,
    effects: {
      budgetDelta: 12.0,
    },
  },

  // ── Severe Natural Disaster ────────────────────────────────
  {
    id: "natural_disaster",
    name: "Severe Natural Disaster",
    description:
      "A devastating hurricane makes landfall and rearranges several billion dollars' worth of coastal infrastructure. Emergency funds are diverted from your energy programs because, as it turns out, people prefer having roofs to having optimized grid capacity.",
    probability: 0.08,
    condition: () => true,
    effects: {
      budgetDelta: -6.0,
      envScoreDelta: -5,
      publicOpinionDelta: -8,
    },
  },

  // ── Energy Company Scandal ─────────────────────────────────
  {
    id: "public_scandal",
    name: "Energy Company Scandal",
    description:
      "A major utility is caught falsifying safety inspection reports with the creative enthusiasm of a first-year fiction student. Congressional hearings are convened, cameras roll, and several executives discover that 'I don't recall' has a surprisingly limited shelf life as a legal strategy.",
    probability: 0.06,
    condition: (s) => s.publicOpinion < 30 && s.year > 2000,
    effects: {
      publicOpinionDelta: -20,
    },
  },

  // ═════════════════════════════════════════════════════════════
  //  CHOICE EVENTS
  // ═════════════════════════════════════════════════════════════

  // ── The Lobbying Contribution ──────────────────────────────
  {
    id: "lobbying_contribution",
    name: "The Lobbying Contribution",
    description:
      "A consortium of 'traditional subterranean carbon extractors' (formerly known as 'oil companies' before the rebrand) offers a generous and entirely unsolicited donation to your discretionary fund. In exchange, they merely request that you 'reconsider the economic viability' of a recent wind-farm initiative. Their lobbyist assures you this is standard practice and definitely not a bribe.",
    probability: 0.10,
    condition: (s) => s.budget < 15 && s.year > 1970,
    effects: {},
    choices: [
      {
        id: "accept",
        label: "Accept the completely legal gratuity.",
        effects: {
          budgetDelta: 20.0,
          envScoreDelta: -12,
          costPenalty: { category: "renewable", multiplier: 1.4, turns: 3 },
        },
      },
      {
        id: "refuse",
        label: "Show them the door.",
        effects: {
          publicOpinionDelta: 8,
          costPenalty: { category: "fossil", multiplier: 1.15, turns: 2 },
        },
      },
    ],
  },

  // ── NIMBY Uprising ─────────────────────────────────────────
  {
    id: "nimby_uprising",
    name: "NIMBY Uprising",
    description:
      "A wealthy coastal community absolutely loves your new offshore wind initiative—as a concept, in principle, theoretically. They just don't want to see it from their yachts. A delegation of concerned homeowners in matching polo shirts has retained an army of lawyers to ensure that 'visual pollution' receives the same regulatory scrutiny as actual pollution.",
    probability: 0.12,
    condition: (s) =>
      countTechsByCategory(s.purchasedTechIds, "renewable") >= 3 &&
      s.publicOpinion > 50,
    effects: {},
    choices: [
      {
        id: "relocate",
        label: "Relocate the turbines to appease the yacht owners.",
        effects: {
          budgetDelta: -6.0,
          publicOpinionDelta: 3,
        },
      },
      {
        id: "eminent_domain",
        label: "Eminent Domain!",
        effects: {
          gridCapacityDelta: 3000,
          publicOpinionDelta: -20,
        },
      },
    ],
  },

  // ── Coal Country Bailout ───────────────────────────────────
  {
    id: "coal_country_bailout",
    name: "Coal Country Bailout",
    description:
      "Senators from coal-producing states are demanding federal subsidies to keep aging coal plants operational, citing 'energy security' and 'jobs' in the same breath they dismiss climate data. The political pressure is immense, the optics are terrible either way, and somewhere a lobbyist is already drafting talking points for both outcomes.",
    probability: 0.09,
    condition: (s) => s.year >= 1990 && s.year <= 2030,
    effects: {},
    choices: [
      {
        id: "subsidize",
        label: "Approve the coal subsidies. Jobs are votes.",
        effects: {
          budgetDelta: -10.0,
          publicOpinionDelta: 5,
          envScoreDelta: -8,
          costPenalty: { category: "fossil", multiplier: 0.7, turns: 3 },
        },
      },
      {
        id: "deny",
        label: "Let the market decide. Brace for angry editorials.",
        effects: {
          publicOpinionDelta: -8,
          envScoreDelta: 5,
        },
      },
    ],
  },

  // ── Diplomatic Energy Crisis ───────────────────────────────
  {
    id: "diplomatic_energy_crisis",
    name: "Diplomatic Energy Crisis",
    description:
      "A major oil-producing nation threatens to cut exports unless you reconsider your 'aggressive' renewable energy targets, which they describe as 'an existential threat to our economy' with no apparent irony. The State Department strongly suggests you 'find a diplomatic solution,' which is bureaucrat-speak for 'do what they want.'",
    probability: 0.07,
    condition: (s) => s.year >= 1980,
    effects: {},
    choices: [
      {
        id: "capitulate",
        label: "Soften the renewable targets. Diplomacy first.",
        effects: {
          costPenalty: { category: "renewable", multiplier: 1.3, turns: 4 },
          budgetDelta: 5.0,
        },
      },
      {
        id: "stand_firm",
        label: "Double down on energy independence.",
        effects: {
          costPenalty: { category: "fossil", multiplier: 1.5, turns: 3 },
          publicOpinionDelta: 8,
          envScoreDelta: 3,
        },
      },
    ],
  },

  // ── Bipartisan Infrastructure Miracle ──────────────────────
  {
    id: "infrastructure_bill",
    name: "Bipartisan Infrastructure Miracle",
    description:
      "In a development that stuns political commentators, both parties have agreed on an infrastructure bill. The catch: funding is limited, and you must choose where to direct it. The fossil fuel caucus and the green energy caucus are both making compelling presentations involving pie charts of questionable accuracy.",
    probability: 0.06,
    condition: (s) => s.year >= 2000 && s.publicOpinion > 40,
    effects: {},
    choices: [
      {
        id: "grid_modernization",
        label: "Invest in grid modernization and transmission.",
        effects: {
          gridCapacityDelta: 5000,
          budgetDelta: -5.0,
        },
      },
      {
        id: "research_funding",
        label: "Fund advanced energy research programs.",
        effects: {
          budgetDelta: -3.0,
          costPenalty: { category: "nuclear", multiplier: 0.75, turns: 5 },
        },
      },
      {
        id: "renewables_push",
        label: "Fast-track renewable deployment subsidies.",
        effects: {
          costPenalty: { category: "renewable", multiplier: 0.7, turns: 4 },
          envScoreDelta: 5,
        },
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════
  //  NON-CHOICE CONDITIONAL EVENTS
  // ═════════════════════════════════════════════════════════════

  // ── University Funding Slashed ─────────────────────────────
  {
    id: "university_funding_slashed",
    name: "University Funding Slashed",
    description:
      "Congress has decided that funding university nuclear engineering departments is a 'frivolous expense' compared to the vital national interest of subsidizing corn. Several prestigious research programs are defunded, and a generation of physics PhD candidates pivots to quantitative finance. The long-term consequences for advanced fission and fusion research are, in a word, catastrophic.",
    probability: 0.08,
    condition: (s) =>
      s.turnsSinceLastRD >= 5 &&
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 1,
    effects: {
      costPenalty: { category: "nuclear", multiplier: 1.5, turns: 8 },
    },
  },

  // ── Regulatory Red Tape ────────────────────────────────────
  {
    id: "regulatory_red_tape",
    name: "Regulatory Red Tape",
    description:
      "A rare species of slightly damp moth—the Lesser Speckled Bureaucratic Delay Moth, to be precise—has been discovered nesting near your proposed reactor site. Federal law requires a comprehensive 'environmental impact study,' which is government-speak for 'nothing happens for a while and it costs money.' Your construction crew plays cards while biologists count moths.",
    probability: 0.10,
    condition: (s) =>
      s.envScore > 60 &&
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 1,
    effects: {
      budgetDelta: -3.0,
      lockCategory: { category: "nuclear", turns: 1 },
    },
  },

  // ── The Corn Subsidy Gambit ────────────────────────────────
  {
    id: "corn_subsidy_gambit",
    name: "The Corn Subsidy Gambit",
    description:
      "In a masterful display of legislative priorities, a powerful agricultural lobby convinces Congress to redirect energy research funding toward ethanol subsidies. Your R&D budget takes a hit while the nation produces enough corn-based fuel to marginally power a fleet of vehicles that could run more efficiently on almost anything else.",
    probability: 0.07,
    condition: (s) => s.year >= 1980 && s.budget > 20,
    effects: {
      budgetDelta: -8.0,
      envScoreDelta: -3,
    },
  },

  // ── Celebrity Endorsement Goes Viral ───────────────────────
  {
    id: "celebrity_solar",
    name: "Celebrity Endorsement Goes Viral",
    description:
      "A beloved A-list celebrity installs a solar array on their Malibu mansion and posts about it extensively on social media. The resulting publicity does more for renewable energy's public image in 48 hours than your PR department has managed in a decade. Your communications director contemplates a career change.",
    probability: 0.08,
    condition: (s) => s.year >= 1995,
    effects: {
      publicOpinionDelta: 10,
      costPenalty: { category: "renewable", multiplier: 0.9, turns: 2 },
    },
  },

  // ── Pipeline Leak Catastrophe ──────────────────────────────
  {
    id: "pipeline_leak",
    name: "Pipeline Leak Catastrophe",
    description:
      "A major oil pipeline suffers a 'minor structural integrity deviation' (i.e., it burst) and proceeds to redecorate several hundred acres of pristine wilderness in a fashionable shade of crude. The cleanup costs are staggering, the environmental damage is worse, and your fossil fuel operations face the kind of regulatory scrutiny normally reserved for international incidents.",
    probability: 0.07,
    condition: (s) =>
      countTechsByCategory(s.purchasedTechIds, "fossil") >= 3 &&
      s.year >= 1970,
    effects: {
      envScoreDelta: -10,
      publicOpinionDelta: -8,
      budgetDelta: -5.0,
      costPenalty: { category: "fossil", multiplier: 1.3, turns: 3 },
    },
  },

  // ── Grid Cyber Attack ──────────────────────────────────────
  {
    id: "grid_cyber_attack",
    name: "Grid Cyber Attack",
    description:
      "Hackers—allegedly state-sponsored, though nobody can quite agree on which state—penetrate your grid control systems and cause a cascading series of failures that cybersecurity experts describe as both 'sophisticated' and 'preventable.' Your IT department insists the password was not, in fact, 'password123.' Congressional hearings are scheduled.",
    probability: 0.06,
    condition: (s) => s.year >= 2005,
    effects: {
      gridCapacityDelta: -2000,
      budgetDelta: -4.0,
      publicOpinionDelta: -10,
    },
  },

  // ── The Documentary Effect ─────────────────────────────────
  {
    id: "documentary_effect",
    name: "The Documentary Effect",
    description:
      "A streaming documentary about the true cost of fossil fuels goes viral, featuring dramatic drone footage, tearful interviews, and a narrator whose gravitas could convince you that your morning toast is an environmental catastrophe. Public opinion shifts toward clean energy, and fossil fuel companies issue strongly worded press releases that absolutely nobody reads.",
    probability: 0.08,
    condition: (s) => s.year >= 2005 && s.envScore < 55,
    effects: {
      publicOpinionDelta: 12,
      envScoreDelta: 5,
      costPenalty: { category: "fossil", multiplier: 1.2, turns: 3 },
    },
  },

  // ── Foreign Energy Competition ─────────────────────────────
  {
    id: "foreign_competition",
    name: "Foreign Energy Competition",
    description:
      "A rival nation announces a breakthrough in advanced reactor technology, prompting a wave of national anxiety not seen since the Space Race. Congress hastily approves emergency funding for domestic nuclear research, accompanied by stirring speeches about 'energy leadership' and 'not being left behind.' The scientists politely do not mention that they've been requesting this funding for years.",
    probability: 0.06,
    condition: (s) =>
      s.year >= 2010 &&
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 1,
    effects: {
      budgetDelta: 8.0,
      costPenalty: { category: "nuclear", multiplier: 0.8, turns: 4 },
    },
  },

  // ── Superstorm Season ──────────────────────────────────────
  {
    id: "superstorm_season",
    name: "Superstorm Season",
    description:
      "An unprecedented hurricane season batters the coastline, destroying infrastructure and prompting climate scientists to collectively gesture at their decades of published warnings. The rebuilding costs are enormous, but public support for clean energy spikes as citizens make the connection between 'record temperatures' and 'record storm damage.'",
    probability: 0.07,
    condition: (s) => s.year >= 2000 && s.envScore < 50,
    effects: {
      budgetDelta: -8.0,
      publicOpinionDelta: 5,
      envScoreDelta: -5,
      gridCapacityDelta: -1500,
    },
  },

  // ── Silicon Valley Goes Nuclear ────────────────────────────
  {
    id: "silicon_valley_nuclear",
    name: "Silicon Valley Goes Nuclear",
    description:
      "A tech billionaire announces—via an hour-long podcast and a series of breathless tweets—that their company will privately fund a fleet of small modular reactors to power their ever-expanding constellation of data centers. The nuclear industry, accustomed to decades of public skepticism, is briefly unsure how to respond to enthusiasm.",
    probability: 0.07,
    condition: (s) => s.year >= 2015 && s.demandMultiplier > 1.2,
    effects: {
      costPenalty: { category: "nuclear", multiplier: 0.8, turns: 4 },
      publicOpinionDelta: 5,
    },
  },

  // ── The Great Battery Shortage ─────────────────────────────
  {
    id: "battery_shortage",
    name: "The Great Battery Shortage",
    description:
      "Global lithium supply chains collapse as every nation simultaneously realizes they need approximately ten times more batteries than currently exist. Renewable energy storage costs spike overnight, and your grid storage projects grind to a halt. Somewhere in Bolivia, a lithium mine owner buys a second yacht.",
    probability: 0.08,
    condition: (s) =>
      s.year >= 2015 &&
      countTechsByCategory(s.purchasedTechIds, "renewable") >= 1,
    effects: {
      costPenalty: { category: "renewable", multiplier: 1.4, turns: 3 },
      budgetDelta: -3.0,
    },
  },

  // ── Nuclear Safety Whistleblower ───────────────────────────
  {
    id: "nuclear_whistleblower",
    name: "Nuclear Safety Whistleblower",
    description:
      "A disgruntled plant employee goes public with allegations that safety protocols have been 'interpreted creatively' at several facilities. Whether the claims are entirely accurate is beside the point—the 24-hour news cycle has already produced seventeen alarming infographics and a hashtag. Your nuclear program's reputation takes a hit that no amount of press conferences can immediately repair.",
    probability: 0.06,
    condition: (s) =>
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 3 &&
      s.year >= 1980,
    effects: {
      publicOpinionDelta: -12,
      costPenalty: { category: "nuclear", multiplier: 1.3, turns: 3 },
    },
  },

  // ── Green Bond Market Boom ─────────────────────────────────
  {
    id: "green_bond_boom",
    name: "Green Bond Market Boom",
    description:
      "Wall Street discovers that 'sustainable investing' can be extremely profitable, and a flood of green bonds hits the market. Investment banks trip over each other to fund renewable energy projects, motivated by a potent cocktail of genuine environmental concern and the realization that ESG funds charge higher management fees.",
    probability: 0.07,
    condition: (s) => s.year >= 2010 && s.envScore > 50,
    effects: {
      budgetDelta: 10.0,
      costPenalty: { category: "renewable", multiplier: 0.85, turns: 3 },
    },
  },

  // ── International Climate Summit Pressure ──────────────────
  {
    id: "climate_summit_pressure",
    name: "International Climate Summit Pressure",
    description:
      "At the latest international climate summit, a coalition of island nations delivers an emotionally devastating presentation about rising sea levels. The viral footage of a prime minister delivering their speech ankle-deep in seawater prompts immediate calls for action. Your environmental policies are suddenly under a very bright international spotlight.",
    probability: 0.07,
    condition: (s) => s.year >= 2005 && s.envScore < 60,
    effects: {
      publicOpinionDelta: -5,
      envScoreDelta: 3,
      budgetDelta: -2.0,
    },
  },

  // ── The Miracle Mineral ────────────────────────────────────
  {
    id: "miracle_mineral",
    name: "The Miracle Mineral",
    description:
      "Geologists discover a vast domestic deposit of rare earth elements essential for wind turbines and EV batteries. In a refreshing change of pace, something goes right. Renewable manufacturing costs drop as supply chain anxiety gives way to cautious optimism and aggressive mining permit applications.",
    probability: 0.05,
    condition: (s) => s.year >= 2010,
    effects: {
      costPenalty: { category: "renewable", multiplier: 0.75, turns: 5 },
      envScoreDelta: -3,
    },
  },

  // ── The Revolving Door ─────────────────────────────────────
  {
    id: "revolving_door",
    name: "The Revolving Door",
    description:
      "Your newly appointed energy regulatory chief is discovered to be the former CEO of the nation's largest fossil fuel conglomerate. Environmentalists are outraged. The fossil fuel industry is delighted. Late-night comedians are grateful. Regulations are 'streamlined,' which in practice means several important safety requirements are reclassified as 'suggestions.'",
    probability: 0.06,
    condition: (s) => s.year >= 1975,
    effects: {
      costPenalty: { category: "fossil", multiplier: 0.8, turns: 3 },
      envScoreDelta: -6,
      publicOpinionDelta: -5,
    },
  },

  // ═════════════════════════════════════════════════════════════
  //  EARLY ERA EVENTS (1950s–1970s)
  // ═════════════════════════════════════════════════════════════

  // ── Post-War Industrial Surge ──────────────────────────────
  {
    id: "postwar_industrial_surge",
    name: "Post-War Industrial Surge",
    description:
      "The post-war manufacturing boom is in full swing, and every new factory, steel mill, and suburban subdivision is demanding electricity like a teenager demands Wi-Fi. GDP is up, smokestacks are multiplying, and nobody has yet coined the phrase 'carbon footprint.' Your budget swells with tax revenue, but so does the hungry maw of industrial demand.",
    probability: 0.10,
    condition: (s) => s.year >= 1950 && s.year <= 1975,
    effects: {
      demandMultiplier: 1.05,
      budgetDelta: 4.0,
      envScoreDelta: -4,
    },
  },

  // ── Nuclear Test Fallout Scare ─────────────────────────────
  {
    id: "nuclear_test_fallout",
    name: "Nuclear Test Fallout Scare",
    description:
      "Atmospheric nuclear tests have dusted the Midwest with enough strontium-90 to make Geiger counters nervous at a PTA meeting. Parents are demanding to know why their children's milk is mildly radioactive, and the phrase 'peaceful atom' is suddenly a harder sell than it was last quarter. The public is beginning to wonder if splitting atoms is really the carefree hobby the government promised.",
    probability: 0.09,
    condition: (s) => s.year >= 1955 && s.year <= 1975,
    effects: {
      publicOpinionDelta: -8,
      envScoreDelta: -5,
    },
  },

  // ── Rural Electrification Mandate ──────────────────────────
  {
    id: "rural_electrification",
    name: "Rural Electrification Mandate",
    description:
      "A bipartisan congressional mandate requires that every farmhouse, grain silo, and roadside diner in America have reliable electrical service by decade's end. The political capital is excellent—nothing polls better than promising rural voters they can finally refrigerate their butter—but your grid engineers would appreciate some notice before being asked to wire 40% more of the continent.",
    probability: 0.08,
    condition: (s) => s.year >= 1950 && s.year <= 1970,
    effects: {
      demandMultiplier: 1.04,
      publicOpinionDelta: 6,
      budgetDelta: -3.0,
    },
  },

  // ── Coal Mine Disaster ─────────────────────────────────────
  {
    id: "coal_mine_disaster",
    name: "Coal Mine Disaster",
    description:
      "A catastrophic mine collapse in Appalachia kills 38 miners and dominates the news cycle for weeks. The mining industry's insistence that this was an 'unforeseeable geological event' is undermined somewhat by the stack of ignored safety inspection reports found in the site manager's desk drawer. The nation mourns, and your administration must decide how to respond.",
    probability: 0.08,
    condition: (s) =>
      countTechsByCategory(s.purchasedTechIds, "fossil") >= 1 &&
      s.year >= 1950,
    effects: {},
    choices: [
      {
        id: "safety_overhaul",
        label: "Fund a comprehensive mine safety overhaul.",
        effects: {
          budgetDelta: -5.0,
          publicOpinionDelta: 5,
          costPenalty: { category: "fossil", multiplier: 1.25, turns: 3 },
        },
      },
      {
        id: "condolences",
        label: "Express heartfelt condolences. Continue operations.",
        effects: {
          publicOpinionDelta: -10,
          envScoreDelta: -4,
        },
      },
    ],
  },

  // ── Cold War Nuclear Dividend ──────────────────────────────
  {
    id: "cold_war_dividend",
    name: "Cold War Nuclear Dividend",
    description:
      "The Pentagon has declassified a trove of naval reactor designs for civilian adaptation, reasoning that the best way to justify a decade of weapons research is to pretend it was always about boiling water. Your nuclear engineers are elated—and slightly concerned—to discover that military reactor technology is decades ahead of what they've been working with. The taxpayers, blissfully unaware of the original price tag, celebrate the 'innovation.'",
    probability: 0.07,
    condition: (s) =>
      s.year >= 1960 &&
      s.year <= 1990 &&
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 1,
    effects: {
      costPenalty: { category: "nuclear", multiplier: 0.8, turns: 5 },
      budgetDelta: 3.0,
    },
  },

  // ═════════════════════════════════════════════════════════════
  //  MID ERA EVENTS (1970s–2000s)
  // ═════════════════════════════════════════════════════════════

  // ── Acid Rain Crisis ───────────────────────────────────────
  {
    id: "acid_rain_crisis",
    name: "Acid Rain Crisis",
    description:
      "Dead fish float belly-up in lakes across the Northeast as sulfur dioxide from coal plants turns rainfall into a dilute acid bath. Forests are dying, marble monuments are dissolving, and the phrase 'environmental externality' has graduated from economics textbooks to congressional testimony. The scientific consensus is clear, but the political calculus is—as always—somewhat murkier.",
    probability: 0.08,
    condition: (s) =>
      s.envScore < 55 &&
      countTechsByCategory(s.purchasedTechIds, "fossil") >= 2 &&
      s.year >= 1975,
    effects: {},
    choices: [
      {
        id: "cap_and_trade",
        label: "Implement cap-and-trade regulations.",
        effects: {
          budgetDelta: -4.0,
          envScoreDelta: 8,
          costPenalty: { category: "fossil", multiplier: 1.3, turns: 4 },
        },
      },
      {
        id: "study_it",
        label: "Commission a five-year study. The fish can wait.",
        effects: {
          publicOpinionDelta: -7,
          envScoreDelta: -5,
        },
      },
    ],
  },

  // ── The Deregulation Wave ──────────────────────────────────
  {
    id: "deregulation_wave",
    name: "The Deregulation Wave",
    description:
      "Free-market economists are arguing, with charts and confidence in equal measure, that energy markets should be fully deregulated. 'Competition drives innovation,' they explain, conveniently omitting the part where it also drives corner-cutting, price manipulation, and the occasional spectacular bankruptcy. California will later provide a masterclass in what happens when this theory meets practice.",
    probability: 0.07,
    condition: (s) => s.year >= 1985 && s.budget < 30,
    effects: {},
    choices: [
      {
        id: "deregulate",
        label: "Embrace deregulation. Let competition reign.",
        effects: {
          budgetDelta: 8.0,
          envScoreDelta: -4,
          publicOpinionDelta: -5,
        },
      },
      {
        id: "regulate",
        label: "Maintain regulatory oversight. Someone must be the adult.",
        effects: {
          budgetDelta: -3.0,
          envScoreDelta: 4,
          publicOpinionDelta: 3,
        },
      },
    ],
  },

  // ── Workers' Strike ────────────────────────────────────────
  {
    id: "workers_strike",
    name: "Energy Sector Workers' Strike",
    description:
      "Power plant operators, transmission line workers, and maintenance crews walk off the job simultaneously, demanding wages that reflect the fact that they keep civilization running. Management's position that they should be 'grateful for the opportunity' proves less persuasive than anticipated. Picket lines form, hard hats are waved angrily, and your grid capacity takes an immediate and uncomfortable dip.",
    probability: 0.07,
    condition: (s) => s.year >= 1960,
    effects: {
      gridCapacityDelta: -1500,
      budgetDelta: -3.0,
      publicOpinionDelta: -3,
    },
  },

  // ── Insurance Industry Revolt ──────────────────────────────
  {
    id: "insurance_revolt",
    name: "Insurance Industry Revolt",
    description:
      "The insurance industry, having done the math on worst-case nuclear scenarios and not liked the answer, announces it will no longer underwrite nuclear power facilities at any premium. Their actuaries, a group not known for hysteria, present charts showing potential liability figures with more zeros than a computer science lecture. Without coverage, your reactors face regulatory shutdown.",
    probability: 0.07,
    condition: (s) =>
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 2 &&
      s.year >= 1990,
    effects: {},
    choices: [
      {
        id: "federal_backstop",
        label: "Create a federal insurance backstop program.",
        effects: {
          budgetDelta: -7.0,
          publicOpinionDelta: 3,
        },
      },
      {
        id: "market_sort",
        label: "Let the market sort it out.",
        effects: {
          costPenalty: { category: "nuclear", multiplier: 1.4, turns: 4 },
          publicOpinionDelta: -5,
        },
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════
  //  LATE ERA EVENTS (2000s+)
  // ═════════════════════════════════════════════════════════════

  // ── Carbon Tax Proposal ────────────────────────────────────
  {
    id: "carbon_tax_proposal",
    name: "Carbon Tax Proposal",
    description:
      "A coalition of Nobel laureate economists, exasperated climate scientists, and one remarkably brave freshman senator proposes a national carbon tax. The fossil fuel lobby describes it as 'the end of civilization.' Environmental groups describe it as 'insufficient.' The actual proposal is a modest $40/ton—enough to be genuinely disruptive to fossil fuel economics, but not enough to satisfy anyone completely. Democracy at its finest.",
    probability: 0.07,
    condition: (s) => s.year >= 2005 && s.envScore < 60,
    effects: {},
    choices: [
      {
        id: "champion",
        label: "Champion the carbon tax. Revenue for everyone.",
        effects: {
          budgetDelta: 10.0,
          costPenalty: { category: "fossil", multiplier: 1.5, turns: 5 },
          envScoreDelta: 10,
          publicOpinionDelta: -5,
        },
      },
      {
        id: "table_it",
        label: "Table the discussion for 'further review.'",
        effects: {
          envScoreDelta: -4,
          publicOpinionDelta: 3,
        },
      },
    ],
  },

  // ── Electric Vehicle Mandate ───────────────────────────────
  {
    id: "ev_mandate",
    name: "Electric Vehicle Mandate",
    description:
      "Several major states announce they will ban the sale of new gasoline vehicles by 2035, a policy that environmental groups celebrate and that your grid capacity planning team receives with the enthusiasm of someone told they need to host Thanksgiving for twice as many relatives. The transition to EVs will be transformative for emissions. The transition for your grid will be transformative for your stress levels.",
    probability: 0.08,
    condition: (s) => s.year >= 2015,
    effects: {},
    choices: [
      {
        id: "prepare",
        label: "Accelerate grid expansion. Be ready for the surge.",
        effects: {
          budgetDelta: -7.0,
          demandMultiplier: 1.06,
          publicOpinionDelta: 6,
          envScoreDelta: 5,
        },
      },
      {
        id: "ignore",
        label: "Issue a statement of cautious optimism. Do nothing.",
        effects: {
          demandMultiplier: 1.10,
          publicOpinionDelta: -5,
        },
      },
    ],
  },

  // ── Water Scarcity Crisis ──────────────────────────────────
  {
    id: "water_scarcity_crisis",
    name: "Water Scarcity Crisis",
    description:
      "Severe drought grips the Southwest, and it turns out that thermal power plants—both fossil and nuclear—require spectacular quantities of water to function. Rivers run dry, cooling towers stand idle, and farmers who've been sharing water rights with your plants are suddenly much less interested in sharing. You can either fix your water usage or take someone else's—but both options will cost you.",
    probability: 0.07,
    condition: (s) =>
      s.year >= 2000 &&
      s.envScore < 50 &&
      (countTechsByCategory(s.purchasedTechIds, "fossil") >= 1 ||
        countTechsByCategory(s.purchasedTechIds, "nuclear") >= 1),
    effects: {},
    choices: [
      {
        id: "recycling",
        label: "Mandate closed-loop water recycling at all thermal plants.",
        effects: {
          budgetDelta: -5.0,
          envScoreDelta: 4,
        },
      },
      {
        id: "divert",
        label: "Invoke emergency water rights. The lights stay on.",
        effects: {
          envScoreDelta: -8,
          publicOpinionDelta: 3,
          budgetDelta: -2.0,
        },
      },
    ],
  },

  // ── Fusion Hype Cycle ──────────────────────────────────────
  {
    id: "fusion_hype_cycle",
    name: "Fusion Hype Cycle",
    description:
      "A well-funded startup claims to have achieved net energy gain in a compact fusion device, triggering a media frenzy that makes the dot-com bubble look restrained. Their CEO appears on every podcast, their stock price defies physics even if their reactor doesn't, and Congress wants to know if you're 'investing in the future or falling behind.' The scientific community is cautiously intrigued. Your budget committee is less cautious and considerably less intrigued.",
    probability: 0.06,
    condition: (s) =>
      s.year >= 2025 &&
      s.cumulativeRD > 30 &&
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 2,
    effects: {},
    choices: [
      {
        id: "invest_heavily",
        label: "Pour public funds into the fusion moonshot.",
        effects: {
          budgetDelta: -12.0,
          costPenalty: { category: "nuclear", multiplier: 0.65, turns: 6 },
        },
      },
      {
        id: "let_vc",
        label: "Let venture capital take the risk.",
        effects: {
          publicOpinionDelta: 3,
        },
      },
      {
        id: "debunk",
        label: "Publicly question the claims. Protect the taxpayers.",
        effects: {
          publicOpinionDelta: 5,
          costPenalty: { category: "nuclear", multiplier: 1.1, turns: 2 },
        },
      },
    ],
  },

  // ═════════════════════════════════════════════════════════════
  //  ERA-FLEXIBLE CONDITIONAL EVENTS
  // ═════════════════════════════════════════════════════════════

  // ── The Talent Drain ───────────────────────────────────────
  {
    id: "talent_drain",
    name: "The Talent Drain",
    description:
      "Your most experienced nuclear engineers are being headhunted by defense contractors, hedge funds, and one particularly aggressive AI startup that apparently needs people who understand thermodynamics. Exit interviews reveal a common theme: 'We love atoms, but we also love competitive salaries.' Reactor design expertise doesn't grow on trees, and the ones you had just left for greener—and considerably more lucrative—pastures.",
    probability: 0.06,
    condition: (s) =>
      s.year >= 1990 &&
      s.cumulativeRD > 15 &&
      countTechsByCategory(s.purchasedTechIds, "nuclear") >= 1,
    effects: {
      costPenalty: { category: "nuclear", multiplier: 1.25, turns: 3 },
      budgetDelta: -2.0,
    },
  },

  // ── Grid Surplus Dividend ──────────────────────────────────
  {
    id: "grid_surplus_dividend",
    name: "Grid Surplus Dividend",
    description:
      "Your grid capacity significantly exceeds domestic demand, enabling bulk electricity exports to neighboring regions at premium rates. For once, your accountants are smiling—a phenomenon so rare that HR checks if they're feeling alright. The surplus revenue is a welcome buffer, and your public approval ticks upward as citizens enjoy some of the most reliable power in the hemisphere.",
    probability: 0.10,
    condition: (s) => s.gridCapacity > s.gridDemand * 1.3,
    effects: {
      budgetDelta: 6.0,
      publicOpinionDelta: 5,
    },
  },

  // ── Sovereign Wealth Fund Offer ────────────────────────────
  {
    id: "sovereign_wealth_offer",
    name: "Sovereign Wealth Fund Offer",
    description:
      "A foreign sovereign wealth fund, flush with petrochemical revenue, offers to invest $8 billion in your grid infrastructure. The terms are generous, the money is real, and the geopolitical implications are the kind of thing that makes diplomats develop eye twitches. Editorial pages are split between 'a pragmatic partnership' and 'selling out our energy sovereignty to the highest bidder.' Your bank account, however, has no such reservations.",
    probability: 0.06,
    condition: (s) => s.year >= 2000 && s.gridCapacity > s.gridDemand,
    effects: {
      budgetDelta: 8.0,
      publicOpinionDelta: -3,
    },
  },

  // ── Permafrost Methane Release ─────────────────────────────
  {
    id: "permafrost_methane",
    name: "Permafrost Methane Release",
    description:
      "Arctic permafrost is thawing faster than the most pessimistic climate models predicted, releasing methane at rates that would be impressive if they weren't terrifying. The resulting feedback loop—warming causes thawing, thawing causes warming—is the kind of elegant system that scientists appreciate in theory and dread in practice. Cooling demand spikes as summers become unsurvivable without air conditioning.",
    probability: 0.06,
    condition: (s) => s.year >= 2010 && s.envScore < 45,
    effects: {
      envScoreDelta: -8,
      demandMultiplier: 1.03,
    },
  },

  // ── The Blockchain Energy Grift ────────────────────────────
  {
    id: "blockchain_energy_grift",
    name: "The Blockchain Energy Grift",
    description:
      "A startup with a pitch deck containing the words 'blockchain,' 'decentralized,' and 'disruption' on every slide convinces a congressional subcommittee to fund a $5 billion pilot program that will 'revolutionize grid management using distributed ledger technology.' Three years later, the pilot produces a white paper, a defunct cryptocurrency token called GridCoin, and nothing that resembles a functioning grid. The CEO has relocated to Dubai.",
    probability: 0.06,
    condition: (s) => s.year >= 2018,
    effects: {
      budgetDelta: -5.0,
      publicOpinionDelta: -3,
    },
  },

  // ── Aging Infrastructure Alert ─────────────────────────────
  {
    id: "aging_infrastructure",
    name: "Aging Infrastructure Alert",
    description:
      "Your oldest power plants are approaching the engineering equivalent of a midlife crisis, except instead of buying a sports car they're developing stress fractures, leaking coolant, and making noises that cause experienced operators to back slowly toward the exit. A comprehensive assessment reveals that decades of 'we'll fix it next year' have compounded into 'we need to fix it now or lose it.'",
    probability: 0.07,
    condition: (s) => s.turn >= 30 && s.gridCapacity > 120000,
    effects: {
      gridCapacityDelta: -3000,
      budgetDelta: -4.0,
    },
  },

  // ── Volcanic Winter ────────────────────────────────────────
  {
    id: "volcanic_winter",
    name: "Volcanic Winter",
    description:
      "A major volcanic eruption injects millions of tons of sulfate aerosols into the stratosphere, dimming global sunlight by 2% and lowering temperatures for the next several years. Your solar installations are producing less power than a motivational poster, wind patterns are disrupted, and climate scientists are furiously updating their models. On the bright side, nobody is complaining about global warming this quarter.",
    probability: 0.04,
    condition: (s) =>
      countTechsByCategory(s.purchasedTechIds, "renewable") >= 1,
    effects: {
      costPenalty: { category: "renewable", multiplier: 1.35, turns: 3 },
      envScoreDelta: -4,
      budgetDelta: -3.0,
    },
  },

  // ── The Think Tank Endorsement ─────────────────────────────
  {
    id: "think_tank_endorsement",
    name: "The Think Tank Endorsement",
    description:
      "A prestigious and genuinely nonpartisan policy institute publishes a comprehensive report praising your energy strategy as 'a model for industrialized nations.' The report is cited in 400 news articles, 12 congressional speeches, and one very enthusiastic TED talk. Your approval ratings climb, additional funding materializes, and your PR department briefly considers framing the report next to their 'Employee of the Month' certificates.",
    probability: 0.07,
    condition: (s) =>
      s.publicOpinion > 55 &&
      s.envScore > 50 &&
      s.gridCapacity >= s.gridDemand,
    effects: {
      publicOpinionDelta: 8,
      budgetDelta: 5.0,
    },
  },

  // ── Rare Earth Trade War ───────────────────────────────────
  {
    id: "rare_earth_trade_war",
    name: "Rare Earth Trade War",
    description:
      "The nation that controls 80% of global rare earth element processing announces export restrictions in retaliation for trade disputes. Wind turbine manufacturers, EV battery producers, and your entire renewable supply chain simultaneously discover the downside of single-source dependency. The resulting shortage is described by supply chain analysts as a 'strategic vulnerability,' which is analyst-speak for 'we told you so five years ago.'",
    probability: 0.07,
    condition: (s) =>
      s.year >= 2010 &&
      countTechsByCategory(s.purchasedTechIds, "renewable") >= 4,
    effects: {
      costPenalty: { category: "renewable", multiplier: 1.5, turns: 4 },
      budgetDelta: -3.0,
      publicOpinionDelta: -4,
    },
  },

  // ── The Fracking Boom ──────────────────────────────────────
  {
    id: "fracking_boom",
    name: "The Fracking Boom",
    description:
      "Hydraulic fracturing technology unlocks vast shale gas reserves previously considered inaccessible, and natural gas prices plummet to levels that make renewable energy developers weep into their spreadsheets. The economic case for coal collapses, but so does the economic case for wind farms. Environmentalists are torn between celebrating the death of coal and mourning the birth of a million new methane leaks. It's complicated.",
    probability: 0.07,
    condition: (s) => s.year >= 2005 && s.year <= 2030,
    effects: {
      costPenalty: { category: "fossil", multiplier: 0.7, turns: 4 },
      envScoreDelta: -5,
      publicOpinionDelta: 3,
    },
  },
];

// ── Engine Functions ─────────────────────────────────────────

/**
 * Deterministic check: which fixed events fire this year.
 */
export function getFixedEventsForYear(year: number): GameEvent[] {
  return FIXED_EVENTS.filter((e) => e.year === year);
}

/**
 * Roll the dice for each random event whose condition is met.
 * Accepts an optional RNG function for deterministic testing.
 */
export function rollRandomEvents(
  state: EventCheckState,
  rng: () => number = Math.random
): GameEvent[] {
  const triggered: GameEvent[] = [];

  for (const event of RANDOM_EVENTS) {
    if (event.condition && !event.condition(state)) continue;
    if (rng() < (event.probability ?? 0)) {
      triggered.push(event);
    }
  }

  return triggered;
}

/**
 * Calculate the probability that at least one random event fires,
 * given the current state. P(at least one) = 1 - P(none).
 */
export function calculateEventProbability(state: EventCheckState): number {
  const eligibleProbs = RANDOM_EVENTS.filter(
    (e) => !e.condition || e.condition(state)
  ).map((e) => e.probability ?? 0);

  if (eligibleProbs.length === 0) return 0;

  const pNone = eligibleProbs.reduce((acc, p) => acc * (1 - p), 1);
  return 1 - pNone;
}
