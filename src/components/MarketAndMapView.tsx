import { useEffect, useState, type FormEvent } from 'react';
import {
  Anchor,
  Compass,
  Egg,
  Fish,
  Gift,
  Heart,
  MapPin,
  MessageSquarePlus,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import { ACADEMY_COURSES } from '../data/courses';
import { DINO_SPECIES, GENERATED_DINO_IMAGES } from '../data/dinosaurs';
import {
  BLACK_MARKET_ITEMS,
  BOARDWALK_BAR_ITEMS,
  KITCHEN_RECIPES,
  PARK_ZONES,
  SUPPLY_ITEMS,
  WEATHER_CYCLE,
  WHARF_FISH_TABLE,
} from '../data/shopItems';
import { MEDIA_ASSETS } from '../data/constants';
import type { CharacterDoc, MentionSourceType } from '../types/domain';
import type {
  CharacterExtendedState,
  ExtendedDinoRecord,
  ExtendedInventoryItem,
  ForumTopicDoc,
  LocationChatMessageDoc,
  TradeGiftDoc,
} from '../types/extended';
import { formatCurrency, type IstSnapshot } from '../utils/istTime';
import { DinoArtCard } from './DinoArtCard';
import { ImageWithFallback } from './ImageWithFallback';
import { LocationRoleplayBoard } from './LocationRoleplayBoard';

interface MarketAndMapViewProps {
  initialSubTab?: SubTab;
  forcedSubTabSignal?: { tab: SubTab; seq: number } | null;
  jumpTarget?: {
    zoneId: string;
    view: 'topics' | 'chat';
    topicId?: string;
    messageId?: string;
    seq: number;
  } | null;
  onClearJump?: () => void;
  character: CharacterDoc;
  allCharacters: CharacterDoc[];
  ext: CharacterExtendedState;
  isVip: boolean;
  isAdmin: boolean;
  ist: IstSnapshot;
  weatherIndex: number;
  forumTopics: ForumTopicDoc[];
  locationChats: Record<string, LocationChatMessageDoc[]>;
  trades: TradeGiftDoc[];
  onSaveExt: (next: CharacterExtendedState) => void;
  onAwardWalletXp: (deltaWallet: number, deltaXp: number, note: string) => Promise<void>;
  onEquipMount: (mountLabel: string) => Promise<void>;
  onTravelLocation: (locationName: string) => Promise<void>;
  onSaveTopics: (topics: ForumTopicDoc[]) => void;
  onSaveLocationChats: (chats: Record<string, LocationChatMessageDoc[]>) => void;
  onSaveTrades: (trades: TradeGiftDoc[]) => void;
  onSendMentions: (params: {
    mentionedCharacters: CharacterDoc[];
    sourceType: MentionSourceType;
    sourceLabel: string;
    previewText: string;
    jumpZoneId?: string;
    jumpTopicId?: string;
    jumpMessageId?: string;
  }) => Promise<number>;
  onNavigateTab: (tab: string) => void;
}

type SubTab = 'stable' | 'underground' | 'shops' | 'allsell' | 'hub' | 'map' | 'wharf';

const ROLLING_21_DAYS_MS = 21 * 86400000;
const THREE_DAYS_MS = 3 * 86400000;

const WORLD_DIRECTORY_SECTIONS = [
  { id: 'visitor_center', title: 'Visitor Center', links: ['Info Screen', 'Park Café', 'Faction points', 'Hospitality'] },
  { id: 'discovery_center', title: 'Discovery Center', links: ['Genetics', 'Raptors Riddles'] },
  { id: 'innovation_center', title: 'Innovation Center', links: ['Creation Lab'] },
  { id: 'paleogen_lounge', title: 'PaleoGen Industriess Lounge & Club', links: ['PaleoGen Industriess lounge', 'PaleoGen Industries club'] },
  { id: 'the_aviary', title: 'The Aviary', links: ['Defensive & Tactical driving', 'The Aviary', 'The Infirmary', 'Technology & Field Engineering'] },
  { id: 'dinosaur_kingdoms', title: 'Dinosaur Kingdoms', links: ['Clubs', "Doctors' Offices", 'The Job List', "Zeke's Age of Titans Observatory", 'Botanical Gardens'] },
  { id: 'the_jungle', title: 'The Jungle', links: ['Paleobotany & Toxicology', 'Wilderness & Crisis Management', 'Ruins of the Original Park', 'VIP Lounge'] },
  { id: 'paleogen_lab', title: 'PaleoGen Laboratory', links: ['The Archives', 'The Archives (forum)', 'Control Room', 'Trophy-room'] },
  { id: 'gallimimus_valley', title: 'Gallimimus Valley', links: ['Construction & Habitat Design', "Ankylo's Anagrams", 'Dinosaur Care & Veterinary Basics'] },
  { id: 'main_street', title: 'Main Street', links: ['Foundations of Security & Protection', 'The Event Screen', 'Ecology & Environmental Awareness'] },
  { id: 'ferry_landing', title: 'Ferry Landing', links: ['Underwater Observatory', 'Underwater & Amphibious Operations'] },
  { id: 'worker_village', title: 'Worker Village', links: ['Media Handling', 'Weapon Handling & Defensive Tactics'] },
  { id: 'lagoon', title: 'Lagoon', links: ['Diplomacy & International Relations', 'Cretaceous Cruise', 'The Lagoon', 'Gemology & Rare Resources', 'Battle of the Factions Arena', 'Battle of the Factions Arena (forum)', 'Paleontology & Fossil Studies'] },
];

const BUNKER_ZONE = {
  id: 'bunker',
  group: 'Core Island & Restricted Zones' as const,
  name: 'Emergency Bunker',
  description: 'Reinforced underground shelter open during Hurricane Warnings. Post inside to earn the Storm Survivor badge!',
  events: ['Emergency lanterns glow steadily as storm shutters lock down (+15 XP).'],
};

export function MarketAndMapView({
  initialSubTab = 'stable',
  forcedSubTabSignal = null,
  jumpTarget = null,
  onClearJump,
  character,
  allCharacters,
  ext,
  isVip,
  isAdmin,
  ist,
  weatherIndex,
  forumTopics,
  locationChats,
  trades,
  onSaveExt,
  onAwardWalletXp,
  onEquipMount,
  onTravelLocation,
  onSaveTopics,
  onSaveLocationChats,
  onSaveTrades,
  onSendMentions,
  onNavigateTab,
}: MarketAndMapViewProps) {
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [customBuyNames, setCustomBuyNames] = useState<Record<string, string>>({});
  const [lastCatch, setLastCatch] = useState<string | null>(null);
  const [zoneEventText, setZoneEventText] = useState<string | null>(null);

  const [hubPhotos, setHubPhotos] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem('amber_hub_photos') || '{}');
    } catch {
      return {};
    }
  });
  const [editingHubId, setEditingHubId] = useState<string | null>(null);
  const [editHubPhotoUrl, setEditHubPhotoUrl] = useState('');

  const handleSaveHubPhoto = (sectionId: string, url: string) => {
    const next = { ...hubPhotos, [sectionId]: url.trim() };
    setHubPhotos(next);
    localStorage.setItem('amber_hub_photos', JSON.stringify(next));
    setToast('Updated section photo banner successfully!');
  };

  const [rpBody, setRpBody] = useState('');

  const [giftToId, setGiftToId] = useState('');
  const [giftCash, setGiftCash] = useState('0');
  const [giftItemId, setGiftItemId] = useState('');
  const [giftNote, setGiftNote] = useState('');

  const weather = WEATHER_CYCLE[weatherIndex] || WEATHER_CYCLE[0];
  const fishLimit = isVip ? 7 : 5;
  const fishToday = ext.lastFishDateKey === ist.dateKey ? ext.fishTodayCount : 0;

  const recentEggSales = (ext.eggSalesTimestampsMs || []).filter(
    (ts) => Date.now() - ts < ROLLING_21_DAYS_MS,
  );
  const eggsSoldInWindow = recentEggSales.length;

  useEffect(() => {
    if (forcedSubTabSignal) {
      setSubTab(forcedSubTabSignal.tab);
    }
  }, [forcedSubTabSignal]);

  useEffect(() => {
    if (jumpTarget) {
      setSubTab('map');
      setSelectedZoneId(jumpTarget.zoneId);
    }
  }, [jumpTarget]);

  const allZones = weather.id === 'hurricane' ? [BUNKER_ZONE, ...PARK_ZONES] : PARK_ZONES;

  const addItem = (
    list: ExtendedInventoryItem[],
    item: Omit<ExtendedInventoryItem, 'quantity'>,
    qty = 1,
  ): ExtendedInventoryItem[] => {
    const existing = list.find((i) => i.name === item.name);
    if (existing) {
      return list.map((i) =>
        i.name === item.name ? { ...i, quantity: i.quantity + qty } : i,
      );
    }
    return [{ ...item, quantity: qty }, ...list];
  };

  // Auto-return dinos from daycare after 3 days
  const checkDaycareReturns = (dinos: ExtendedDinoRecord[]) =>
    dinos.map((d) => {
      if (d.inDaycare && d.daycareEnteredAtMs && Date.now() - d.daycareEnteredAtMs >= THREE_DAYS_MS) {
        return { ...d, inDaycare: false, daycareEnteredAtMs: undefined };
      }
      return d;
    });

  const activeDinos = checkDaycareReturns(ext.dinos);

  const handleBuyDino = async (speciesId: string) => {
    const species = DINO_SPECIES.find((s) => s.id === speciesId);
    if (!species) return;
    if (character.wallet < species.price) {
      setToast(`You need ${formatCurrency(species.price)} in ${character.name}’s wallet to adopt a ${species.name}.`);
      return;
    }
    const chosenName =
      isVip && customBuyNames[species.id]?.trim()
        ? customBuyNames[species.id].trim().slice(0, 40)
        : `${species.name} #${ext.dinos.length + 1}`;
    const newDino: ExtendedDinoRecord = {
      id: `dino_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      speciesId: species.id,
      speciesName: species.name,
      name: chosenName,
      stage: 'Juvenile',
      hunger: 90,
      happiness: 85,
      health: 100,
      bond: 40,
      rideable: species.rideable,
      inDaycare: false,
      lastFedAtMs: Date.now(),
      viableEggs: 0,
      incubatingCount: 0,
    };
    await onAwardWalletXp(-species.price, 35, `Underground Market: Adopted ${species.name} (${chosenName})`);
    onSaveExt({ ...ext, dinos: [newDino, ...activeDinos] });
    setToast(`Adopted ${chosenName} (${species.name})!`);
  };

  const handleDinoAction = async (
    dinoId: string,
    action: 'feed' | 'fish_feed' | 'train' | 'pet' | 'heal' | 'daycare' | 'lay_egg' | 'hatch' | 'sell_egg' | 'recapture',
  ) => {
    const target = activeDinos.find((d) => d.id === dinoId);
    if (!target) return;
    let nextBackpack = [...ext.backpack];
    let nextEggSales = [...recentEggSales];

    const updated = activeDinos.map((d) => {
      if (d.id !== dinoId) return d;
      if (action === 'feed') {
        const bag = nextBackpack.find((i) => i.name === 'Big Bag of Dino Food' && i.quantity > 0);
        if (!bag) {
          setToast('No Big Bag of Dino Food in backpack. Buy one for $5 in Shops.');
          return d;
        }
        nextBackpack = nextBackpack
          .map((i) => (i.id === bag.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0);
        setToast(`Fed ${d.name}! 30-day hunger timer reset.`);
        return { ...d, hunger: 100, happiness: Math.min(100, d.happiness + 12), lastFedAtMs: Date.now(), inWildJungle: false };
      }
      if (action === 'fish_feed') {
        const fish = nextBackpack.find((i) => i.category === 'fish' && i.quantity > 0);
        if (!fish) {
          setToast('No caught fish in backpack. Cast a line at Fisherman’s Wharf!');
          return d;
        }
        nextBackpack = nextBackpack
          .map((i) => (i.id === fish.id ? { ...i, quantity: i.quantity - 1 } : i))
          .filter((i) => i.quantity > 0);
        const boost = ['baryonyx', 'spinosaurus', 'pteranodon'].includes(d.speciesId) ? 20 : 12;
        setToast(`Gave ${fish.name} to ${d.name} (+${boost}% bond & happiness)!`);
        return { ...d, hunger: 100, happiness: Math.min(100, d.happiness + boost), bond: Math.min(100, d.bond + boost), lastFedAtMs: Date.now() };
      }
      if (action === 'train') {
        setToast(`Trained ${d.name}! Bond +8%.`);
        return { ...d, bond: Math.min(100, d.bond + 8), hunger: Math.max(0, d.hunger - 5) };
      }
      if (action === 'pet') {
        setToast(`Cuddled ${d.name}! Happiness +10%, Bond +5%.`);
        return { ...d, happiness: Math.min(100, d.happiness + 10), bond: Math.min(100, d.bond + 5) };
      }
      if (action === 'heal') {
        setToast(`Tended to ${d.name}’s health (100%).`);
        return { ...d, health: 100 };
      }
      if (action === 'daycare') {
        const nextDaycare = !d.inDaycare;
        setToast(nextDaycare ? `${d.name} checked into free Nublar Hatchling & Dino Daycare (Safe Pause Mode, auto-returns in 3 days).` : `${d.name} returned to your active stable.`);
        return { ...d, inDaycare: nextDaycare, daycareEnteredAtMs: nextDaycare ? Date.now() : undefined };
      }
      if (action === 'lay_egg') {
        if (d.happiness < 70 || d.bond < 50) {
          setToast(`${d.name} needs 70%+ Happiness and 50%+ Bond to lay a viable egg.`);
          return d;
        }
        setToast(`${d.name} laid 1 viable egg!`);
        return { ...d, viableEggs: d.viableEggs + 1 };
      }
      if (action === 'hatch') {
        if (d.viableEggs <= 0) return d;
        setToast(`Placed a ${d.speciesName} egg in the Incubator! A new hatchling joined your stable.`);
        return { ...d, viableEggs: d.viableEggs - 1 };
      }
      if (action === 'sell_egg') {
        if (d.viableEggs <= 0) return d;
        if (eggsSoldInWindow >= 5) {
          setToast('3-week egg sale cap reached (5 / 5 sold in 21 days).');
          return d;
        }
        const species = DINO_SPECIES.find((s) => s.id === d.speciesId);
        const value = species?.eggValue || 120;
        nextEggSales.push(Date.now());
        void onAwardWalletXp(value, 20, `Egg Exchange: Sold viable ${d.speciesName} egg`);
        setToast(`Sold viable ${d.speciesName} egg for ${formatCurrency(value)} (${nextEggSales.length}/5 used in 21 days).`);
        return { ...d, viableEggs: d.viableEggs - 1 };
      }
      if (action === 'recapture') {
        setToast(`Tracked and recaptured ${d.name} from the Wild Jungle!`);
        return { ...d, inWildJungle: false, lastFedAtMs: Date.now(), hunger: 70 };
      }
      return d;
    });

    let finalDinos = updated;
    if (action === 'hatch' && target.viableEggs > 0) {
      finalDinos = [
        {
          id: `dino_${Date.now()}_hatch`,
          speciesId: target.speciesId,
          speciesName: target.speciesName,
          name: `Baby ${target.name}`,
          stage: 'Hatchling',
          hunger: 95,
          happiness: 95,
          health: 100,
          bond: 60,
          rideable: target.rideable,
          inDaycare: false,
          lastFedAtMs: Date.now(),
          viableEggs: 0,
          incubatingCount: 0,
        },
        ...updated,
      ];
    }

    onSaveExt({
      ...ext,
      dinos: finalDinos,
      backpack: nextBackpack,
      eggSalesTimestampsMs: nextEggSales,
    });
  };

  const handleVipFeedPetAll = () => {
    const updated = activeDinos.map((d) => ({
      ...d,
      hunger: 100,
      happiness: Math.min(100, d.happiness + 15),
      bond: Math.min(100, d.bond + 5),
      lastFedAtMs: Date.now(),
    }));
    onSaveExt({ ...ext, dinos: updated });
    setToast('VIP Perk: Fed and petted every dinosaur in your stable!');
  };

  const handleBuyItem = async (
    item: { id: string; name: string; price: number; category: ExtendedInventoryItem['category']; effect: string; colorHex: string; courseId?: string },
  ) => {
    if (character.wallet < item.price) {
      setToast(`Insufficient funds for ${item.name} (${formatCurrency(item.price)}).`);
      return;
    }
    await onAwardWalletXp(-item.price, 5, `Purchased ${item.name}`);
    const nextBackpack = addItem(ext.backpack, {
      id: item.id,
      name: item.name,
      category: item.category,
      originalPrice: item.price,
      effect: item.effect,
      colorHex: item.colorHex,
      courseId: item.courseId,
    });
    const nextTextbooks = item.courseId
      ? Array.from(new Set([...ext.ownedTextbookIds, item.courseId]))
      : ext.ownedTextbookIds;
    onSaveExt({ ...ext, backpack: nextBackpack, ownedTextbookIds: nextTextbooks });
    setToast(`Bought ${item.name}!`);
  };

  const handleCookRecipe = async (recipe: (typeof KITCHEN_RECIPES)[number]) => {
    if (character.wallet < recipe.cost) {
      setToast(`Need ${formatCurrency(recipe.cost)} in ingredients to craft ${recipe.name}.`);
      return;
    }
    const successChance = isVip ? 0.95 : 0.72;
    const succeeded = Math.random() <= successChance;
    await onAwardWalletXp(-recipe.cost, succeeded ? 15 : 5, `Kitchen Crafting: ${recipe.name}`);
    if (!succeeded) {
      setToast(`Batch of ${recipe.name} overcooked slightly—try again!`);
      return;
    }
    const bonus = isVip && Math.random() < 0.35 ? 2 : 1;
    const nextBackpack = addItem(ext.backpack, {
      id: recipe.id,
      name: recipe.name,
      category: recipe.category,
      originalPrice: recipe.sellValue,
      effect: recipe.effect,
      colorHex: recipe.colorHex,
    }, bonus);
    onSaveExt({ ...ext, backpack: nextBackpack });
    setToast(`Crafted ${bonus}x ${recipe.name}!${bonus > 1 ? ' (VIP Double Batch!)' : ''}`);
  };

  const handleSellBackpackItem = async (item: ExtendedInventoryItem) => {
    const resale = Number((item.originalPrice * 0.9).toFixed(2));
    const nextBackpack = ext.backpack
      .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
      .filter((i) => i.quantity > 0);
    await onAwardWalletXp(resale, 5, `All-Sell Market (90%): Sold ${item.name}`);
    onSaveExt({ ...ext, backpack: nextBackpack });
    setToast(`Sold 1x ${item.name} for ${formatCurrency(resale)} (90% resale value).`);
  };

  const handleCastLine = async () => {
    if (fishToday >= fishLimit) {
      setToast(`Daily catch limit reached (${fishToday}/${fishLimit}). Resets at midnight IST!`);
      return;
    }
    const roll = Math.random();
    const caught =
      roll > 0.92
        ? WHARF_FISH_TABLE[4]
        : roll > 0.78
          ? WHARF_FISH_TABLE[3]
          : roll > 0.52
            ? WHARF_FISH_TABLE[2]
            : roll > 0.25
              ? WHARF_FISH_TABLE[1]
              : WHARF_FISH_TABLE[0];

    const nextBackpack = addItem(ext.backpack, {
      id: `fish_${caught.name.toLowerCase().replace(/\s+/g, '_')}`,
      name: caught.name,
      category: 'fish',
      originalPrice: caught.value,
      effect: `+${caught.bondBoost}% fish-eater dino bond`,
      colorHex: caught.colorHex,
    });
    const nextCount = fishToday + 1;
    onSaveExt({
      ...ext,
      backpack: nextBackpack,
      fishTodayCount: nextCount,
      lastFishDateKey: ist.dateKey,
    });
    await onAwardWalletXp(0, 15, `Caught ${caught.name} at Fisherman’s Wharf`);
    setLastCatch(`${caught.name} (${caught.rarity}) · Worth ${formatCurrency(caught.value)}!`);
  };

  const handleZoneTravelAndEvent = async (zone: (typeof PARK_ZONES)[number]) => {
    await onTravelLocation(zone.name);
    const chosen = zone.events[Math.floor(Math.random() * zone.events.length)];
    let cashDelta = 0;
    let xpDelta = 15;
    if (chosen.includes('+$14')) {
      cashDelta = isVip ? 28 : 14;
      xpDelta = 25;
    } else if (chosen.includes('+$8')) cashDelta = 8;
    else if (chosen.includes('+$7')) cashDelta = 7;
    else if (chosen.includes('+$6')) cashDelta = 6;
    else if (chosen.includes('+$5')) cashDelta = 5;
    else if (chosen.includes('-$4')) cashDelta = isVip ? -2 : -4;
    await onAwardWalletXp(cashDelta, xpDelta, `Park Event: ${zone.name}`);
    setZoneEventText(`${zone.name}: ${chosen}`);
    if (zone.shortcut === 'bank') onNavigateTab('bank');
    else if (zone.shortcut === 'qotd') onNavigateTab('qotd');
    else if (zone.shortcut === 'divisions') onNavigateTab('divisions');
    else if (zone.shortcut === 'bookstore' || zone.shortcut === 'bar') setSubTab('shops');
    else if (zone.shortcut === 'allsell') setSubTab('allsell');
    else if (zone.shortcut === 'wharf') setSubTab('wharf');
    else if (zone.shortcut === 'underground') setSubTab('underground');
  };

  const handleCreateBunkerTopic = async (e: FormEvent) => {
    e.preventDefault();
    const title = `Hurricane Warning Check-In — ${character.name}`;
    const body = rpBody.trim();
    if (!body) return;
    const istTimestamp = `${ist.dateLabel} · ${ist.timeLabel} IST`;
    const nextTopic: ForumTopicDoc = {
      id: `topic_${Date.now()}`,
      zoneId: 'bunker',
      zoneName: 'Emergency Bunker',
      title,
      body,
      authorCharId: character.id,
      authorName: character.name,
      authorAvatar: character.avatarUrl,
      authorRoleColor: character.primaryRoleColor || '#173F33',
      authorAcademicYear: character.academicYear,
      ridingMount: character.equippedDinoMount,
      signature: ext.signature,
      privacy: 'open',
      invitedCharIds: [],
      status: 'active',
      istTimestamp,
      isHurricaneBunker: true,
      createdAtMs: Date.now(),
      replies: [],
    };
    onSaveTopics([nextTopic, ...forumTopics]);
    await onAwardWalletXp(0, 70, `Emergency Bunker check-in: ${title}`);
    if (!ext.stormSurvivorEarned) {
      onSaveExt({
        ...ext,
        stormSurvivorEarned: true,
        backpack: addItem(ext.backpack, {
          id: 'badge_storm_survivor',
          name: 'Storm Survivor Badge',
          category: 'badge',
          originalPrice: 50,
          effect: 'Hurricane Warning Emergency Bunker participant',
          colorHex: '#1D4ED8',
        }),
      });
      setToast('Posted in Emergency Bunker (+70 XP) and earned the Storm Survivor Badge!');
    } else {
      setToast('Posted in Emergency Bunker (+70 XP)!');
    }
    setRpBody('');
  };

  const handleSendGift = async (e: FormEvent) => {
    e.preventDefault();
    const target = allCharacters.find((c) => c.id === giftToId);
    if (!target) return;
    const cash = Math.max(0, Number(giftCash) || 0);
    if (cash > character.wallet) {
      setToast('Insufficient wallet balance for this cash gift.');
      return;
    }
    const item = ext.backpack.find((i) => i.id === giftItemId);
    if (cash > 0) {
      await onAwardWalletXp(-cash, 5, `Gift sent to ${target.name}`);
    }
    if (item) {
      const nextBackpack = ext.backpack
        .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0);
      onSaveExt({ ...ext, backpack: nextBackpack });
    }
    onSaveTrades([
      {
        id: `trade_${Date.now()}`,
        fromCharId: character.id,
        fromName: character.name,
        toCharId: target.id,
        toName: target.name,
        itemName: item?.name,
        quantity: item ? 1 : undefined,
        cashAmount: cash,
        note: giftNote.trim() || 'Island trade / gift',
        createdAtMs: Date.now(),
      },
      ...trades,
    ]);
    setGiftCash('0');
    setGiftItemId('');
    setGiftNote('');
    setToast(`Sent gift to ${target.name}!`);
  };

  return (
    <div className="space-y-6">
      {/* Sub-Navigation */}
      <div className="flex overflow-x-auto gap-1.5 bg-[#0E3522] border border-[#1E5638] p-1.5 rounded-2xl">
        {[
          { id: 'hub', label: 'Park Directory Hub', icon: Compass },
          { id: 'stable', label: 'Stable & Daycare', icon: Heart },
          { id: 'underground', label: 'Underground Market (20)', icon: Egg },
          { id: 'shops', label: 'Shops & Kitchen', icon: ShoppingBag },
          { id: 'allsell', label: '90% All-Sell & Trade', icon: Store },
          { id: 'map', label: 'Park Map & RP', icon: MapPin },
          { id: 'wharf', label: 'Fisherman’s Wharf', icon: Anchor },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as SubTab)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                subTab === item.id ? 'bg-[#15472E] text-white shadow-xs' : 'text-slate-300 hover:text-white hover:bg-[#15472E]/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {toast ? (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline cursor-pointer">
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Park Directory Hub */}
      {subTab === 'hub' ? (
        <div className="space-y-6">
          <div className="bg-[#0E3522] border border-[#1E5638] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-slate-100">
            <div>
              <h1 className="font-display text-2xl font-bold">World of Jurassic Park — Park Directory Hub</h1>
              <p className="text-sm text-slate-300 mt-1">
                Explore all sectors, centers, jungles, and labs across Isla Veridian. Click <strong>Edit Photo</strong> on any card to add or change its section banner photo.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {WORLD_DIRECTORY_SECTIONS.map((sec) => {
              const photoUrl = hubPhotos[sec.id] || MEDIA_ASSETS.crest;
              return (
                <div key={sec.id} className="bg-[#0E3522] border border-[#1E5638] rounded-2xl overflow-hidden flex flex-col shadow-lg text-slate-100">
                  <div className="relative h-36 bg-[#0A2F1D]">
                    <ImageWithFallback
                      src={photoUrl}
                      alt={sec.title}
                      className="w-full h-full object-cover"
                      fallbackColor="#15472E"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0E3522] via-transparent to-black/30" />
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHubId(sec.id);
                        setEditHubPhotoUrl(hubPhotos[sec.id] || '');
                      }}
                      className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/60 hover:bg-black text-white text-[10px] font-semibold backdrop-blur cursor-pointer"
                    >
                      Edit Photo
                    </button>
                    <h2 className="absolute bottom-2 left-3 font-display font-bold text-lg text-white drop-shadow">
                      {sec.title}
                    </h2>
                  </div>

                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {sec.links.map((link) => (
                        <li key={link} className="flex items-center gap-2 hover:text-white transition-colors">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                          <span>{link}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        const matchingZone = PARK_ZONES.find((z) => z.name.toLowerCase().includes(sec.title.toLowerCase()) || sec.links.some((l) => z.name.toLowerCase().includes(l.toLowerCase())));
                        if (matchingZone) {
                          setSelectedZoneId(matchingZone.id);
                          setSubTab('map');
                        } else {
                          setSelectedZoneId(PARK_ZONES[0].id);
                          setSubTab('map');
                        }
                      }}
                      className="w-full mt-3 py-2 rounded-xl bg-[#15472E] hover:bg-[#1A5338] text-white text-xs font-semibold cursor-pointer"
                    >
                      Visit Section Board
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {editingHubId ? (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0E3522] border border-[#1E5638] rounded-3xl max-w-md w-full p-6 space-y-4 text-slate-100 shadow-2xl">
                <h3 className="font-display text-lg font-bold">Edit Section Photo Banner</h3>
                <p className="text-xs text-slate-300">Enter any image URL to customize this hub section's photo banner:</p>
                <input
                  type="url"
                  value={editHubPhotoUrl}
                  onChange={(e) => setEditHubPhotoUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#1E5638] bg-[#0A2F1D] text-slate-100 text-sm"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingHubId(null)}
                    className="px-4 py-2 rounded-xl bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveHubPhoto(editingHubId, editHubPhotoUrl);
                      setEditingHubId(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#15472E] hover:bg-[#1A5338] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Photo
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 1. Dinosaur Stable & Free Daycare */}
      {subTab === 'stable' ? (
        <div className="space-y-5">
          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#13201B]">
                Dinosaur Stable & Free Daycare
              </h1>
              <p className="text-sm text-[#52615A] mt-1">
                Active dinos need food once every 30 real days (Daycare pauses timers free & auto-returns after 3 days). Egg Exchange: <span className="font-mono font-semibold">{eggsSoldInWindow} / 5 sold</span> (rolling 21 days).
              </p>
            </div>
            {isVip && activeDinos.length > 0 ? (
              <button
                type="button"
                onClick={handleVipFeedPetAll}
                className="min-h-[44px] px-5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" /> Feed & Pet All (VIP)
              </button>
            ) : null}
          </div>

          {activeDinos.length === 0 ? (
            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-10 text-center space-y-3">
              <h2 className="font-display text-xl font-bold text-[#13201B]">Your stable is empty</h2>
              <p className="text-sm text-[#52615A] max-w-md mx-auto">
                Pass the Year 2 Dino Care + Training exams to earn a free Compsognathus + 4 Big Bags of Dino Food, or adopt any of the 20 species in the Underground Market.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('underground')}
                className="min-h-[44px] px-6 rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer"
              >
                Browse Underground Market
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeDinos.map((d) => {
                const daysSinceFed = Math.floor((Date.now() - d.lastFedAtMs) / 86400000);
                const isMounted = character.equippedDinoMount === `${d.name} (${d.speciesName})`;
                return (
                  <article key={d.id} className="bg-white border border-[#DFE3D9] rounded-2xl overflow-hidden flex flex-col">
                    <DinoArtCard speciesIdOrName={d.speciesId} className="w-full h-44" />
                    <div className="p-5 space-y-4 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-display text-xl font-bold text-[#13201B]">{d.name}</h2>
                          <p className="text-xs text-[#52615A]">
                            {d.speciesName} · {d.stage} · {d.inDaycare ? 'Safe Pause (Daycare)' : `Fed ${daysSinceFed}d ago`}
                          </p>
                        </div>
                        {d.rideable ? (
                          <button
                            type="button"
                            onClick={() => onEquipMount(isMounted ? '' : `${d.name} (${d.speciesName})`)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              isMounted ? 'bg-[#0F766E] text-white' : 'bg-[#ECEEE7] text-[#13201B]'
                            }`}
                          >
                            {isMounted ? 'Riding' : 'Ride Mount'}
                          </button>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                        {[
                          { label: 'Hunger', val: d.hunger, color: '#15803D' },
                          { label: 'Happiness', val: d.happiness, color: '#D97706' },
                          { label: 'Health', val: d.health, color: '#0284C7' },
                          { label: 'Bond', val: d.bond, color: '#6D28D9' },
                        ].map((bar) => (
                          <div key={bar.label} className="space-y-1">
                            <div className="flex justify-between font-mono tabular-nums">
                              <span>{bar.label}</span>
                              <span>{bar.val}%</span>
                            </div>
                            <div className="h-1.5 bg-[#ECEEE7] rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${bar.val}%`, backgroundColor: bar.color }} />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2 mt-auto pt-2 border-t border-[#ECEEE7]">
                        <button type="button" onClick={() => handleDinoAction(d.id, 'feed')} className="px-3 py-2 rounded-lg bg-[#173F33] text-white text-xs font-semibold cursor-pointer">Feed</button>
                        <button type="button" onClick={() => handleDinoAction(d.id, 'fish_feed')} className="px-3 py-2 rounded-lg bg-[#0369A1] text-white text-xs font-semibold cursor-pointer">Feed Fish</button>
                        <button type="button" onClick={() => handleDinoAction(d.id, 'train')} className="px-3 py-2 rounded-lg bg-[#ECEEE7] text-xs font-semibold cursor-pointer">Train</button>
                        <button type="button" onClick={() => handleDinoAction(d.id, 'pet')} className="px-3 py-2 rounded-lg bg-[#ECEEE7] text-xs font-semibold cursor-pointer">Pet/Cuddle</button>
                        <button type="button" onClick={() => handleDinoAction(d.id, 'heal')} className="px-3 py-2 rounded-lg bg-[#ECEEE7] text-xs font-semibold cursor-pointer">Heal</button>
                        <button type="button" onClick={() => handleDinoAction(d.id, 'daycare')} className="px-3 py-2 rounded-lg border border-[#0F766E] text-[#0F766E] text-xs font-semibold cursor-pointer">
                          {d.inDaycare ? 'Check Out' : 'Free Daycare'}
                        </button>
                        <button type="button" onClick={() => handleDinoAction(d.id, 'lay_egg')} className="px-3 py-2 rounded-lg bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D] text-xs font-semibold cursor-pointer">
                          Lay Egg ({d.viableEggs})
                        </button>
                        {d.viableEggs > 0 ? (
                          <>
                            <button type="button" onClick={() => handleDinoAction(d.id, 'hatch')} className="px-3 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold cursor-pointer">Incubate</button>
                            <button type="button" onClick={() => handleDinoAction(d.id, 'sell_egg')} className="px-3 py-2 rounded-lg bg-[#D97706] text-white text-xs font-semibold cursor-pointer">Sell Egg</button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* 2. Underground Market (20 Species) */}
      {subTab === 'underground' ? (
        <div className="space-y-5">
          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#13201B]">The Underground Market</h1>
              <p className="text-sm text-[#52615A] mt-1">
                Hidden docks exchange featuring all 20 buyable species. Wallet: <span className="font-mono font-semibold text-[#13201B]">{formatCurrency(character.wallet)}</span>
              </p>
            </div>
            <span className="text-xs font-mono text-[#52615A]">
              Egg Cap: {eggsSoldInWindow} / 5 sold (21 days)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DINO_SPECIES.map((s) => (
              <article key={s.id} className="bg-white border border-[#DFE3D9] rounded-2xl overflow-hidden flex flex-col">
                <DinoArtCard speciesIdOrName={s.id} className="w-full h-36" />
                <div className="p-4 flex-1 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display font-bold text-[#13201B] text-base">{s.name}</h2>
                    <span className="font-mono text-sm font-bold text-[#173F33] tabular-nums">
                      {formatCurrency(s.price)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#52615A]">
                    {s.diet} {s.rideable ? '· Rideable' : ''} · Egg {formatCurrency(s.eggValue)}
                  </div>
                  <p className="text-xs text-[#52615A] leading-relaxed flex-1">{s.summary}</p>
                  {isVip ? (
                    <input
                      value={customBuyNames[s.id] || ''}
                      onChange={(e) => setCustomBuyNames({ ...customBuyNames, [s.id]: e.target.value })}
                      placeholder="Custom name (VIP perk)"
                      className="min-h-[34px] px-2.5 rounded-lg border border-[#DFE3D9] bg-[#F5F6F2] text-xs"
                    />
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleBuyDino(s.id)}
                    className="min-h-[40px] w-full rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-xs font-semibold cursor-pointer"
                  >
                    Adopt {s.name}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {/* 3. Shops & Kitchen Crafting */}
      {subTab === 'shops' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Amber & Ash Bar */}
            <section className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#13201B]">Amber & Ash Bar (Boardwalk)</h2>
              <div className="divide-y divide-[#ECEEE7]">
                {BOARDWALK_BAR_ITEMS.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm text-[#13201B]">{item.name}</div>
                      <div className="text-xs text-[#52615A]">{item.effect}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBuyItem(item)}
                      className="min-h-[38px] px-4 rounded-lg bg-[#173F33] text-white text-xs font-mono font-semibold cursor-pointer shrink-0"
                    >
                      ${item.price}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Site B Smuggler's Cove & Supplies */}
            <section className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#13201B]">Site B Smuggler’s Cove & Supplies</h2>
              <div className="divide-y divide-[#ECEEE7]">
                {[...SUPPLY_ITEMS, ...BLACK_MARKET_ITEMS].map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm text-[#13201B]">{item.name}</div>
                      <div className="text-xs text-[#52615A]">{item.effect}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBuyItem(item)}
                      className="min-h-[38px] px-4 rounded-lg bg-[#B45309] text-white text-xs font-mono font-semibold cursor-pointer shrink-0"
                    >
                      ${item.price}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Kitchen Crafting */}
          <section className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5 text-[#173F33]" />
              Kitchen & Crafting Tab {isVip ? '(VIP: +25% Success & Double Chance)' : ''}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {KITCHEN_RECIPES.map((r) => (
                <div key={r.id} className="border border-[#DFE3D9] rounded-xl p-4 space-y-2.5">
                  <div className="font-semibold text-sm text-[#13201B]">{r.name}</div>
                  <p className="text-xs text-[#52615A]">{r.effect}</p>
                  <div className="text-xs font-mono text-[#52615A]">Cost ${r.cost} · Value ${r.sellValue}</div>
                  <button
                    type="button"
                    onClick={() => handleCookRecipe(r)}
                    className="min-h-[38px] w-full rounded-lg bg-[#173F33] text-white text-xs font-semibold cursor-pointer"
                  >
                    Craft Recipe
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Park Bookstore ($15 Textbooks) */}
          <section className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#13201B]">Park Bookstore & Academy Shop ($15 Textbooks)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto pr-1">
              {ACADEMY_COURSES.map((c) => {
                const owned = ext.ownedTextbookIds.includes(c.id);
                return (
                  <div key={c.id} className="border border-[#ECEEE7] rounded-xl p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#13201B] truncate">{c.textbookName}</div>
                      <div className="text-[11px] text-[#52615A] truncate">{c.code} · {c.title}</div>
                    </div>
                    {owned ? (
                      <span className="text-xs font-semibold text-[#15803D] shrink-0">Owned</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleBuyItem({
                            id: `book_${c.id}`,
                            name: c.textbookName,
                            price: 15,
                            category: 'textbook',
                            effect: `+10% Exam bonus for ${c.code}`,
                            colorHex: '#6D28D9',
                            courseId: c.id,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-mono font-semibold shrink-0 cursor-pointer"
                      >
                        $15
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}

      {/* 4. 90% All-Sell Market & Trading/Gifting */}
      {subTab === 'allsell' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#13201B]">All-Sell Market (90% Resale Rule)</h1>
            <p className="text-sm text-[#52615A]">
              Sell backpack items, caught fish, homemade food/drinks, and Raptor Claws for 90% of their original purchase price.
            </p>
            <div className="divide-y divide-[#ECEEE7]">
              {ext.backpack.length === 0 ? (
                <p className="text-sm text-[#52615A] py-4">Nothing to sell in your backpack right now.</p>
              ) : (
                ext.backpack.map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#13201B]">{item.name} (x{item.quantity})</div>
                      <div className="text-xs text-[#52615A] capitalize">{item.category} · Orig {formatCurrency(item.originalPrice)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSellBackpackItem(item)}
                      className="min-h-[38px] px-4 rounded-lg bg-[#D97706] text-white text-xs font-mono font-semibold cursor-pointer"
                    >
                      Sell for {formatCurrency(item.originalPrice * 0.9)}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4 h-fit">
            <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#173F33]" /> Gift / Trade Items & Cash
            </h2>
            <form onSubmit={handleSendGift} className="space-y-3">
              <select
                required
                value={giftToId}
                onChange={(e) => setGiftToId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
              >
                <option value="">Recipient character...</option>
                {allCharacters.filter((c) => c.id !== character.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={giftItemId}
                onChange={(e) => setGiftItemId(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
              >
                <option value="">Optional item from backpack...</option>
                {ext.backpack.map((i) => (
                  <option key={i.id} value={i.id}>{i.name} (x{i.quantity})</option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                value={giftCash}
                onChange={(e) => setGiftCash(e.target.value)}
                placeholder="Cash amount ($)"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] font-mono text-sm"
              />
              <input
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                placeholder="Gift note..."
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
              />
              <button type="submit" disabled={!giftToId} className="w-full min-h-[44px] rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer disabled:opacity-50">
                Send Gift
              </button>
            </form>

            {trades.length > 0 ? (
              <div className="pt-3 border-t border-[#ECEEE7] space-y-2 max-h-48 overflow-y-auto">
                <h3 className="text-xs font-semibold text-[#52615A]">Recent Trade Log</h3>
                {trades.slice(0, 6).map((t) => (
                  <div key={t.id} className="text-xs text-[#3B4B44]">
                    <strong>{t.fromName}</strong> → <strong>{t.toName}</strong>: {t.itemName ? `1x ${t.itemName}` : ''} {t.cashAmount > 0 ? formatCurrency(t.cashAmount) : ''}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* 5. Expanded Park Map & Per-Destination Roleplay Topics Boards */}
      {subTab === 'map' ? (
        selectedZoneId ? (
          <LocationRoleplayBoard
            zone={allZones.find((z) => z.id === selectedZoneId) || PARK_ZONES[0]}
            allZones={allZones}
            character={character}
            allCharacters={allCharacters}
            ext={ext}
            isAdmin={isAdmin}
            ist={ist}
            forumTopics={forumTopics}
            locationChats={locationChats}
            initialSubView={jumpTarget?.zoneId === selectedZoneId ? jumpTarget.view : 'topics'}
            initialTopicId={jumpTarget?.zoneId === selectedZoneId ? jumpTarget.topicId || null : null}
            highlightMessageId={jumpTarget?.zoneId === selectedZoneId ? jumpTarget.messageId || null : null}
            zoneEventText={zoneEventText}
            onClearJump={onClearJump}
            onBackToMap={() => setSelectedZoneId(null)}
            onSelectZone={(zId) => setSelectedZoneId(zId)}
            onRollEvent={handleZoneTravelAndEvent}
            onSaveTopics={onSaveTopics}
            onSaveLocationChats={onSaveLocationChats}
            onSaveExt={onSaveExt}
            onAwardWalletXp={onAwardWalletXp}
            onSendMentions={(p) => onSendMentions(p)}
          />
        ) : (
          <div className="space-y-6">
            {weather.id === 'hurricane' ? (
              <div className="bg-red-50 border border-red-300 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#B91C1C] font-display font-bold text-lg">
                    <ShieldAlert className="w-5 h-5" />
                    Hurricane Warning — Emergency Bunker Thread Open!
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedZoneId('bunker')}
                    className="px-3.5 py-1.5 rounded-lg bg-white border border-red-200 text-[#B91C1C] text-xs font-semibold cursor-pointer"
                  >
                    Open Bunker Board
                  </button>
                </div>
                <p className="text-sm text-red-900">
                  Post inside the Emergency Bunker below to earn +70 XP and the Storm Survivor badge.
                </p>
                <form onSubmit={handleCreateBunkerTopic} className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={rpBody}
                    onChange={(e) => setRpBody(e.target.value)}
                    placeholder={`Check in from the bunker as ${character.name}...`}
                    className="flex-1 min-h-[44px] px-4 rounded-xl border border-red-200 bg-white text-sm"
                  />
                  <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer">
                    Post Check-In
                  </button>
                </form>
              </div>
            ) : null}

            {zoneEventText ? (
              <div className="bg-[#FFFBEB] border border-[#FCD34D] text-[#78350F] rounded-2xl px-5 py-3.5 text-sm">
                <strong>Solo Park Event:</strong> {zoneEventText}
              </div>
            ) : null}

            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#13201B]">
                  Isla Veridian Park Map & Roleplay Topics
                </h1>
                <p className="text-sm text-[#52615A] mt-0.5">
                  Select a destination below to travel instantly, or browse dedicated <strong>Roleplay Topics</strong> and live Location Chat.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={selectedZoneId || ''}
                  onChange={(e) => {
                    const zId = e.target.value;
                    setSelectedZoneId(zId);
                    const z = allZones.find((item) => item.id === zId);
                    if (z) void onTravelLocation(z.name);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm font-medium text-[#13201B] cursor-pointer"
                >
                  <option value="">Travel to location...</option>
                  {allZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      📍 {z.name} ({z.group})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {allZones.map((zone) => {
                const topicCount = forumTopics.filter((t) => t.zoneId === zone.id).length;
                const chatCount = (locationChats[zone.id] || []).length;
                return (
                  <div key={zone.id} className="bg-white border border-[#DFE3D9] rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#52615A]">
                        <span>{zone.group}</span>
                        <span className="font-mono text-[#173F33]">{topicCount} topics · {chatCount} chat</span>
                      </div>
                      <h2 className="font-display font-bold text-[#13201B] text-base flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#173F33] shrink-0" />
                        {zone.name}
                      </h2>
                      <p className="text-xs text-[#52615A] leading-relaxed">{zone.description}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void onTravelLocation(zone.name);
                          setSelectedZoneId(zone.id);
                        }}
                        className="flex-1 min-h-[40px] rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" /> Topics & Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => handleZoneTravelAndEvent(zone)}
                        className="min-h-[40px] px-3 rounded-xl bg-[#ECEEE7] hover:bg-[#DFE3D9] text-xs font-semibold transition-colors cursor-pointer"
                        title="Roll solo park event"
                      >
                        Event
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : null}

      {/* 6. Fisherman's Wharf Daily Mini-Game */}
      {subTab === 'wharf' ? (
        <div className="space-y-6">
          <div className="relative rounded-3xl overflow-hidden border border-[#DFE3D9] min-h-[260px] flex items-end">
            <ImageWithFallback
              src={GENERATED_DINO_IMAGES.wharf}
              alt="Fisherman's Wharf at Isla Veridian"
              className="absolute inset-0 w-full h-full object-cover"
              fallbackColor="#0369A1"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#082436]/92 via-[#082436]/50 to-transparent" />
            <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
              <div>
                <p className="text-xs text-[#FCD34D] font-medium mb-1">Coastal Sector · Daily Mini-Game</p>
                <h1 className="font-display text-3xl font-bold flex items-center gap-2.5">
                  <Fish className="w-7 h-7" /> Fisherman’s Wharf
                </h1>
                <p className="text-sm text-white/85 mt-1">
                  Catch Tuna, Snapper, Mahi-Mahi, or rare deep-sea fish to sell or feed to piscivore dinosaurs.
                </p>
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="font-mono text-sm">
                  {fishToday} / {fishLimit} catches today {isVip ? '(VIP +2 bonus)' : ''}
                </span>
                <button
                  type="button"
                  onClick={handleCastLine}
                  disabled={fishToday >= fishLimit}
                  className="min-h-[50px] px-7 rounded-2xl bg-[#D97706] hover:bg-[#B45309] disabled:bg-white/25 text-white font-semibold text-base cursor-pointer"
                >
                  {fishToday >= fishLimit ? 'Resets Midnight IST' : 'Cast Line'}
                </button>
              </div>
            </div>
          </div>

          {lastCatch ? (
            <div className="bg-[#EFF6FF] border border-[#93C5FD] text-[#1E3A8A] rounded-2xl p-5 text-base font-semibold">
              Latest Catch: {lastCatch}
            </div>
          ) : null}

          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#13201B]">Catch Table & Wharf Market Values</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {WHARF_FISH_TABLE.map((f) => (
                <div key={f.name} className="border border-[#ECEEE7] rounded-xl p-3.5 space-y-1">
                  <div className="font-semibold text-sm" style={{ color: f.colorHex }}>{f.name}</div>
                  <div className="text-xs text-[#52615A]">{f.rarity}</div>
                  <div className="font-mono text-xs font-semibold text-[#13201B]">{formatCurrency(f.value)} · +{f.bondBoost}% bond</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
