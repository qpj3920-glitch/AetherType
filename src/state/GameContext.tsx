import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api, ApiError } from '../lib/api';
import { useAuth } from './AuthContext';
import { clampInt, levelInfo } from '../lib/format';
import {
  advanceQuestProgress,
  questById,
  questProgressValue,
  QUEST_DEFINITIONS,
} from '../lib/quests';
import { getRank, type RankInfo } from '../lib/rank';
import { marketStockKey, marketWindow, pruneMarketSold, soldCount } from '../lib/marketRotation';
import {
  clearProfile,
  getSaveOwner,
  setSaveOwner,
  createProfile,
  loadProfile,
  normalizeDaily,
  persistProfile,
  SAVE_KEY,
  sanitizeProfile,
  SFX_IDS,
  VFX_IDS,
} from '../lib/save';
import { applyBoostToExp, BOOST_MAP, canBuyBoost, purchaseBoost } from '../lib/boosts';
import { SHOP_ITEM_MAP } from '../lib/shop';
import { GACHA_SINGLE_COST, GACHA_TEN_COST, rollGacha, type GachaDraw } from '../lib/gacha';
import type {
  BattleResult,
  ClassType,
  EquippedSkins,
  LanguageMode,
  PlayerProfile,
  ShopCategory,
} from '../types';

export interface ActionResult {
  ok: boolean;
  error?: string;
  /** True when the request was ignored on purpose (e.g. a double click) and needs no message. */
  silent?: boolean;
}

export interface BattleReport {
  result: BattleResult;
  rpBefore: number;
  rpAfter: number;
  rankBefore: RankInfo;
  rankAfter: RankInfo;
  levelBefore: number;
  levelAfter: number;
  /** Extra EXP granted by an active boost this battle (0 when none). */
  expBonus?: number;
  boostMultiplier?: number;
  questUpdates: Array<{
    questId: string;
    nameTH: string;
    before: number;
    after: number;
    target: number;
    completedNow: boolean;
  }>;
}

interface GameState {
  profile: PlayerProfile | null;
  lastReport: BattleReport | null;
  storageError: boolean;
}

type EquipSlot = keyof EquippedSkins;

type Action =
  | { type: 'CREATE'; ign: string; classType: ClassType; avatarId: string }
  | { type: 'HYDRATE'; profile: PlayerProfile }
  | { type: 'SET_LEAGUE'; league: LanguageMode }
  | { type: 'SET_CLASS'; classType: ClassType }
  | { type: 'EQUIP'; slot: EquipSlot; value: string }
  | { type: 'BUY'; itemId: string; window: number; stock: number }
  | { type: 'BUY_BOOST'; itemId: string; now: number }
  | { type: 'APPLY_BATTLE'; result: BattleResult }
  | { type: 'CLAIM_QUEST'; questId: string }
  | { type: 'GACHA'; itemIds: string[]; refunds: number; cost: number }
  | { type: 'IMPORT'; profile: PlayerProfile }
  | { type: 'RESET' }
  | { type: 'DISMISS_REPORT' }
  | { type: 'STORAGE_ERROR' };

const SLOT_CATEGORY: Record<Exclude<EquipSlot, 'vfxSkinId' | 'sfxSkinId'>, ShopCategory> = {
  avatarId: 'AVATAR',
  frameId: 'FRAME',
  bannerId: 'BANNER',
  titleId: 'TITLE',
};

const VFX_VALUES = VFX_IDS;
const SFX_VALUES = SFX_IDS;

function initialState(): GameState {
  return { profile: loadProfile(), lastReport: null, storageError: false };
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `b-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function withFreshDaily(profile: PlayerProfile): PlayerProfile {
  const daily = normalizeDaily(profile.daily);
  if (daily === profile.daily) return profile;
  return { ...profile, daily };
}

function normalizeResult(raw: BattleResult, fallbackLeague: LanguageMode): BattleResult {
  const mistakes: Record<string, number> = {};
  let count = 0;
  for (const [char, value] of Object.entries(raw.mistakeChars ?? {})) {
    const safe = clampInt(value, 1, 99, 0);
    if (safe > 0 && char.length > 0 && char.length <= 4 && count < 30) {
      mistakes[char] = safe;
      count += 1;
    }
  }
  return {
    isWin: raw.isWin === true,
    language: raw.language === 'TH' || raw.language === 'EN' ? raw.language : fallbackLeague,
    classUsed: raw.classUsed === 'MAGE' || raw.classUsed === 'TAOIST' ? raw.classUsed : 'SWORD',
    wavesCleared: clampInt(raw.wavesCleared, 0, 30, 0),
    wpm: clampInt(raw.wpm, 0, 300, 0),
    accuracy: Math.min(100, Math.max(0, Number.isFinite(raw.accuracy) ? raw.accuracy : 0)),
    maxCombo: clampInt(raw.maxCombo, 0, 999, 0),
    bossesDefeated: clampInt(raw.bossesDefeated, 0, 20, 0),
    mistakeChars: mistakes,
    earnedStones: clampInt(raw.earnedStones, 0, 50000, 0),
    earnedRP: clampInt(raw.earnedRP, -200, 300, 0),
  };
}

function mergeMistakes(
  current: Record<string, number>,
  incoming: Record<string, number>,
): Record<string, number> {
  const merged: Record<string, number> = { ...current };
  for (const [char, count] of Object.entries(incoming)) {
    merged[char] = clampInt((merged[char] ?? 0) + count, 0, 9999, 0);
  }
  return merged;
}

function applyBattle(
  state: GameState,
  rawResult: BattleResult,
): GameState {
  const profile = state.profile;
  if (!profile) return state;
  const base = withFreshDaily(profile);
  const result = normalizeResult(rawResult, base.league);
  const league = result.language;
  const stats = base.stats[league];
  const rpBefore = stats.rp;
  const rpAfter = clampInt(stats.rp + result.earnedRP, 0, 99999, stats.rp);

  const nextStats = {
    ...stats,
    rp: rpAfter,
    peakRp: Math.max(stats.peakRp, rpAfter),
    peakWpm: Math.max(stats.peakWpm, result.wpm),
    wpmSum: clampInt(stats.wpmSum + result.wpm, 0, 4000000, stats.wpmSum),
    accuracySum: stats.accuracySum + result.accuracy,
    games: stats.games + 1,
    wins: stats.wins + (result.isWin ? 1 : 0),
    bossesDefeated: stats.bossesDefeated + result.bossesDefeated,
    peakCombo: Math.max(stats.peakCombo, result.maxCombo),
    mistakes: mergeMistakes(stats.mistakes, result.mistakeChars),
  };

  const progressBefore = base.daily.progress;
  const progressAfter = advanceQuestProgress(progressBefore, result);
  const questUpdates = QUEST_DEFINITIONS.map((quest) => {
    const before = questProgressValue(progressBefore, quest.id);
    const after = questProgressValue(progressAfter, quest.id);
    return {
      questId: quest.id,
      nameTH: quest.nameTH,
      before,
      after,
      target: quest.target,
      completedNow: before < quest.target && after >= quest.target,
    };
  });

  const expBefore = base.exp;
  const baseExpGain = 45 + result.wavesCleared * 8 + result.bossesDefeated * 20;
  const boosted = applyBoostToExp(baseExpGain, base.boosts);
  const expAfter = expBefore + boosted.exp;
  const levelBefore = levelInfo(expBefore).level;
  const levelAfter = levelInfo(expAfter).level;

  const historyEntry = {
    id: createId(),
    at: new Date().toISOString(),
    language: league,
    classUsed: result.classUsed,
    isWin: result.isWin,
    wpm: result.wpm,
    accuracy: result.accuracy,
    maxCombo: result.maxCombo,
    bossesDefeated: result.bossesDefeated,
    wavesCleared: result.wavesCleared,
    earnedStones: result.earnedStones,
    earnedRP: result.earnedRP,
    rpBefore,
    rpAfter,
  };

  return {
    ...state,
    profile: {
      ...base,
      league,
      exp: expAfter,
      boosts: boosted.boosts,
      currencies: {
        ...base.currencies,
        spiritStones: clampInt(base.currencies.spiritStones + result.earnedStones, 0, 9999999, 0),
      },
      stats: { ...base.stats, [league]: nextStats },
      daily: { ...base.daily, progress: progressAfter },
      history: [historyEntry, ...base.history].slice(0, 12),
    },
    lastReport: {
      result,
      rpBefore,
      rpAfter,
      rankBefore: getRank(rpBefore),
      rankAfter: getRank(rpAfter),
      levelBefore,
      levelAfter,
      expBonus: boosted.bonus,
      boostMultiplier: boosted.multiplier,
      questUpdates,
    },
  };
}

function equipValue(profile: PlayerProfile, slot: EquipSlot, value: string): PlayerProfile | null {
  if (slot === 'vfxSkinId' || slot === 'sfxSkinId') {
    const allowed = slot === 'vfxSkinId' ? VFX_VALUES : SFX_VALUES;
    if (!(allowed as string[]).includes(value)) return null;
    if (value !== 'DEFAULT' && !profile.owned.includes(value)) return null;
    return { ...profile, equipped: { ...profile.equipped, [slot]: value } };
  }
  const item = SHOP_ITEM_MAP[value];
  if (!item || item.category !== SLOT_CATEGORY[slot]) return null;
  if (!profile.owned.includes(value)) return null;
  return { ...profile, equipped: { ...profile.equipped, [slot]: value } };
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'CREATE': {
      const profile = createProfile(action.ign, action.classType, action.avatarId);
      return { profile, lastReport: null, storageError: false };
    }
    case 'HYDRATE': {
      return { profile: action.profile, lastReport: null, storageError: false };
    }
    case 'SET_LEAGUE': {
      if (!state.profile) return state;
      return { ...state, profile: withFreshDaily({ ...state.profile, league: action.league }) };
    }
    case 'SET_CLASS': {
      if (!state.profile) return state;
      return { ...state, profile: withFreshDaily({ ...state.profile, classType: action.classType }) };
    }
    case 'EQUIP': {
      if (!state.profile) return state;
      const next = equipValue(state.profile, action.slot, action.value);
      if (!next) return state;
      return { ...state, profile: withFreshDaily(next) };
    }
    case 'BUY': {
      if (!state.profile) return state;
      const item = SHOP_ITEM_MAP[action.itemId];
      if (!item || item.price <= 0) return state;
      const profile = withFreshDaily(state.profile);
      if (profile.owned.includes(item.id)) return state;
      const balance =
        item.currency === 'JADE' ? profile.currencies.imperialJade : profile.currencies.spiritStones;
      if (balance < item.price) return state;
      const sold = soldCount(profile.marketSold, action.window, item.id);
      if (sold >= action.stock) return state;
      return {
        ...state,
        profile: {
          ...profile,
          owned: [...profile.owned, item.id],
          marketSold: {
            ...pruneMarketSold(profile.marketSold, action.window),
            [marketStockKey(action.window, item.id)]: sold + 1,
          },
          currencies:
            item.currency === 'JADE'
              ? { ...profile.currencies, imperialJade: profile.currencies.imperialJade - item.price }
              : { ...profile.currencies, spiritStones: profile.currencies.spiritStones - item.price },
        },
      };
    }
    case 'BUY_BOOST': {
      if (!state.profile) return state;
      const item = BOOST_MAP[action.itemId];
      if (!item) return state;
      const next = purchaseBoost(withFreshDaily(state.profile), item, action.now);
      return next ? { ...state, profile: next } : state;
    }
    case 'GACHA': {
      if (!state.profile) return state;
      const profile = withFreshDaily(state.profile);
      if (profile.currencies.spiritStones < action.cost) return state;
      const owned = [...profile.owned];
      for (const id of action.itemIds) {
        if (!owned.includes(id)) owned.push(id);
      }
      return {
        ...state,
        profile: {
          ...profile,
          owned,
          currencies: {
            ...profile.currencies,
            spiritStones: profile.currencies.spiritStones - action.cost + action.refunds,
          },
        },
      };
    }
    case 'APPLY_BATTLE':
      return applyBattle(state, action.result);
    case 'CLAIM_QUEST': {
      if (!state.profile) return state;
      const profile = withFreshDaily(state.profile);
      const quest = questById(action.questId);
      if (!quest || profile.daily.claimed.includes(quest.id)) return state;
      if (questProgressValue(profile.daily.progress, quest.id) < quest.target) return state;
      return {
        ...state,
        profile: {
          ...profile,
          currencies: {
            spiritStones: clampInt(
              profile.currencies.spiritStones + quest.rewardStones,
              0,
              9999999,
              0,
            ),
            imperialJade: clampInt(
              profile.currencies.imperialJade + quest.rewardJade,
              0,
              9999999,
              0,
            ),
          },
          daily: { ...profile.daily, claimed: [...profile.daily.claimed, quest.id] },
        },
      };
    }
    case 'IMPORT': {
      return { profile: action.profile, lastReport: null, storageError: false };
    }
    case 'RESET':
      clearProfile();
      return { profile: null, lastReport: null, storageError: false };
    case 'DISMISS_REPORT':
      return { ...state, lastReport: null };
    case 'STORAGE_ERROR':
      return { ...state, storageError: true };
    default:
      return state;
  }
}

interface GameApi {
  profile: PlayerProfile | null;
  lastReport: BattleReport | null;
  storageError: boolean;
  createCharacter: (ign: string, classType: ClassType, avatarId: string) => void;
  setLeague: (league: LanguageMode) => void;
  setClass: (classType: ClassType) => void;
  equip: (slot: EquipSlot, value: string) => ActionResult;
  buy: (itemId: string, stock?: number) => ActionResult;
  buyBoost: (itemId: string) => ActionResult;
  pullGacha: (count: 1 | 10) => ActionResult & { draws?: GachaDraw[] };
  applyBattle: (result: BattleResult) => void;
  claimQuest: (questId: string) => ActionResult;
  importProfile: (profile: PlayerProfile) => void;
  resetProgress: () => void;
  dismissReport: () => void;
  syncFromCloud: () => Promise<void>;
  guestImport: GuestImportOffer | null;
  resolveGuestImport: (choice: 'import' | 'account') => void;
}

// A save made while playing as a guest can be carried into the account, but only after the
// player says so — otherwise one person's local progress would silently land in another's account.
export interface GuestImportOffer {
  guest: PlayerProfile;
  remote: PlayerProfile | null;
}

const GameContext = createContext<GameApi | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const { status: authStatus, user, playMode, refresh: refreshAuth } = useAuth();
  const [cloudReady, setCloudReady] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [pushTick, setPushTick] = useState(0);
  const [guestImport, setGuestImport] = useState<GuestImportOffer | null>(null);
  const guestImportRef = useRef<GuestImportOffer | null>(null);
  guestImportRef.current = guestImport;
  const profileRef = useRef(state.profile);
  profileRef.current = state.profile;
  // Local changes that are not on the server yet must never be replaced by an older remote save.
  const unsavedRef = useRef(false);

  useEffect(() => {
    if (!state.profile) return;
    unsavedRef.current = true;
    const saved = persistProfile(state.profile);
    if (!saved && !state.storageError) dispatch({ type: 'STORAGE_ERROR' });
  }, [state.profile, state.storageError]);

  const syncedAtRef = useRef<string | null>(null);
  const latestProfileRef = useRef<PlayerProfile | null>(state.profile);
  latestProfileRef.current = state.profile;
  // True while a local change has not been confirmed by the server yet.
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (authStatus !== 'online') {
      // Offline: keep whatever is cached locally, just stop syncing.
      setCloudReady(false);
      syncedAtRef.current = null;
      return;
    }
    if (!user) {
      setCloudReady(false);
      syncedAtRef.current = null;
      setGuestImport(null);
      // Guest play: the save stays on this device and is never claimed by an account.
      if (playMode === 'guest') return;
      // Signed out: the cached save belongs to the account that just left, so it must not
      // follow the next person who signs in on this browser.
      if (getSaveOwner()) {
        setSaveOwner(null);
        dispatch({ type: 'RESET' });
      }
      return;
    }
    let cancelled = false;
    setCloudReady(false);
    void (async () => {
      try {
        const remote = await api.getSave();
        if (cancelled) return;
        syncedAtRef.current = remote.updatedAt;
        const remoteProfile = remote.save ? sanitizeProfile(remote.save) : null;
        const owner = getSaveOwner();
        if (owner === user.id) {
          // This browser already belongs to this account: the cloud copy always wins.
          if (remoteProfile) {
            dispatch({ type: 'HYDRATE', profile: remoteProfile });
          } else if (state.profile) {
            const pushed = await api.putSave(state.profile, null);
            if (cancelled) return;
            syncedAtRef.current = pushed.updatedAt;
          }
        } else if (owner) {
          // Another account's save is cached here: never upload it into this account.
          if (remoteProfile) dispatch({ type: 'HYDRATE', profile: remoteProfile });
          else dispatch({ type: 'RESET' });
          setSaveOwner(user.id);
        } else if (state.profile) {
          // An unclaimed save means guest play. Ask before moving it into the account.
          if (cancelled) return;
          setGuestImport({ guest: state.profile, remote: remoteProfile });
          return;
        } else if (remoteProfile) {
          dispatch({ type: 'HYDRATE', profile: remoteProfile });
        }
        setSaveOwner(user.id);
        if (!cancelled) setCloudReady(true);
      } catch (error) {
        if (cancelled) return;
        setCloudReady(false);
        // Network / server hiccup: try again instead of silently never syncing.
        if (!(error instanceof ApiError) || error.status >= 500) {
          window.setTimeout(() => setRetryTick((tick) => tick + 1), 5000);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authStatus, user?.id, playMode, retryTick]);

  useEffect(() => {
    const profile = state.profile;
    if (!cloudReady || !user || !profile) return;
    // Never upload a profile that is cached for a different account.
    if (getSaveOwner() !== user.id) return;
    dirtyRef.current = true;
    const timer = window.setTimeout(() => {
      api
        .putSave(profile, syncedAtRef.current)
        .then((result) => {
          if (result.updatedAt) syncedAtRef.current = result.updatedAt;
          if (profileRef.current === profile) unsavedRef.current = false;
          if (latestProfileRef.current === profile) dirtyRef.current = false;
          // An admin changed this save since we last synced: take their version instead of overwriting it.
          const adminProfile = result.conflict ? sanitizeProfile(result.conflict) : null;
          if (adminProfile) dispatch({ type: 'HYDRATE', profile: adminProfile });
        })
        .catch((error) => {
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
            setCloudReady(false);
            void refreshAuth();
          } else {
            // Transient failure: keep the local change and push it again shortly
            // (cloud stays "ready" so the newer remote save is not pulled over unsent progress).
            window.setTimeout(() => setPushTick((tick) => tick + 1), 5000);
          }
        });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [state.profile, cloudReady, user, refreshAuth, pushTick]);

  // Closing the tab inside the 1.2 s push delay would otherwise drop the last purchase or battle.
  useEffect(() => {
    if (!cloudReady || !user) return;
    const flush = () => {
      const profile = latestProfileRef.current;
      if (!dirtyRef.current || !profile || getSaveOwner() !== user.id) return;
      api.flushSave(profile, syncedAtRef.current);
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [cloudReady, user]);

  // Pick up changes made elsewhere (admin gifts and edits) without needing a re-login.
  useEffect(() => {
    if (!cloudReady || !user) return;
    const check = async () => {
      if (document.hidden) return;
      if (unsavedRef.current) return;
      // Never replace the local save while a change of ours (a purchase, a battle) is still on its way up.
      if (dirtyRef.current) return;
      try {
        const meta = await api.saveMeta();
        const known = syncedAtRef.current;
        if (!meta.updatedAt || !known || Date.parse(meta.updatedAt) <= Date.parse(known)) return;
        const remote = await api.getSave();
        const remoteProfile = remote.save ? sanitizeProfile(remote.save) : null;
        syncedAtRef.current = remote.updatedAt;
        if (remoteProfile) dispatch({ type: 'HYDRATE', profile: remoteProfile });
      } catch {
        /* offline: try again on the next tick */
      }
    };
    const timer = window.setInterval(() => void check(), 15_000);
    const onVisible = () => void check();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [cloudReady, user]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== SAVE_KEY || !event.newValue) return;
      try {
        const parsed = sanitizeProfile(JSON.parse(event.newValue));
        if (parsed) dispatch({ type: 'HYDRATE', profile: parsed });
      } catch {
        /* another tab wrote an unreadable value */
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const createCharacter = useCallback((ign: string, classType: ClassType, avatarId: string) => {
    dispatch({ type: 'CREATE', ign, classType, avatarId });
  }, []);

  const setLeague = useCallback((league: LanguageMode) => {
    dispatch({ type: 'SET_LEAGUE', league });
  }, []);

  const setClass = useCallback((classType: ClassType) => {
    dispatch({ type: 'SET_CLASS', classType });
  }, []);

  const equip = useCallback(
    (slot: EquipSlot, value: string): ActionResult => {
      const profile = state.profile;
      if (!profile) return { ok: false, error: 'ยังไม่มีตัวละคร' };
      if (slot === 'vfxSkinId' || slot === 'sfxSkinId') {
        const allowed = slot === 'vfxSkinId' ? VFX_VALUES : SFX_VALUES;
        if (!(allowed as string[]).includes(value)) return { ok: false, error: 'สกินนี้ไม่ถูกต้อง' };
        if (value !== 'DEFAULT' && !profile.owned.includes(value)) {
          return { ok: false, error: 'ยังไม่ได้ครอบครองสกินนี้' };
        }
      } else {
        const item = SHOP_ITEM_MAP[value];
        if (!item || item.category !== SLOT_CATEGORY[slot]) {
          return { ok: false, error: 'ไอเทมไม่ตรงกับช่องที่เลือก' };
        }
        if (!profile.owned.includes(value)) {
          return { ok: false, error: 'ยังไม่ได้ครอบครองไอเทมนี้' };
        }
      }
      dispatch({ type: 'EQUIP', slot, value });
      return { ok: true };
    },
    [state.profile],
  );

  // Two clicks can land before React re-renders, both seeing the old state. This keeps the second one
  // from reporting a second "success" (the reducer would also refuse it, but the toast would lie).
  const pendingBuysRef = useRef(new Set<string>());
  useEffect(() => {
    pendingBuysRef.current.clear();
  }, [state.profile]);

  const buy = useCallback(
    (itemId: string, stock?: number): ActionResult => {
      const profile = state.profile;
      if (!profile) return { ok: false, error: 'ยังไม่มีตัวละคร' };
      const item = SHOP_ITEM_MAP[itemId];
      if (!item) return { ok: false, error: 'ไม่พบไอเทมนี้ในร้านค้า' };
      if (item.price <= 0) return { ok: false, error: 'ไอเทมนี้มีอยู่แล้วตั้งแต่สร้างตัวละคร' };
      if (profile.owned.includes(itemId)) return { ok: false, error: 'คุณเป็นเจ้าของไอเทมนี้แล้ว ซื้อซ้ำไม่ได้' };
      if (pendingBuysRef.current.has(itemId)) return { ok: false, silent: true };
      const window = marketWindow();
      const limit = stock ?? Number.POSITIVE_INFINITY;
      if (soldCount(profile.marketSold, window, itemId) >= limit) {
        return { ok: false, error: 'ตลาดรอบนี้ขายของชิ้นนี้หมดแล้ว' };
      }
      const balance =
        item.currency === 'JADE' ? profile.currencies.imperialJade : profile.currencies.spiritStones;
      if (balance < item.price) {
        return {
          ok: false,
          error: item.currency === 'JADE' ? 'หยกจักรพรรดิไม่เพียงพอ' : 'หินวิญญาณไม่เพียงพอ',
        };
      }
      pendingBuysRef.current.add(itemId);
      dispatch({ type: 'BUY', itemId, window, stock: limit });
      return { ok: true };
    },
    [state.profile],
  );

  const buyBoost = useCallback(
    (itemId: string): ActionResult => {
      const profile = state.profile;
      if (!profile) return { ok: false, error: 'ยังไม่มีตัวละคร' };
      const item = BOOST_MAP[itemId];
      if (!item) return { ok: false, error: 'ไม่พบไอเทมนี้ในร้านค้า' };
      if (pendingBuysRef.current.has(itemId)) return { ok: false, silent: true };
      const now = Date.now();
      const check = canBuyBoost(withFreshDaily(profile), item, now);
      if (!check.ok) return { ok: false, error: check.error };
      pendingBuysRef.current.add(itemId);
      dispatch({ type: 'BUY_BOOST', itemId, now });
      return { ok: true };
    },
    [state.profile],
  );

  const pullGacha = useCallback(
    (count: 1 | 10): ActionResult & { draws?: GachaDraw[] } => {
      const profile = state.profile;
      if (!profile) return { ok: false, error: 'ยังไม่มีตัวละคร' };
      const cost = count === 10 ? GACHA_TEN_COST : GACHA_SINGLE_COST;
      if (profile.currencies.spiritStones < cost) {
        return { ok: false, error: 'หินวิญญาณไม่เพียงพอ' };
      }
      const draws = rollGacha(count, profile.owned);
      dispatch({
        type: 'GACHA',
        itemIds: draws.map((draw) => draw.item.id),
        refunds: draws.reduce((sum, draw) => sum + draw.refund, 0),
        cost,
      });
      return { ok: true, draws };
    },
    [state.profile],
  );

  const applyBattle = useCallback((result: BattleResult) => {
    dispatch({ type: 'APPLY_BATTLE', result });
  }, []);

  const claimQuest = useCallback(
    (questId: string): ActionResult => {
      const profile = state.profile;
      if (!profile) return { ok: false, error: 'ยังไม่มีตัวละคร' };
      const daily = normalizeDaily(profile.daily);
      const quest = questById(questId);
      if (!quest) return { ok: false, error: 'ไม่พบภารกิจนี้' };
      if (daily.claimed.includes(questId)) return { ok: false, error: 'รับรางวัลภารกิจนี้แล้ว' };
      if (questProgressValue(daily.progress, questId) < quest.target) {
        return { ok: false, error: 'ยังทำภารกิจไม่ครบเป้าหมาย' };
      }
      dispatch({ type: 'CLAIM_QUEST', questId });
      return { ok: true };
    },
    [state.profile],
  );

  const importProfile = useCallback((profile: PlayerProfile) => {
    dispatch({ type: 'IMPORT', profile });
  }, []);

  const resetProgress = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  const resolveGuestImport = useCallback(
    (choice: 'import' | 'account') => {
      const offer = guestImportRef.current;
      if (!user || !offer) return;
      setGuestImport(null);
      setSaveOwner(user.id);
      if (choice === 'import') {
        // The player chose to carry guest progress into this account and overwrite its cloud save.
        dispatch({ type: 'HYDRATE', profile: offer.guest });
        setCloudReady(true);
        setPushTick((tick) => tick + 1);
      } else {
        if (offer.remote) dispatch({ type: 'HYDRATE', profile: offer.remote });
        else dispatch({ type: 'RESET' });
        setCloudReady(true);
      }
    },
    [user],
  );

  const dismissReport = useCallback(() => {
    dispatch({ type: 'DISMISS_REPORT' });
  }, []);

  const syncFromCloud = useCallback(async () => {
    if (authStatus !== 'online' || !user) return;
    try {
      const remote = await api.getSave();
      const remoteProfile = remote.save ? sanitizeProfile(remote.save) : null;
      if (remote.updatedAt) syncedAtRef.current = remote.updatedAt;
      if (remoteProfile) dispatch({ type: 'HYDRATE', profile: remoteProfile });
    } catch {
      /* offline: nothing to pull */
    }
  }, [authStatus, user]);

  return (
    <GameContext.Provider
      value={{
        profile: state.profile,
        lastReport: state.lastReport,
        storageError: state.storageError,
        createCharacter,
        setLeague,
        setClass,
        equip,
        buy,
        buyBoost,
        pullGacha,
        applyBattle,
        claimQuest,
        importProfile,
        resetProgress,
        dismissReport,
        syncFromCloud,
        guestImport,
        resolveGuestImport,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameApi {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGame must be used within GameProvider');
  return context;
}
