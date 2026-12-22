import type { DivisionId } from '../types/domain';

export interface DivisionQuizOption {
  id: string;
  label: string;
  weights: Partial<Record<DivisionId, number>>;
}

export interface DivisionQuizQuestion {
  id: string;
  prompt: string;
  options: DivisionQuizOption[];
}

export const DIVISION_QUIZ_QUESTIONS: DivisionQuizQuestion[] = [
  {
    id: 'alarm',
    prompt: 'A siren blares in the southern paddock: a fence sensor just tripped. Your first move?',
    options: [
      {
        id: 'acu',
        label: 'Grab non-lethal containment gear and head straight for the breach.',
        weights: { canopy_rangers: 3 },
      },
      {
        id: 'maritime',
        label: 'Launch a lagoon skiff to make sure nothing slipped into the deep water.',
        weights: { lagoon_maritime: 3 },
      },
      {
        id: 'systems',
        label: 'Pull up the live power grid and reroute backup voltage to lock the sector.',
        weights: { basalt_engineering: 3 },
      },
      {
        id: 'diplomatic',
        label: 'Grab a megaphone and guide guests calmly back to the main lobby.',
        weights: { chronicle_scholars: 3 },
      },
      {
        id: 'gallimimus',
        label: 'Stay in the lab securing delicate amber samples before anything gets bumped.',
        weights: { veridian_genetics: 3 },
      },
    ],
  },
  {
    id: 'dream_day',
    prompt: 'Pick your ideal day on Isla Veridian:',
    options: [
      {
        id: 'acu',
        label: 'Tracking an escaped carnivore through the misty fern ridge at dawn.',
        weights: { canopy_rangers: 3 },
      },
      {
        id: 'maritime',
        label: 'Patrolling the stormy harbor deck while a giant marine reptile glides below.',
        weights: { lagoon_maritime: 3 },
      },
      {
        id: 'systems',
        label: 'Rebuilding a storm-fried electric fence relay with sparks flying.',
        weights: { basalt_engineering: 3 },
      },
      {
        id: 'diplomatic',
        label: 'Hosting a sunset VIP tour and smoothing over picky donor complaints.',
        weights: { chronicle_scholars: 3 },
      },
      {
        id: 'gallimimus',
        label: 'Sipping iced coffee in the conservatory while decoding dinosaur DNA.',
        weights: { veridian_genetics: 3 },
      },
    ],
  },
  {
    id: 'risk',
    prompt: 'How do your friends describe your risk level?',
    options: [
      {
        id: 'acu',
        label: 'Reckless thrill-seeker—if there are teeth and claws, I’m running toward it.',
        weights: { canopy_rangers: 3 },
      },
      {
        id: 'maritime',
        label: 'Fearless around rough waves, deep trenches, and unpredictable weather.',
        weights: { lagoon_maritime: 2, canopy_rangers: 1 },
      },
      {
        id: 'systems',
        label: 'Steady under pressure around high-voltage lines and heavy machinery.',
        weights: { basalt_engineering: 2, lagoon_maritime: 1 },
      },
      {
        id: 'diplomatic',
        label: 'Smooth, persuasive, and cool-headed even when a whole room is panicking.',
        weights: { chronicle_scholars: 3 },
      },
      {
        id: 'gallimimus',
        label: 'Laid-back thinker who prefers safe labs and quiet research over chasing beasts.',
        weights: { veridian_genetics: 3 },
      },
    ],
  },
  {
    id: 'raptor_shop',
    prompt: 'A juvenile raptor slips loose inside the visitor gift shop. What do you do?',
    options: [
      {
        id: 'acu',
        label: 'Corner it cleanly and guide it into a padded transport crate.',
        weights: { canopy_rangers: 3 },
      },
      {
        id: 'maritime',
        label: 'Block the side walkway and funnel it toward the dock rescue crew.',
        weights: { lagoon_maritime: 3 },
      },
      {
        id: 'systems',
        label: 'Override the sliding doors from the maintenance panel to seal the room.',
        weights: { basalt_engineering: 3 },
      },
      {
        id: 'diplomatic',
        label: 'Crack a joke, keep guests smiling, and quietly signal security.',
        weights: { chronicle_scholars: 3 },
      },
      {
        id: 'gallimimus',
        label: 'Toss it a calm snack from the nursery kit and jot notes on its behavior.',
        weights: { veridian_genetics: 3 },
      },
    ],
  },
  {
    id: 'pack_gear',
    prompt: 'What gear never leaves your pack?',
    options: [
      {
        id: 'acu',
        label: 'Tactical radio, flare gun, and reinforced containment gloves.',
        weights: { canopy_rangers: 3 },
      },
      {
        id: 'maritime',
        label: 'Waterproof headlamp, coiled deck line, and harbor charts.',
        weights: { lagoon_maritime: 3 },
      },
      {
        id: 'systems',
        label: 'Voltage multimeter, insulated wrenches, and a diagnostic tablet.',
        weights: { basalt_engineering: 3 },
      },
      {
        id: 'diplomatic',
        label: 'Press pass, guest hospitality tablet, and backup sunglasses.',
        weights: { chronicle_scholars: 3 },
      },
      {
        id: 'gallimimus',
        label: 'Sample vials, field sketchbook, and noise-canceling headphones.',
        weights: { veridian_genetics: 3 },
      },
    ],
  },
];

export function scoreDivisionQuiz(answers: Record<string, string>): DivisionId {
  const scores: Record<DivisionId, number> = {
    veridian_genetics: 0,
    canopy_rangers: 0,
    lagoon_maritime: 0,
    basalt_engineering: 0,
    chronicle_scholars: 0,
  };

  for (const question of DIVISION_QUIZ_QUESTIONS) {
    const selectedId = answers[question.id];
    const opt = question.options.find((o) => o.id === selectedId);
    if (!opt) continue;
    for (const [divId, pts] of Object.entries(opt.weights)) {
      scores[divId as DivisionId] += pts || 0;
    }
  }

  let best: DivisionId = 'veridian_genetics';
  let bestScore = -1;
  // Tie-break order honors explicit high-risk vs laid-back science options cleanly
  const order: DivisionId[] = [
    'canopy_rangers',
    'lagoon_maritime',
    'basalt_engineering',
    'chronicle_scholars',
    'veridian_genetics',
  ];
  for (const id of order) {
    if (scores[id] > bestScore) {
      bestScore = scores[id];
      best = id;
    }
  }
  return best;
}
