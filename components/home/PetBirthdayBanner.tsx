import React, { useState } from 'react';
import { StyleSheet, View, Pressable, Modal, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/ui/AppText';
import { MascotView } from '@/components/ui/MascotView';
import { getBirthdayTurningAge } from '@/lib/pet/birthdayUtils';
import { Spacing } from '@/constants/theme';

interface PetBirthdayBannerProps {
  petName: string;
  birthday?: string | null;
  species?: string;
  isPremium?: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

function getSpeciesWish(petName: string, species?: string) {
  const cleanSpecies = (species || '').toLowerCase().trim();
  
  // Stable random selection based on the pet's name length to keep the wish consistent per render cycle
  const selectionIndex = petName.length % 3;

  if (cleanSpecies === 'dog' || cleanSpecies === 'puppy') {
    const wishes = [
      `Wishing your wonderful pup a day packed with giant bones, zoomies in the yard, and the best outdoor adventures! Hope your tail never stops wagging today! 🐕🎾`,
      `Happy Birthday to the goodest doggo! May your special day be filled with tasty meat treats, extra fetch time, and long fun runs in the park! 🐾🍖`,
      `Happy Birthday to your loyal furry friend! Sending you lots of warm hugs, peanut butter cups, and endless belly scratches! 🐶❤️`
    ];
    return wishes[selectionIndex];
  }
  if (cleanSpecies === 'cat' || cleanSpecies === 'kitten') {
    const wishes = [
      `Wishing your favorite feline friend a purr-fect birthday! May your day be filled with warm sunspots, premium catnip, and lots of playful string chasing! 🐈🧶`,
      `Happy Birthday to the king/queen of the house! Hope your day brings premium treats, cardboard boxes to climb, and endless chin scratches! 🐾🐟`,
      `Happy Birthday to the sweetest little furball! Wishing you cozy naps on fluffy pillows and fun mouse-toy hunt sessions today! 🐱💤`
    ];
    return wishes[selectionIndex];
  }
  if (cleanSpecies === 'rabbit' || cleanSpecies === 'bunny') {
    const wishes = [
      `Hop, hop, hooray! Happy Birthday to the sweetest little bun! Wishing you crunchy fresh carrots, cozy hay nests, and plenty of happy zoomy binkies today! 🐇🥕`,
      `Happy Birthday to your lovely bunny companion! May your day be filled with tasty greens, high leaps, and gentle nose rubs! 🐰🌿`,
      `Wishing the cutest hopper a wonderful birthday! Hoping your day is full of sweet berry snacks and delightful garden exploring! 🐇🌸`
    ];
    return wishes[selectionIndex];
  }
  if (cleanSpecies === 'bird' || cleanSpecies === 'parrot') {
    const wishes = [
      `Happy Birthday to the most chirpy companion! Wishing you a singing day full of tasty seeds, bright toys, and high-flying joy! 🦜🎵`,
      `Sending bright birthday melodies to your beautiful bird! May you whistle, chirp, and spread colorful happiness all day! 🐦✨`,
      `Happy Birthday to the sweetest songbird! Hope you enjoy yummy fruit treats and a cheerful day of flying and whistling! 🦜🍇`
    ];
    return wishes[selectionIndex];
  }
  if (cleanSpecies === 'hamster' || cleanSpecies === 'guinea pig' || cleanSpecies === 'rodent') {
    const wishes = [
      `Happy Birthday to the cutest little explorer! May your day be filled with wheel runs, delicious sunflower seeds, and cozy nest cuddles! 🐹🌻`,
      `Wishing a tiny happy birthday to your pocket companion! May you wheel-spin to your heart's content and enjoy fresh apple slices! 🐹🍎`,
      `Happy Birthday to the sweetest fluffy critter! Hope your cheeks are filled with yummy treats and your day is cozy! 🐾🥬`
    ];
    return wishes[selectionIndex];
  }
  
  // Default generic cute pet wishes
  const defaultWishes = [
    `Wishing your special companion a wonderful day filled with yummy treats, cozy naps, and endless belly rubs! 🐾🍰`,
    `Happy Birthday to your precious pet! May your day be packed with love, delicious snacks, and playful moments! 🎉❤️`,
    `Sending extra warm wishes to your sweet friend today! Hoping for a happy day filled with their favorite activities and treats! 🥳🎈`
  ];
  return defaultWishes[selectionIndex];
}

export function PetBirthdayBanner({ petName, birthday, species, isPremium = false }: PetBirthdayBannerProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const turningAge = getBirthdayTurningAge(birthday);
  const ageLabel =
    turningAge === null
      ? 'today'
      : turningAge === 0
        ? 'their first birthday'
        : `turning ${turningAge} today`;

  const handlePress = () => {
    if (isPremium) {
      setModalVisible(true);
    }
  };

  const bannerContent = (
    <View style={styles.banner}>
      <View style={styles.iconWrap}>
        <Ionicons name="gift" size={18} color="#FFFFFF" />
      </View>
      <View style={styles.textWrap}>
        <AppText variant="bodySmall" weight="700" color="#1E293B">
          Happy Birthday, {petName}! 🎉
        </AppText>
        <AppText variant="caption" weight="500" color="#475569">
          {ageLabel[0].toUpperCase() + ageLabel.slice(1)}. Give them extra love today.
        </AppText>
      </View>
      {isPremium ? <Ionicons name="chevron-forward" size={16} color="#2D9D6E" /> : null}
    </View>
  );

  return (
    <>
      {isPremium ? (
        <Pressable onPress={handlePress}>
          {bannerContent}
        </Pressable>
      ) : (
        bannerContent
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Pressable style={styles.closeBtn} onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={22} color="#8A8178" />
            </Pressable>

            <MascotView mascot="welcome" size={128} style={styles.mascot} />

            <View style={styles.modalBody}>
              <AppText variant="h2" weight="700" color="#2B2A28" style={styles.modalTitle}>
                Happy Birthday, {petName}!
              </AppText>
              <AppText variant="bodySmall" weight="500" color="#6B6257" style={styles.modalSubtitle}>
                {getSpeciesWish(petName, species)}
              </AppText>
              <AppText variant="caption" weight="500" color="#A39A8E" style={styles.modalFootnote}>
                Celebrating {ageLabel} with extra love.
              </AppText>
            </View>

            <Pressable
              style={styles.celebrateBtn}
              onPress={() => setModalVisible(false)}
            >
              <AppText variant="bodySmall" weight="700" color="#FFFFFF">
                {"Let's Celebrate!"}
              </AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    borderRadius: 16,
    backgroundColor: '#DFF4EA',
    borderWidth: 1,
    borderColor: '#BCE6D2',
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    marginBottom: Spacing.sm,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#2D9D6E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 35, 28, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: SCREEN_WIDTH - 48,
    borderRadius: 22,
    backgroundColor: '#FFFDF9',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    alignItems: 'center',
  },
  mascot: {
    marginTop: -4,
  },
  closeBtn: {
    position: 'absolute',
    right: 14,
    top: 12,
    padding: 4,
    zIndex: 2,
  },
  modalBody: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    gap: Spacing.xs,
  },
  modalTitle: {
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  modalSubtitle: {
    textAlign: 'center',
    lineHeight: 21,
    paddingHorizontal: Spacing.xs,
  },
  modalFootnote: {
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  celebrateBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#2D9D6E',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
