// The twelve racers of the Koral Kart GP: who they are, how their karts look, and how each one
// drives. speed, pickup and grip are small multipliers round 1, so choosing a racer changes the lap.

export const RACERS = [
  {
    id: 'nila', name: 'NILA', number: 7, motto: 'Coral-crowned all-rounder', hat: 'antlers', shape: 'comet',
    body: '#ff4a3a', trim: '#fff4dc', accent: '#ffc53a', helmet: '#fff6e8', stripe: '#ff4a3a', suit: '#ffffff', topper: '#ff7fa0',
    speed: 1, pickup: 1.02, grip: 1.02, weight: 1, boldness: 0.6,
  },
  {
    id: 'bram', name: 'BRAM', number: 21, motto: 'Ferry captain, heavy hull', hat: 'captain', shape: 'tug',
    body: '#1f6bff', trim: '#ffffff', accent: '#ffd23c', helmet: '#1c3f9c', stripe: '#ffffff', suit: '#19357e', topper: '#ffffff',
    speed: 1.02, pickup: 0.95, grip: 0.98, weight: 1.35, boldness: 0.45,
  },
  {
    id: 'suli', name: 'SULI', number: 3, motto: 'Pineapple rocket off the line', hat: 'pineapple', shape: 'comet',
    body: '#ffc414', trim: '#27a844', accent: '#ff7a1a', helmet: '#ffb81c', stripe: '#d98306', suit: '#ff8a1f', topper: '#2fb24c',
    speed: 0.985, pickup: 1.12, grip: 1.02, weight: 0.85, boldness: 0.75,
  },
  {
    id: 'togo', name: 'TOGO', number: 48, motto: 'Turtle calm, propeller quick', hat: 'propeller', shape: 'tug',
    body: '#1fae4b', trim: '#e9ffd2', accent: '#ff4f4f', helmet: '#7bdc5a', stripe: '#1c7f3d', suit: '#0f6b35', topper: '#ff4f4f',
    speed: 0.995, pickup: 1.03, grip: 1.05, weight: 0.95, boldness: 0.35,
  },
  {
    id: 'mira', name: 'MIRA', number: 12, motto: 'Hibiscus queen of the drift', hat: 'hibiscus', shape: 'dart',
    body: '#9a3df2', trim: '#ffd6f5', accent: '#3ff0d0', helmet: '#e9d2ff', stripe: '#9a3df2', suit: '#5b1fa6', topper: '#ff3f8e',
    speed: 0.99, pickup: 1, grip: 1.09, weight: 0.9, boldness: 0.8,
  },
  {
    id: 'ozzo', name: 'OZZO', number: 90, motto: 'Shark-finned and late on the brakes', hat: 'fin', shape: 'dart',
    body: '#f2f5f8', trim: '#22303f', accent: '#ff7a1a', helmet: '#56708a', stripe: '#dfe9f2', suit: '#22303f', topper: '#3f576f',
    speed: 1.03, pickup: 0.96, grip: 0.97, weight: 1.15, boldness: 0.95,
  },
  {
    id: 'kabu', name: 'KABU', number: 11, motto: 'Fog-bound lighthouse skipper', hat: 'beacon', shape: 'tug',
    body: '#38506e', trim: '#ffd166', accent: '#ff8f3f', helmet: '#d9e6f2', stripe: '#ffb347', suit: '#22354f', topper: '#ffc857',
    speed: 0.99, pickup: 1.04, grip: 1, weight: 1.22, boldness: 0.5,
  },
  {
    id: 'lumi', name: 'LUMI', number: 24, motto: 'Night-market lantern ace', hat: 'lantern', shape: 'dart',
    body: '#ff7a2f', trim: '#ffe9b0', accent: '#ff3f8e', helmet: '#ffe1a8', stripe: '#ff5a45', suit: '#7c234f', topper: '#ffcf5a',
    speed: 1, pickup: 1.05, grip: 1.04, weight: 0.86, boldness: 0.7,
  },
  {
    id: 'dara', name: 'DARA', number: 33, motto: 'Volcano daredevil, brakes optional', hat: 'horn', shape: 'dart',
    body: '#d92b2b', trim: '#1b1d2b', accent: '#ffb02e', helmet: '#2a2333', stripe: '#ff5a1f', suit: '#171927', topper: '#ff8a1f',
    speed: 1.035, pickup: 0.95, grip: 0.98, weight: 1.05, boldness: 1,
  },
  {
    id: 'batu', name: 'BATU', number: 56, motto: 'Cliff-climbing coral rocker', hat: 'peak', shape: 'tug',
    body: '#7c8b8f', trim: '#5ef0d0', accent: '#ffd23c', helmet: '#d8e2dc', stripe: '#3fa89a', suit: '#3f4c52', topper: '#8fe3d0',
    speed: 0.99, pickup: 0.98, grip: 1.06, weight: 1.3, boldness: 0.4,
  },
  {
    id: 'gema', name: 'GEMA', number: 77, motto: 'Crater-summit glider', hat: 'wing', shape: 'comet',
    body: '#5d6bff', trim: '#f2f4ff', accent: '#ff8fd8', helmet: '#e8e6ff', stripe: '#7a5cff', suit: '#2b2f7a', topper: '#b8c4ff',
    speed: 1, pickup: 1.08, grip: 1, weight: 0.9, boldness: 0.75,
  },
  {
    id: 'sari', name: 'SARI', number: 8, motto: 'Tide-dancer of the reef', hat: 'shell', shape: 'comet',
    body: '#19c9c4', trim: '#fff0f6', accent: '#ff6fa8', helmet: '#d8fffb', stripe: '#ff6fa8', suit: '#0e6f7d', topper: '#ffb3d1',
    speed: 0.995, pickup: 1.03, grip: 1.07, weight: 0.9, boldness: 0.65,
  },
];

export const RACER_BY_ID = new Map(RACERS.map((racer) => [racer.id, racer]));
