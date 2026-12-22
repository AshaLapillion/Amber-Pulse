export interface AcademyCourseDef {
  id: string;
  code: string;
  title: string;
  category: string;
  textbookName: string;
  textbookPrice: number;
  description: string;
  isYear2StarterReward?: boolean;
  assignments: Array<{
    week: number;
    title: string;
    prompt: string;
    isExam: boolean;
  }>;
  examQuestions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
  }>;
}

const RAW_COURSES: Array<{
  id: string;
  code: string;
  title: string;
  category: string;
  textbook: string;
  desc: string;
  isYear2Reward?: boolean;
}> = [
  // 1. Island & Prehistoric Lore (3)
  { id: 'lore_founding', code: 'LOR-101', title: 'Isla Veridian Founding & History', category: 'Island & Prehistoric Lore', textbook: 'Chronicles of Isla Veridian', desc: 'Trace the chartering, early expeditions, and five-division origins of the island.' },
  { id: 'lore_atoll', code: 'LOR-102', title: 'Wild Atoll Ecology', category: 'Island & Prehistoric Lore', textbook: 'Living Volcanoes & Atolls', desc: 'Study volcanic soil cycles, microclimates, and island food webs.' },
  { id: 'lore_smuggling', code: 'LOR-103', title: 'Rival BioLabs & Smuggling Networks', category: 'Island & Prehistoric Lore', textbook: 'Docks & Biosecurity Case Files', desc: 'Analyze ethical stewardship, chain-of-custody, and dockside monitoring.' },
  // 2. Dinosaurs & Prehistoric Life (3)
  { id: 'dino_theropod', code: 'DIN-201', title: 'Theropod Behavior & Enrichment', category: 'Dinosaurs & Prehistoric Life', textbook: 'Apex Minds & Enrichment', desc: 'Learn safe scent enrichment, behavioral signals, and distance protocols.' },
  { id: 'dino_herbivore', code: 'DIN-202', title: 'Herbivore Herd & Giant Management', category: 'Dinosaurs & Prehistoric Life', textbook: 'Grazers of the Basin', desc: 'Coordinate herd rotations, migration corridors, and grazing balance.' },
  { id: 'dino_marine_aviary', code: 'DIN-203', title: 'Marine & Aviary Reptiles', category: 'Dinosaurs & Prehistoric Life', textbook: 'Wings & Tidewaters', desc: 'Understand coastal lagoons, thermal updraft domes, and diving diets.' },
  // 3. Animal Care & Husbandry (3)
  { id: 'care_habitat', code: 'CAR-301', title: 'Habitat Design & Enrichment', category: 'Animal Care & Husbandry', textbook: 'Designing Living Paddocks', desc: 'Balance shade canopies, water depth, basalt cover, and play structures.' },
  { id: 'care_nutrition', code: 'CAR-302', title: 'Prehistoric & Exotic Nutrition', category: 'Animal Care & Husbandry', textbook: 'Feed Ratios & Forage Guide', desc: 'Plan seasonal rations using ferns, wharf fish, and balanced supplements.' },
  { id: 'care_egg_hatch', code: 'CAR-303', title: 'Dino Care + Training & Egg Incubation', category: 'Animal Care & Husbandry', textbook: 'Hatchling Stewardship Manual', desc: 'Master temperature incubation and bonding. Passing Year 2 exams awards a free Compsognathus + 4 Big Bags of Dino Food!', isYear2Reward: true },
  // 4. Safety & Containment (3)
  { id: 'safe_fence', code: 'SAF-401', title: 'Perimeter Fence & Grid Engineering', category: 'Safety & Containment', textbook: 'Basalt Power & Telemetry', desc: 'Maintain geothermal backup relays and sensor fencing safely.' },
  { id: 'safe_containment', code: 'SAF-402', title: 'Non-Lethal Containment Tactics', category: 'Safety & Containment', textbook: 'Humane Response Handbook', desc: 'De-escalate escapes using acoustic lures, gates, and calm teamwork.' },
  { id: 'safe_storm', code: 'SAF-403', title: 'Tropical Storm & Park Evacuation', category: 'Safety & Containment', textbook: 'Hurricane Bunker Protocols', desc: 'Run bunker check-ins, weather watches, and post-storm trail clearing.' },
  // 5. Medics & Veterinary Medicine (3)
  { id: 'med_human', code: 'MED-501', title: 'Human Wilderness & Park First Aid', category: 'Medics & Veterinary Medicine', textbook: 'Field Triage for Explorers', desc: 'Handle heat hydration, minor scrapes, splints, and radio call-ins.' },
  { id: 'med_dino', code: 'MED-502', title: 'Dinosaur Field Medicine & Triage', category: 'Medics & Veterinary Medicine', textbook: 'Veterinary Reptile Care', desc: 'Assess posture, hydration, claw checks, and safe clinic transport.' },
  { id: 'med_tox', code: 'MED-503', title: 'Tranquilizer Dosing & Toxicology', category: 'Medics & Veterinary Medicine', textbook: 'Dosing Calculations Atlas', desc: 'Study body-mass ratios and safe botanical toxin identification.' },
  // 6. Plants & Paleobotany (2)
  { id: 'bot_paleo', code: 'BOT-601', title: 'Prehistoric Paleobotany', category: 'Plants & Paleobotany', textbook: 'Cycads, Ferns & Canopy', desc: 'Cultivate ancient ferns, ginkgos, and giant horsetails.' },
  { id: 'bot_toxic', code: 'BOT-602', title: 'Toxic Flora & Island Foraging', category: 'Plants & Paleobotany', textbook: 'Poison & Medicine of Veridian', desc: 'Distinguish safe foraging greens from irritant berries and sap.' },
  // 7. Modern Animals & Wildlife (2)
  { id: 'mod_behavior', code: 'WLD-701', title: 'Comparative Animal Behavior', category: 'Modern Animals & Wildlife', textbook: 'Avian & Reptilian Parallels', desc: 'Compare modern bird nesting and crocodilian basking to extinct kin.' },
  { id: 'mod_conservation', code: 'WLD-702', title: 'Island Wildlife & Conservation', category: 'Modern Animals & Wildlife', textbook: 'Coexistence on the Reef', desc: 'Protect native seabirds, sea turtles, and coastal mangroves.' },
  // 8. Roleplay & Storytelling (2)
  { id: 'rp_scene', code: 'STO-801', title: 'Descriptive Scene & Action Writing', category: 'Roleplay & Storytelling', textbook: 'Sensory Field Prose', desc: 'Craft vivid PG-13 island scenes with pacing and realistic detail.' },
  { id: 'rp_character', code: 'STO-802', title: 'Character Development & Backstory', category: 'Roleplay & Storytelling', textbook: 'Building Human Voices', desc: 'Write grounded motivations, flaws, friendships, and evolving story arcs.' },
  // 9. Media & Communications (2)
  { id: 'com_journalism', code: 'COM-901', title: 'Park Journalism & Field Photography', category: 'Media & Communications', textbook: 'The Veridian Press Guide', desc: 'Draft fair monthly Chronicle articles, interviews, and photo captions.' },
  { id: 'com_radio', code: 'COM-902', title: 'Emergency Radio & Dispatch Comms', category: 'Media & Communications', textbook: 'Channel Etiquette & Codes', desc: 'Keep clear, concise voice relays between ranger outposts and the docks.' },
  // 10. Hospitality & Guest Services (1)
  { id: 'hos_vip', code: 'HOS-1001', title: 'VIP Guest Relations & Tour Guiding', category: 'Hospitality & Guest Services', textbook: 'Island Welcome Standards', desc: 'Lead welcoming tours across Main Street, the Lagoon, and Executive Terrace.' },
];

const WEEK_TOPICS = [
  'Orientation & Field Safety',
  'Core Principles & Vocabulary',
  'Observation & Baseline Logs',
  'Case Study Reflection',
  'Equipment & Daily Routine',
  'Mid-Term Field Exercise',
  'Team Communication Drill',
  'Weather & Adaptive Care',
  'Ethics & Stewardship',
  'Applied Scenario Response',
  'Peer Review & Draft',
  'Capstone Prep & Summary',
];

export const ACADEMY_COURSES: AcademyCourseDef[] = RAW_COURSES.map((raw) => ({
  id: raw.id,
  code: raw.code,
  title: raw.title,
  category: raw.category,
  textbookName: raw.textbook,
  textbookPrice: 15,
  description: raw.desc,
  isYear2StarterReward: raw.isYear2Reward,
  assignments: [
    ...WEEK_TOPICS.map((topic, idx) => ({
      week: idx + 1,
      title: `Week ${idx + 1}: ${topic}`,
      prompt: `Write a short in-character response (3–5 sentences) applying ${raw.title} concepts to "${topic}".`,
      isExam: false,
    })),
    {
      week: 13,
      title: `Week 13 Final Exam: ${raw.title}`,
      prompt: 'Complete all 10 multiple-choice questions. Score 7/10 or higher to graduate to the next Academic Year (owning the $15 textbook adds a +10% bonus!).',
      isExam: true,
    },
  ],
  examQuestions: [
    {
      question: `Which timezone governs all deadlines and weekly resets in ${raw.title}?`,
      options: ['UTC', 'Island Standard Time (America/Chicago)', 'Pacific Standard Time', 'London GMT'],
      correctIndex: 1,
    },
    {
      question: 'How many real-life weeks make up one academic year on Isla Veridian?',
      options: ['8 weeks', '10 weeks', '13 weeks', '24 weeks'],
      correctIndex: 2,
    },
    {
      question: 'What is the passing score threshold on a Week 13 Final Exam?',
      options: ['5 out of 10', '6 out of 10', '7 out of 10', '9 out of 10'],
      correctIndex: 2,
    },
    {
      question: `What bonus do you earn for owning "${raw.textbook}" ($15) during the exam?`,
      options: ['Free re-take', '+10% exam score bonus', 'Double wallet cash', 'Skip Week 12'],
      correctIndex: 1,
    },
    {
      question: `What is the core focus of ${raw.code} (${raw.title})?`,
      options: ['Unregulated exploration', raw.desc.slice(0, 64), 'Ignoring weather tickers', 'Bypassing division leads'],
      correctIndex: 1,
    },
    {
      question: 'When should active dinosaur companions be moved to Free Dinosaur Daycare?',
      options: ['Before extended breaks away from the island', 'Never', 'Only on Mondays', 'Only after losing XP'],
      correctIndex: 0,
    },
    {
      question: 'How many official assignments appear in every Amber Pulse course?',
      options: ['10 assignments', '12 assignments', '13 assignments (12 weekly + Week 13 Exam)', '15 assignments'],
      correctIndex: 2,
    },
    {
      question: 'What happens if a student scores 6/10 or lower on the Week 13 Exam?',
      options: ['Account deleted', 'Lose wallet balance', 'Stay in current year with zero penalty to re-enroll', 'Banned from chat'],
      correctIndex: 2,
    },
    {
      question: 'Which rule applies to all coursework, chat, and roleplay writing?',
      options: ['PG-13, English, fair and respectful roleplay', 'No teamwork allowed', 'All caps required', 'No emojis allowed'],
      correctIndex: 0,
    },
    {
      question: 'At what level does the Peer Grading Board unlock for extra $15 + 40 XP reviews?',
      options: ['Level 1', 'Level 2 (250 XP)', 'Level 10', 'Level 25'],
      correctIndex: 1,
    },
  ],
}));

export const ACADEMY_CATEGORIES = Array.from(new Set(ACADEMY_COURSES.map((c) => c.category)));
