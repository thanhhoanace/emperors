/**
 * Historical personality strategy and speech templates — Emperors: Land of Chaos
 *
 * Each emperor/warlord has decision-making heuristics derived from historical behavior,
 * plus speech/narration templates for the event feed and major event banners.
 *
 * Source: DESIGN.md §3-4, SIMULATION_SOT.md §4, Phase 2 addendum §5.
 */

import { getFaction } from './factions.js';

// ─── Decision Heuristics ─────────────────────────────────────────────────────

/**
 * @typedef {Object} DecisionContext
 * @property {string} factionId
 * @property {import('./events.js').WorldSnapshot} world
 * @property {string[]} availableActions - action type strings
 * @property {Object} threats - nearby enemy armies, hostile neighbors
 * @property {Object} opportunities - weak neighbors, empty territory
 */

/**
 * Strategy templates per faction — these encode historically-inspired decision biases.
 * The simulation engine uses these to weight action selection before (optional) LLM refinement.
 */
export const STRATEGY_TEMPLATES = {
  qin: {
    name: 'Legalist Conquest',
    priorities: [
      'Consolidate internal control before expanding',
      'Build infrastructure (roads, supply lines) in held territory',
      'Attack weakest neighbor when supply is sufficient',
      'Never ally — only temporary non-aggression when outnumbered',
      'Purge disloyal elements preemptively',
    ],
    triggers: {
      attack: (ctx) => ctx.opportunities.weakNeighbors?.length > 0 && ctx.world.factions.find(f => f.id === 'qin')?.stats.luongThao > 30000,
      fortify: (ctx) => ctx.threats.hostileArmies?.length > 1,
      expand: (ctx) => ctx.world.factions.find(f => f.id === 'qin')?.stats.danTam > 35,
    },
    warThreshold: 0.3,  // low threshold — attacks readily
    allianceWillingness: 0.1,
    betrayalLikelihood: 0.7,
  },

  tang: {
    name: 'Balanced Sovereignty',
    priorities: [
      'Win over talent — recruit enemy generals when possible',
      'Alternate between military campaigns and civilian recovery',
      'Form alliances with distant factions against near threats',
      'Build reputation through just governance',
      'Fight only with clear numerical or positional advantage',
    ],
    triggers: {
      attack: (ctx) => ctx.opportunities.weakNeighbors?.length > 0 && ctx.threats.hostileArmies?.length < 2,
      diplomacy: (ctx) => ctx.threats.hostileArmies?.length >= 2,
      develop: () => true, // always invests in development
    },
    warThreshold: 0.5,
    allianceWillingness: 0.7,
    betrayalLikelihood: 0.15,
  },

  ming: {
    name: 'Guerrilla Paranoia',
    priorities: [
      'Spy on all neighbors constantly',
      'Sabotage strongest enemy before attacking',
      'Purge internal threats even if costly',
      'Use guerrilla tactics — avoid pitched battles when weak',
      'Break alliances the moment they stop benefiting',
    ],
    triggers: {
      spy: () => true, // always spying
      attack: (ctx) => {
        const target = ctx.opportunities.weakNeighbors?.[0];
        return target && ctx.threats.hostileArmies?.length < 2;
      },
      purge: (ctx) => ctx.world.factions.find(f => f.id === 'ming')?.stats.danTam < 50,
    },
    warThreshold: 0.4,
    allianceWillingness: 0.4,
    betrayalLikelihood: 0.8,
  },

  han: {
    name: 'Imperial Expansion',
    priorities: [
      'Expand territory as primary goal',
      'Build massive armies even at civilian cost',
      'Use diplomacy to isolate targets before attacking',
      'Establish trade routes for supply sustainability',
      'Never retreat — reinforcements over withdrawal',
    ],
    triggers: {
      attack: () => true, // always looking to expand
      build: (ctx) => ctx.world.factions.find(f => f.id === 'han')?.stats.binhLuc < 40000,
      diplomacy: (ctx) => ctx.threats.hostileArmies?.length > 2,
    },
    warThreshold: 0.35,
    allianceWillingness: 0.5,
    betrayalLikelihood: 0.4,
  },

  wei: {
    name: 'Pragmatic Genius',
    priorities: [
      'Recruit talent regardless of origin',
      'Use every tool — war, diplomacy, intrigue in parallel',
      'Never commit full force — always keep reserves',
      'Accept short-term dishonor for strategic gain',
      'Control the center (Zhongyuan) before periphery',
    ],
    triggers: {
      attack: (ctx) => ctx.opportunities.weakNeighbors?.length > 0,
      intrigue: (ctx) => ctx.threats.hostileArmies?.length > 0,
      diplomacy: (ctx) => ctx.world.factions.filter(f => f.id !== 'wei').length > 4,
    },
    warThreshold: 0.4,
    allianceWillingness: 0.5,
    betrayalLikelihood: 0.5,
  },

  shu: {
    name: 'Benevolent Endurance',
    priorities: [
      'Seek wise advisors and loyal generals',
      'Build alliances against the strongest',
      'Never attack civilians or break sworn oaths',
      'Develop territory deeply before expanding',
      'Retreat strategically — survival over glory',
    ],
    triggers: {
      diplomacy: () => true, // always seeking allies
      defend: (ctx) => ctx.threats.hostileArmies?.length > 0,
      develop: (ctx) => ctx.world.factions.find(f => f.id === 'shu')?.stats.danTam > 60,
    },
    warThreshold: 0.7, // high threshold — reluctant warrior
    allianceWillingness: 0.9,
    betrayalLikelihood: 0.05,
  },

  wu: {
    name: 'River Defense',
    priorities: [
      'Hold the Yangtze line at all costs',
      'Build navy superiority',
      'Form alliances against northern aggression',
      'Develop southern economy and trade',
      'Strike only when enemy is overextended',
    ],
    triggers: {
      defend: (ctx) => ctx.threats.hostileArmies?.length > 0,
      develop: () => true,
      attack: (ctx) => {
        const enemies = ctx.threats.hostileArmies || [];
        return enemies.some(a => a.supply < 30);
      },
    },
    warThreshold: 0.6,
    allianceWillingness: 0.7,
    betrayalLikelihood: 0.3,
  },
};

// ─── Speech Templates ────────────────────────────────────────────────────────

/**
 * Speech/narration templates for the event feed and banners.
 * Each faction has templates for key event types, written in character voice.
 * Templates use {placeholders} replaced at runtime.
 */
export const SPEECH_TEMPLATES = {
  qin: {
    war_declared: [
      '天下當一統。{target}不降，便亡。',
      '朕之軍鋒所向，{target}將成齊粉。',
    ],
    victory: [
      '法令已達，{location}歸秦。',
      '又一郡入秦版圖。天命如此。',
    ],
    defeat: [
      '一時之失，不改朕之志。重整再戰。',
    ],
    alliance_rejected: [
      '秦不需盟友，只需臣服者。',
    ],
    policy: [
      '法不嚴則亂。修法，立制，天下乃定。',
    ],
  },

  tang: {
    war_declared: [
      '不得已而用兵。{target}若降，朕必厚待。',
      '為天下蒼生計，{target}之亂不可不平。',
    ],
    victory: [
      '勝不驕。善待降兵，撫慰百姓。',
      '{location}既定，當施仁政。',
    ],
    defeat: [
      '勝敗兵家常事。重在用人得當。',
    ],
    alliance_formed: [
      '兩家結好，共安天下。願世代修睦。',
    ],
    policy: [
      '以史為鑒，可知興替。今改此制，為長治久安。',
    ],
  },

  ming: {
    war_declared: [
      '朕出身微末，不畏任何人。{target}，你死期至矣。',
      '驅除韃虜，恢復中華！{target}休想阻朕！',
    ],
    victory: [
      '殺得好。斬草除根，永絕後患。',
      '{location}到手。誰敢有異心？',
    ],
    defeat: [
      '敗了又如何？朕從乞丐打到皇帝，怕什麼再來？',
    ],
    betrayal: [
      '朕早知你有異心。來人，夷三族！',
    ],
    policy: [
      '嚴刑峻法，方能治天下。貪官一律剝皮。',
    ],
  },

  han: {
    war_declared: [
      '犯強漢者，雖遠必誅！{target}，汝時日無多。',
      '朕欲通西域、拓四方。{target}擋路，那便踏平。',
    ],
    victory: [
      '大漢威儀，四海咸服。{location}納入版圖。',
      '朕之功業，當垂千古。',
    ],
    defeat: [
      '一時之挫。增兵十萬，再戰！',
    ],
    expansion: [
      '天子之土，豈有邊界？繼續擴張！',
    ],
    policy: [
      '獨尊儒術，罷黜百家。大一統之根本也。',
    ],
  },

  wei: {
    war_declared: [
      '寧教我負天下人。{target}，識時務者為俊傑。',
      '兵者詭道。{target}以為知我心思？可笑。',
    ],
    victory: [
      '用兵之道，在奇不在正。果然奏效。',
      '{location}到手。賞有功者，不問出身。',
    ],
    defeat: [
      '吾善用敗。此敗中已見下次勝機。',
    ],
    intrigue: [
      '不用一兵一卒，{target}已亂。此乃上策。',
    ],
    recruitment: [
      '唯才是舉。不問德行出身，能用即用。',
    ],
  },

  shu: {
    war_declared: [
      '非備好戰。然為百姓計，不得不起兵討{target}。',
    ],
    victory: [
      '賴眾兄弟之力。善待俘虜，安撫民心。',
    ],
    defeat: [
      '備雖弱，從不棄百姓而逃。重整旗鼓。',
    ],
    alliance_formed: [
      '桃園之義，今日再續。願與{target}共扶漢室。',
    ],
    policy: [
      '以仁治國，以義服人。民心所向，才是根本。',
    ],
  },

  wu: {
    war_declared: [
      '江東子弟多才俊。{target}敢犯，便叫你有來無回。',
    ],
    victory: [
      '長江天險，敵不可渡。{location}守住了。',
    ],
    defeat: [
      '退守長江。水軍尚在，江東不失。',
    ],
    alliance_formed: [
      '孫劉聯盟，共抗強敵。此乃大勢所趨。',
    ],
    defense: [
      '水軍嚴陣以待。來一個殺一個，來兩個殺一雙。',
    ],
  },
};

// ─── Template Renderer ───────────────────────────────────────────────────────

/**
 * Render a speech template with variable substitution.
 * @param {string} factionId
 * @param {string} eventCategory - key in SPEECH_TEMPLATES[faction]
 * @param {Object} vars - {target, location, etc.}
 * @returns {string} rendered speech or fallback
 */
export function renderSpeech(factionId, eventCategory, vars = {}) {
  const templates = SPEECH_TEMPLATES[factionId]?.[eventCategory];
  if (!templates || templates.length === 0) {
    return `[${factionId}] ${eventCategory}`;
  }

  // Pick pseudo-random template based on current time for variety
  const idx = Math.floor(Math.random() * templates.length);
  let text = templates[idx];

  // Replace {placeholders}
  for (const [key, value] of Object.entries(vars)) {
    text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
  }

  return text;
}

/**
 * Get the strategy template for a faction.
 * @param {string} factionId
 * @returns {Object|null}
 */
export function getStrategy(factionId) {
  return STRATEGY_TEMPLATES[factionId] || null;
}

/**
 * Evaluate whether a faction should consider a particular trigger.
 * @param {string} factionId
 * @param {string} triggerName
 * @param {DecisionContext} context
 * @returns {boolean}
 */
export function shouldTrigger(factionId, triggerName, context) {
  const strategy = STRATEGY_TEMPLATES[factionId];
  if (!strategy?.triggers?.[triggerName]) return false;
  try {
    return strategy.triggers[triggerName](context);
  } catch {
    return false;
  }
}
