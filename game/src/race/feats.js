// The 24 unlockable feats. Each one is earned by something that actually happens in a race; the book
// remembers them between sessions in localStorage and the results screen shows what was just unlocked.

export const FEATS = [
  { id: 'rocket-start', name: 'Rocket Start', desc: 'Nail the start-line boost window' },
  { id: 'first-podium', name: 'First Podium', desc: 'Finish a race in the top three' },
  { id: 'race-winner', name: 'Reef Champion', desc: 'Win a race' },
  { id: 'cup-champion', name: 'Cup Champion', desc: 'Win a Grand Prix Cup' },
  { id: 'photo-finish', name: 'Photo Finish', desc: 'Win a race by under half a second' },
  { id: 'drift-yellow', name: 'Yellow Spark', desc: 'Earn a Tier-1 drift mini-turbo' },
  { id: 'drift-cyan', name: 'Cyan Spark', desc: 'Earn a Tier-2 drift mini-turbo' },
  { id: 'drift-purple', name: 'Purple Storm', desc: 'Earn a Tier-3 drift mini-turbo' },
  { id: 'tide-rider', name: 'Low Tide Rider', desc: 'Ride a bioluminescent reef shortcut' },
  { id: 'shortcut-king', name: 'Tide Master', desc: 'Take a low-tide shortcut on three islands' },
  { id: 'manta-glider', name: 'Manta Glider', desc: 'Open the Manta Glider item' },
  { id: 'shell-shock', name: 'Shell Shock', desc: 'Hit a rival with Volcano Shell' },
  { id: 'coconut-sniper', name: 'Coconut Sniper', desc: 'Hit a rival with Turbo Coconut' },
  { id: 'wave-rider', name: 'Wave Rider', desc: 'Wash two rivals with one Tide Wave' },
  { id: 'squid-storm', name: 'Storm Squid', desc: 'Ink three rivals with one Storm Squid' },
  { id: 'pearl-star', name: 'Pearl Star', desc: 'Use all three Pearl Star charges' },
  { id: 'warp-speed', name: 'Warp Speed', desc: 'Use Reef Warp' },
  { id: 'barnacle-trap', name: 'Barnacle Trap', desc: 'Trap a rival on your Barnacle Mine' },
  { id: 'drift-magnet', name: 'Drift Magnet', desc: 'Drift with Drift Magnet active' },
  { id: 'coral-guard', name: 'Coral Guard', desc: 'Block a hit with Coral Shield' },
  { id: 'rival-maker', name: 'Rival Maker', desc: 'Make a rival by bumping or hitting them' },
  { id: 'speed-demon', name: 'Speed Demon', desc: 'Reach 160 km/h' },
  { id: 'back-to-front', name: 'Back to Front', desc: 'Win from grid slot 8 or lower' },
  { id: 'full-arsenal', name: 'Full Arsenal', desc: 'Use eight different items' },
];

export const FEAT_BY_ID = new Map(FEATS.map((feat) => [feat.id, feat]));
const STORE_KEY = 'koral-kart-gp.feats';
const PROGRESS_KEY = 'koral-kart-gp.progress';

export function createFeatBook() {
  const unlocked = new Set();
  const progress = { shortcutIslands: [], usedItems: [] };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = JSON.parse(window.localStorage.getItem(STORE_KEY) ?? '[]');
      if (Array.isArray(saved)) for (const id of saved) if (FEAT_BY_ID.has(id)) unlocked.add(id);
      const savedProgress = JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? '{}');
      if (Array.isArray(savedProgress.shortcutIslands)) progress.shortcutIslands = [...new Set(savedProgress.shortcutIslands)];
      if (Array.isArray(savedProgress.usedItems)) progress.usedItems = [...new Set(savedProgress.usedItems)];
    }
  } catch {
    // Private mode or a full quota: the book still works for this session.
  }
  const save = () => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORE_KEY, JSON.stringify([...unlocked]));
        window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      }
    } catch {
      // Ignore storage failures.
    }
  };
  return {
    unlocked,
    progress,
    has: (id) => unlocked.has(id),
    record(id) {
      if (!FEAT_BY_ID.has(id) || unlocked.has(id)) return false;
      unlocked.add(id);
      save();
      return true;
    },
    addProgress(key, value) {
      const list = progress[key];
      if (!list.includes(value)) {
        list.push(value);
        save();
        return list.length;
      }
      return list.length;
    },
    count: () => unlocked.size,
  };
}

/** Per-race tracker: turns race events into newly unlocked feats. */
export function createFeatTracker(book) {
  const fresh = [];
  const starfishUses = { count: 0 };
  let squidInked = 0;
  const tracker = {
    fresh,
    unlock(id) {
      if (book && book.record(id)) fresh.push(FEAT_BY_ID.get(id));
    },
    reset() {
      fresh.length = 0;
    },
  };

  /** Watch this step's events plus the race state. */
  tracker.watch = (race, events) => {
    for (const event of events) {
      const { type, kart, detail } = event;
      if (type === 'rocketStart' && kart.isPlayer) tracker.unlock('rocket-start');
      else if (type === 'miniTurbo' && kart.isPlayer) {
        if (detail >= 1) tracker.unlock('drift-yellow');
        if (detail >= 2) tracker.unlock('drift-cyan');
        if (detail >= 3) tracker.unlock('drift-purple');
      } else if (type === 'shieldBreak' && kart.isPlayer) tracker.unlock('coral-guard');
      else if (type === 'rival') tracker.unlock('rival-maker');
      else if (type === 'useItem' && kart.isPlayer) {
        if (detail === 'glider') tracker.unlock('manta-glider');
        if (detail === 'warp') tracker.unlock('warp-speed');
        if (detail === 'magnet' && kart.drift !== 0) tracker.unlock('drift-magnet');
        if (detail === 'starfish') {
          starfishUses.count += 1;
          if (starfishUses.count >= 3) tracker.unlock('pearl-star');
        }
        if (detail === 'squid') squidInked = 0;
        if (book) {
          const used = book.addProgress('usedItems', detail);
          if (used >= 8) tracker.unlock('full-arsenal');
        }
      } else if (type === 'strike' && detail && detail.owner && detail.owner.isPlayer && !kart.isPlayer) {
        if (detail.kind === 'coconut') tracker.unlock('coconut-sniper');
        if (detail.kind === 'shell') tracker.unlock('shell-shock');
        if (detail.kind === 'oil') tracker.unlock('barnacle-trap');
      } else if (type === 'waveHit' && detail && detail.owner && detail.owner.isPlayer && !kart.isPlayer) {
        detail.playerWashed = (detail.playerWashed ?? 0) + 1;
        if (detail.playerWashed >= 2) tracker.unlock('wave-rider');
      } else if (type === 'inked' && detail && detail.owner && detail.owner.isPlayer && !kart.isPlayer) {
        squidInked += 1;
        if (squidInked >= 3) tracker.unlock('squid-storm');
      } else if (type === 'trail' && kart.isPlayer) {
        const island = race.course.plan.id;
        const count = book ? book.addProgress('shortcutIslands', island) : 0;
        tracker.unlock('tide-rider');
        if (count >= 3) tracker.unlock('shortcut-king');
      }
    }
    // Continuous checks.
    const { player } = race;
    if (Math.abs(player.speed) * 5 >= 160) tracker.unlock('speed-demon');
    if (player.magnetTime > 0 && player.drift !== 0) tracker.unlock('drift-magnet');
    if (!race.trial && player.onTrail && race.course.tide === 2) tracker.unlock('tide-rider');
  };

  tracker.finish = (race) => {
    if (race.trial) return;
    const { player } = race;
    if (player.rank <= 3) tracker.unlock('first-podium');
    if (player.rank === 1) {
      tracker.unlock('race-winner');
      const second = race.finishers[1];
      if (second && Math.abs(second.finishTime - player.finishTime) < 0.5) tracker.unlock('photo-finish');
      if (race.playerGrid >= 8) tracker.unlock('back-to-front');
    }
  };

  tracker.reset();
  return tracker;
}
