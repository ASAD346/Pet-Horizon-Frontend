import { ImageSourcePropType } from 'react-native';

// All mascot art is transparent PNG — no background, frame, shadow or border.
export const MascotImages = {
  schedule_empty: require('@/assets/images/mascots/calendar_empty.png'),
  home_today: require('@/assets/images/mascots/home_today.png'),
  family_chores: require('@/assets/images/mascots/family_chores.png'),
  grooming: require('@/assets/images/mascots/grooming.png'),
  walk: require('@/assets/images/mascots/walk.png'),
  welcome: require('@/assets/images/mascots/welcome.png'),
  welcome_box: require('@/assets/images/mascots/welcome_box.png'),
  family_duo: require('@/assets/images/mascots/family_duo.png'),
  warning: require('@/assets/images/mascots/warning.png'),
  services: require('@/assets/images/mascots/services.png'),
  reminders: require('@/assets/images/mascots/reminders.png'),
  expense: require('@/assets/images/mascots/expense.png'),
  detective: require('@/assets/images/mascots/search.png'),
  directions: require('@/assets/images/mascots/directions.png'),
  offline: require('@/assets/images/mascots/offline.png'),
  journal_notes: require('@/assets/images/mascots/journal_notes.png'),
  pets_duo: require('@/assets/images/mascots/pets_duo.png'),
  species_dog: require('@/assets/images/mascots/species_dog.png'),
  species_cat: require('@/assets/images/mascots/species_cat.png'),
  species_rabbit: require('@/assets/images/mascots/species_rabbit.png'),
  species_bird: require('@/assets/images/mascots/species_bird.png'),
  species_fish: require('@/assets/images/mascots/species_fish.png'),
  species_reptile: require('@/assets/images/mascots/species_reptile.png'),
  species_hamster: require('@/assets/images/mascots/species_hamster.png'),
  species_other: require('@/assets/images/mascots/species_other.png'),
  modal_signout: require('@/assets/images/mascots/modal_signout.png'),
  modal_delete: require('@/assets/images/mascots/modal_delete.png'),
  modal_premium: require('@/assets/images/mascots/modal_premium.png'),
  modal_confirm: require('@/assets/images/mascots/modal_confirm.png'),
} as const;

export type MascotKey =
  | 'schedule_empty'
  | 'home_today'
  | 'family_chores'
  | 'grooming'
  | 'walk'
  | 'welcome'
  | 'family'
  | 'services'
  | 'notifications'
  | 'detective'
  | 'directions'
  | 'search'
  | 'expense'
  | 'care_schedule'
  | 'journal'
  | 'danger'
  | 'warning'
  | 'success'
  | 'premium'
  | 'invite'
  | 'offline'
  | 'species_dog'
  | 'species_cat'
  | 'species_rabbit'
  | 'species_bird'
  | 'species_fish'
  | 'species_reptile'
  | 'species_hamster'
  | 'species_other'
  | 'modal_signout'
  | 'modal_delete'
  | 'modal_premium'
  | 'modal_confirm';

/**
 * Resolves semantic mascot keys to their bundled 3D image assets
 */
export function getMascotSource(key: MascotKey): ImageSourcePropType {
  switch (key) {
    case 'schedule_empty':
    case 'care_schedule':
      return MascotImages.schedule_empty;
    case 'home_today':
      return MascotImages.home_today;
    case 'family_chores':
      return MascotImages.family_chores;
    case 'grooming':
      return MascotImages.grooming;
    case 'walk':
      return MascotImages.walk;
    case 'welcome':
      return MascotImages.welcome_box;
    case 'success':
      return MascotImages.welcome;
    case 'family':
    case 'premium':
      return MascotImages.family_duo;
    case 'services':
      return MascotImages.services;
    case 'notifications':
      return MascotImages.reminders;
    case 'journal':
      return MascotImages.journal_notes;
    case 'detective':
    case 'search':
      return MascotImages.detective;
    case 'directions':
    case 'invite':
      return MascotImages.directions;
    case 'expense':
      return MascotImages.expense;
    case 'danger':
    case 'warning':
      return MascotImages.warning;
    case 'offline':
      return MascotImages.offline;
    case 'species_dog':
      return MascotImages.species_dog;
    case 'species_cat':
      return MascotImages.species_cat;
    case 'species_rabbit':
      return MascotImages.species_rabbit;
    case 'species_bird':
      return MascotImages.species_bird;
    case 'species_fish':
      return MascotImages.species_fish;
    case 'species_reptile':
      return MascotImages.species_reptile;
    case 'species_hamster':
      return MascotImages.species_hamster;
    case 'species_other':
      return MascotImages.species_other;
    case 'modal_signout':
      return MascotImages.modal_signout;
    case 'modal_delete':
      return MascotImages.modal_delete;
    case 'modal_premium':
      return MascotImages.modal_premium;
    case 'modal_confirm':
      return MascotImages.modal_confirm;
    default:
      return MascotImages.family_duo;
  }
}

/**
 * Maps a pet species (from backend/store) to its corresponding 3D mascot asset
 */
export function getSpeciesMascot(species?: string | null): ImageSourcePropType {
  if (!species) return MascotImages.pets_duo;
  const s = species.trim().toLowerCase();

  if (s.includes('cat') || s.includes('kitten') || s.includes('feline')) {
    return MascotImages.species_cat;
  }
  if (s.includes('rabbit') || s.includes('bunny') || s.includes('hare')) {
    return MascotImages.species_rabbit;
  }
  if (s.includes('bird') || s.includes('parrot') || s.includes('canary') || s.includes('budgie')) {
    return MascotImages.species_bird;
  }
  if (s.includes('fish') || s.includes('aquatic') || s.includes('goldfish')) {
    return MascotImages.species_fish;
  }
  if (s.includes('dog') || s.includes('puppy') || s.includes('canine')) {
    return MascotImages.species_dog;
  }
  if (
    s.includes('reptile') ||
    s.includes('lizard') ||
    s.includes('gecko') ||
    s.includes('chameleon') ||
    s.includes('iguana') ||
    s.includes('turtle') ||
    s.includes('tortoise') ||
    s.includes('snake')
  ) {
    return MascotImages.species_reptile;
  }

  if (
    s.includes('hamster') ||
    s.includes('guinea') ||
    s.includes('gerbil') ||
    s.includes('mouse') ||
    s.includes('rat') ||
    s.includes('rodent')
  ) {
    return MascotImages.species_hamster;
  }

  // Fallback to "Other" species mascot (cozy pet carrier)
  return MascotImages.species_other;
}
