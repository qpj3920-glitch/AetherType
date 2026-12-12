import type { EquippedSkins, PlayerProfile, ShopCategory } from '../types';

export type EquipSlot = keyof EquippedSkins;

export const SLOT_FOR_CATEGORY: Record<ShopCategory, EquipSlot> = {
  AVATAR: 'avatarId',
  FRAME: 'frameId',
  BANNER: 'bannerId',
  TITLE: 'titleId',
  VFX: 'vfxSkinId',
  SFX: 'sfxSkinId',
};

export function equippedValueFor(profile: PlayerProfile, category: ShopCategory): string {
  return profile.equipped[SLOT_FOR_CATEGORY[category]];
}
