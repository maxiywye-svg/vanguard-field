import { VF_TEST_UNLOCK_ALL_SKINS, WEAPON_SKINS } from './textures.js';
import { WEAPON_DEFAULT_OPTICS, getOpticMeta } from './optics.js';
import { VF_ARMORY_KEY, vfEl } from './utils.js';

export const SKIN_CRATE_PRICE = 600;

export const RARITY_META = {
  starter: { id: 'starter', label: 'ESTÁNDAR', color: '#cbb484', weight: 0, refund: 0 },
  common:  { id: 'common',  label: 'COMÚN',    color: '#95cc5e', weight: 68, refund: 150 },
  rare:    { id: 'rare',    label: 'RARA',     color: '#f06e5d', weight: 26, refund: 250 },
  epic:    { id: 'epic',    label: 'ÉPICA',    color: '#f5be3d', weight: 6,  refund: 400 }
};

// Exact V8.1 rarity assignment for the 25 unlockable skins:
// 15 Comunes, 8 Raras, 2 Épicas
const SKIN_RARITY_MAP = {
  default: 'starter',
  // 15 Comunes
  tigre_dorado: 'common',
  ciber_neon: 'common',
  magma_volcanico: 'common',
  artico_digital: 'common',
  esmeralda_tactica: 'common',
  obsidiana_real: 'common',
  desierto_arena: 'common',
  bosque_sombra: 'common',
  cobre_industrial: 'common',
  acero_damasco: 'common',
  tiburon_naval: 'common',
  carmesi_tactico: 'common',
  veneno_acido: 'common',
  glaciar_crio: 'common',
  titanio_urbano: 'common',
  // 8 Raras
  tormenta_electrica: 'rare',
  dragon_jade: 'rare',
  neon_ultravioleta: 'rare',
  lava_ceniza: 'rare',
  oro_blanco: 'rare',
  nebulosa_cosmica: 'rare',
  fenix_carmesi: 'rare',
  cromo_espectral: 'rare',
  // 2 Épicas
  vacio_cuantico: 'epic',
  imperial_diamante: 'epic'
};

export function getSkinRarity(skinId) {
  const key = SKIN_RARITY_MAP[skinId] || 'common';
  return RARITY_META[key] || RARITY_META.common;
}

export class ArmoryManager {
  game;
  coins;
  equippedSkin;
  equippedGrenade;
  grenadeSkin;
  unlockedSkins;
  equippedOptics;

  constructor(game) {
    this.game = game;
    this.coins = 200;
    this.equippedSkin = 'default';
    this.equippedGrenade = 'frag';
    this.grenadeSkin = 'default';
    this.unlockedSkins = new Set(['default']);
    this.equippedOptics = (typeof WEAPON_DEFAULT_OPTICS !== 'undefined') ? WEAPON_DEFAULT_OPTICS.slice() : [];
    this._load();
    this.unlockedSkins.add('default');
    if (typeof VF_TEST_UNLOCK_ALL_SKINS !== 'undefined' && VF_TEST_UNLOCK_ALL_SKINS && typeof WEAPON_SKINS !== 'undefined') {
      for (const s of WEAPON_SKINS) {
        if (s && s.id) this.unlockedSkins.add(s.id);
      }
    }
    if (!this.isUnlocked(this.equippedSkin)) {
      this.equippedSkin = 'default';
    }
  }

  _load() {
    try {
      const raw = localStorage.getItem(VF_ARMORY_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (Number.isFinite(d.coins) && d.coins >= 0) this.coins = Math.floor(d.coins);
        if (typeof d.equippedSkin === 'string' && d.equippedSkin) this.equippedSkin = d.equippedSkin;
        if (d.equippedGrenade === 'frag' || d.equippedGrenade === 'smoke' || d.equippedGrenade === 'molotov') {
          this.equippedGrenade = d.equippedGrenade;
        }
        if (d.grenadeSkin === 'default' || d.grenadeSkin === 'navidad') {
          this.grenadeSkin = d.grenadeSkin;
        }
        if (Array.isArray(d.unlockedSkins)) {
          for (const id of d.unlockedSkins) {
            if (typeof id === 'string') this.unlockedSkins.add(id);
          }
        }
        if (Array.isArray(d.equippedOptics) && d.equippedOptics.length >= 9) {
          this.equippedOptics = d.equippedOptics.map((id, i) => (typeof id === 'string' && id)
            ? id
            : ((typeof WEAPON_DEFAULT_OPTICS !== 'undefined' && WEAPON_DEFAULT_OPTICS[i]) || 'exps3'));
        }
      }
    } catch { /* ignore */ }
  }

  _save() {
    try {
      localStorage.setItem(VF_ARMORY_KEY, JSON.stringify({
        coins: this.coins,
        equippedSkin: this.equippedSkin,
        equippedGrenade: this.equippedGrenade,
        grenadeSkin: this.grenadeSkin,
        unlockedSkins: Array.from(this.unlockedSkins),
        equippedOptics: this.equippedOptics
      }));
    } catch { /* ignore */ }
  }

  equipGrenade(type) {
    const safe = (type === 'smoke' || type === 'molotov') ? type : 'frag';
    this.equippedGrenade = safe;
    this._save();
    this.syncUI();
    if (this.game && this.game.ui && this.game.ui._syncGrenadeSelectors) {
      this.game.ui._syncGrenadeSelectors();
    }
    return safe;
  }

  equipGrenadeSkin(skinId) {
    const safe = skinId === 'navidad' ? 'navidad' : 'default';
    this.grenadeSkin = safe;
    this._save();
    this.syncUI();
    if (this.game && this.game.ui && this.game.ui._syncGrenadeSelectors) {
      this.game.ui._syncGrenadeSelectors();
    }
    return safe;
  }

  getOpticId(weaponIdx) {
    return this.equippedOptics[weaponIdx] || (typeof WEAPON_DEFAULT_OPTICS !== 'undefined' ? WEAPON_DEFAULT_OPTICS[weaponIdx] : 'exps3');
  }

  equipOptic(weaponIdx, opticId) {
    const safeIdx = Math.max(0, Math.min(8, Math.floor(Number(weaponIdx) || 0)));
    const meta = (typeof getOpticMeta === 'function') ? getOpticMeta(opticId) : { id: opticId, name: opticId };
    this.equippedOptics[safeIdx] = meta.id;
    this._save();
    if (this.game && this.game.weapons && typeof this.game.weapons.setWeaponOptic === 'function') {
      this.game.weapons.setWeaponOptic(safeIdx, meta.id);
    }
    return meta;
  }

  getCatalog() {
    const raw = (typeof WEAPON_SKINS !== 'undefined') ? WEAPON_SKINS : [];
    return raw.map((s) => ({
      ...s,
      rarity: getSkinRarity(s.id).id,
      rarityMeta: getSkinRarity(s.id)
    }));
  }

  getCratePool() {
    return this.getCatalog().filter((s) => s.id !== 'default');
  }

  getOwnedSkins() {
    return this.getCatalog().filter((s) => this.isUnlocked(s.id));
  }

  getSkinMeta(id) {
    const cat = this.getCatalog();
    return cat.find((s) => s.id === id) || cat[0] || {
      id: 'default',
      name: 'Estándar Militar',
      price: 0,
      texKey: null,
      rarity: 'starter',
      rarityMeta: RARITY_META.starter
    };
  }

  getSkinIndex() {
    const cat = this.getCatalog();
    const idx = cat.findIndex((s) => s.id === this.equippedSkin);
    return idx >= 0 ? idx : 0;
  }

  isUnlocked(id) {
    if (id === 'default') return true;
    if (typeof VF_TEST_UNLOCK_ALL_SKINS !== 'undefined' && VF_TEST_UNLOCK_ALL_SKINS) return true;
    return this.unlockedSkins.has(id);
  }

  addCoins(amount) {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    if (!n) return this.coins;
    this.coins += n;
    this._save();
    this.syncUI();
    return this.coins;
  }

  openSkinCrate() {
    if (this.coins < SKIN_CRATE_PRICE) {
      return { ok: false, message: `Necesitas ${SKIN_CRATE_PRICE} monedas para abrir una caja.` };
    }
    const pool = this.getCratePool();
    if (!pool.length) return { ok: false, message: 'No hay skins disponibles.' };

    this.coins -= SKIN_CRATE_PRICE;

    // Roll rarity: 68% Común, 26% Rara, 6% Épica
    const roll = Math.random() * 100;
    let tier = 'common';
    if (roll >= 94) tier = 'epic';
    else if (roll >= 68) tier = 'rare';

    const tierSkins = pool.filter((s) => s.rarity === tier);
    const candidates = tierSkins.length ? tierSkins : pool;
    const unowned = candidates.filter((s) => !this.unlockedSkins.has(s.id));
    const pickFrom = unowned.length ? unowned : candidates;
    const won = pickFrom[Math.floor(Math.random() * pickFrom.length)];

    const isDuplicate = this.unlockedSkins.has(won.id);
    let refundCoins = 0;
    if (isDuplicate) {
      refundCoins = (won.rarityMeta && won.rarityMeta.refund) || 150;
      this.coins += refundCoins;
    } else {
      this.unlockedSkins.add(won.id);
    }

    this._save();
    this.syncUI();
    return { ok: true, skin: won, rarity: won.rarityMeta, isDuplicate, refundCoins };
  }

  // V8.1: Skins can only be equipped once unlocked via Crate (no direct purchase)
  equipSkin(id) {
    const skin = this.getSkinMeta(id);
    if (!skin || !this.isUnlocked(skin.id)) return false;
    this.equippedSkin = skin.id;
    this._save();
    if (this.game && this.game.weapons && typeof this.game.weapons.applySkin === 'function') {
      this.game.weapons.applySkin(skin.id);
    }
    this.syncUI();
    const sk = vfEl('skins-screen');
    if (sk && !sk.hidden && this.game && this.game.ui && this.game.ui._renderArmorySkins) {
      this.game.ui._renderArmorySkins();
    }
    return true;
  }

  syncUI() {
    const setTxt = (id, v) => {
      const el = vfEl(id);
      if (el) el.textContent = String(v);
    };
    setTxt('menu-coins-val', this.coins);
    setTxt('armory-coins-val', this.coins);
    setTxt('crate-coins-val', this.coins);
    setTxt('hud-coins-val', this.coins);
    const chip = vfEl('menu-skin-chip');
    if (chip) chip.textContent = 'SKIN: ' + this.getSkinMeta(this.equippedSkin).name;
    const gType = vfEl('hud-grenade-type');
    if (gType) {
      gType.textContent = this.equippedGrenade === 'smoke'
        ? 'HUMO'
        : (this.equippedGrenade === 'molotov' ? 'MOLOTOV' : (this.grenadeSkin === 'navidad' ? 'FRAG NAV' : 'FRAG'));
    }
    const gBtn = vfEl('btn-touch-grenade');
    if (gBtn) {
      gBtn.classList.toggle('is-smoke', this.equippedGrenade === 'smoke');
      gBtn.classList.toggle('is-molotov', this.equippedGrenade === 'molotov');
      gBtn.classList.toggle('is-xmas', this.equippedGrenade === 'frag' && this.grenadeSkin === 'navidad');
    }
  }
}
