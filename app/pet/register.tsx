import { AcceptInviteModal } from '@/components/family/AcceptInviteModal';
import { QrScannerModal } from '@/components/family/QrScannerModal';
import {
  BirthdayField,
  BreedSelector,
  GenderSelect,
  PetGender,
  PetLabeledInput,
  PetPhotoPicker,
  SpeciesSelector,
  SpeciesIcon,
  getSpeciesTheme,
  WeightInput,
  WeightUnit,
} from '@/components/pet';
import { CustomButton } from '@/components/ui/AppButton';
import { AppConfirmModal } from '@/components/ui/AppConfirmModal';
import { AppText } from '@/components/ui/AppText';
import { Palette, Spacing } from '@/constants/theme';
import { Colors } from '@/constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/hooks/useActivePet';
import { useToast } from '@/hooks/useToast';
import { useAppDispatch } from '@/redux/store';
import { showUpgradePromptAction } from '@/redux/action';
import { getErrorMessage } from '@/lib/api/errors';
import { isPetOwner } from '@/lib/family/formatters';
import { dateToApiDateString } from '@/lib/grooming/groomingForm';
import { log } from '@/lib/log';
import { resolveMediaUrl } from '@/lib/mediaUrl';
import { clearActivePetCache } from '@/lib/pet/activePetCache';
import { parseSafeDateOrNull } from '@/lib/pet/birthdayUtils';
import { clearPetListCache } from '@/lib/pet/petListCache';
import { canAddAnotherPet } from '@/lib/premium/canAddPet';
import { createAndActivatePet, deletePet, fetchBreeds, fetchPetById, fetchPets, fetchSpecies, updatePet } from '@/services/pets/petApi';
import { uploadPetImage } from '@/services/pets/uploadPetImage';
import {
  hasRegisterPetFieldErrors,
  validateRegisterPetForm,
  type RegisterPetFieldErrors,
} from '@/services/pets/validation';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { getSpeciesIcon } from '@/services/pets/speciesIcons';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';


const DEFAULT_BIRTHDAY = new Date(2021, 4, 15);

export default function RegisterPetScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const router = useDebouncedRouter();
  const params = useLocalSearchParams<{ mode?: string; petId?: string }>();
  const isAddMode = params.mode === 'add';
  const isEditMode = params.mode === 'edit' && Boolean(params.petId);
  const editPetId = Array.isArray(params.petId) ? params.petId[0] : params.petId;
  const { token, user, logout, setSession } = useAuth();
  const { pet: activePet } = useActivePet(token);
  const { showToast, showSuccessToast, showErrorToast } = useToast();
  const queryClient = useQueryClient();

  const cachedEditPet = isEditMode && activePet?._id === editPetId ? activePet : null;
  const cachedSpecies = queryClient.getQueryData<{ species?: string[] }>(['species'])?.species ?? [];
  const initialSpecies = cachedEditPet?.species ?? cachedSpecies[0] ?? '';
  const cachedBreeds = initialSpecies
    ? queryClient.getQueryData<{ breeds?: string[] }>(['breeds', initialSpecies])?.breeds ?? []
    : [];

  useEffect(() => {
    if (!token || !isAddMode) return;
    let mounted = true;
    (async () => {
      try {
        const existingPets = await fetchPets(token);
        if (!mounted) return;
        const isPremium = user?.premiumStatus === 'premium';
        const ownedCount = existingPets.filter(
          (p: any) => !p.ownerUserId || !user?._id || p.ownerUserId === user._id,
        ).length;
        if (!canAddAnotherPet(ownedCount, isPremium)) {
          dispatch(
            showUpgradePromptAction({
              feature: 'pets',
              onCancelRedirectBack: true,
            })
          );
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, [token, isAddMode, user?.premiumStatus, dispatch]);

  const [speciesList, setSpeciesList] = useState<string[]>(cachedSpecies);
  const [breeds, setBreeds] = useState<string[]>(cachedBreeds);
  const [speciesLoading, setSpeciesLoading] = useState(false);
  const [breedsLoading, setBreedsLoading] = useState(false);

  const [petName, setPetName] = useState(cachedEditPet?.name ?? '');
  const [gender, setGender] = useState<PetGender>((cachedEditPet?.gender as PetGender) || 'Male');
  const [species, setSpecies] = useState(initialSpecies);
  const [breed, setBreed] = useState(cachedEditPet?.breed ?? '');
  const [birthday, setBirthday] = useState<Date | null>(
    cachedEditPet?.birthday ? parseSafeDateOrNull(cachedEditPet.birthday) : null
  );
  const [weight, setWeight] = useState(
    cachedEditPet?.weight != null ? String(cachedEditPet.weight) : ''
  );
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(
    cachedEditPet?.weightUnit === 'lbs' || cachedEditPet?.weightUnit === 'kg'
      ? cachedEditPet.weightUnit
      : 'kg'
  );
  const [photoUri, setPhotoUri] = useState<string | null>(
    cachedEditPet?.image ? resolveMediaUrl(cachedEditPet.image) ?? null : null
  );
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterPetFieldErrors>({});
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [hasEditPermission, setHasEditPermission] = useState(
    cachedEditPet ? isPetOwner(cachedEditPet.ownerUserId, user?._id) : true
  );
  const [chosenTrack, setChosenTrack] = useState<'none' | 'add' | 'join'>((isAddMode || isEditMode) ? 'add' : 'none');
  const [scannerVisible, setScannerVisible] = useState(false);
  const [scannedToken, setScannedToken] = useState<string | null>(null);
  const [acceptModalVisible, setAcceptModalVisible] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(!isEditMode); // Start as true if adding a pet, false if editing an existing pet profile to allow async hydration without flashes
  const isSubmitting = useRef(false);

  const clearErrors = useCallback(() => {
    setFieldErrors({});
  }, []);

  useEffect(() => {
    if (!token || !isEditMode || !editPetId) return;

    let mounted = true;
    (async () => {
      try {
        const existing = await fetchPetById(token, editPetId);
        if (!mounted) return;

        setPetName(existing.name ?? '');
        setSpecies(existing.species ?? '');
        setBreed(existing.breed ?? '');
        setGender((existing.gender as PetGender) || 'Male');
        setBirthday(parseSafeDateOrNull(existing.birthday));
        if (existing.weight != null) setWeight(String(existing.weight));
        if (existing.weightUnit === 'lbs' || existing.weightUnit === 'kg') {
          setWeightUnit(existing.weightUnit);
        }
        if (existing.image) {
          setPhotoUri(resolveMediaUrl(existing.image) ?? null);
        }

        if (!isPetOwner(existing.ownerUserId, user?._id)) {
          setHasEditPermission(false);
        }
      } catch (error) {
        if (mounted) showErrorToast(getErrorMessage(error));
      } finally {
        if (mounted) {
          setDataLoaded(true);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [token, isEditMode, editPetId, user?._id]);

  useEffect(() => {
    if (!token || !hasEditPermission) {
      setSpeciesLoading(false);
      return;
    }

    let mounted = true;

    (async () => {
      try {
        const data = await queryClient.fetchQuery({
          queryKey: ['species'],
          queryFn: () => fetchSpecies(token),
          staleTime: 1000 * 60 * 30,
        });
        if (!mounted) return;

        const list = data.species ?? [];
        setSpeciesList(list);
        if (list.length > 0) {
          setSpecies((current) => current || list[0]);
        }
      } catch (error) {
        if (mounted) {
          showErrorToast(getErrorMessage(error, 'Unable to load species.'));
        }
      } finally {
        if (mounted) {
          setSpeciesLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [token, hasEditPermission, queryClient]);

  useEffect(() => {
    if (!token || !species || !hasEditPermission) {
      setBreeds([]);
      return;
    }

    let mounted = true;
    const preCached = queryClient.getQueryData<{ breeds?: string[] }>(['breeds', species])?.breeds;
    if (preCached?.length) {
      setBreeds(preCached);
      setBreedsLoading(false);
    }

    (async () => {
      try {
        const data = await queryClient.fetchQuery({
          queryKey: ['breeds', species],
          queryFn: () => fetchBreeds(token, species),
          staleTime: 1000 * 60 * 30,
        });
        if (!mounted) return;

        const list = data.breeds ?? [];
        setBreeds(list);
        setBreed((current) => (current && list.includes(current) ? current : list[0] ?? ''));
      } catch (error) {
        if (mounted) {
          setBreeds([]);
          setBreed('');
          showErrorToast(getErrorMessage(error, 'Unable to load breeds.'));
        }
      } finally {
        if (mounted) {
          setBreedsLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [token, species, hasEditPermission, queryClient]);

  const handleSpeciesChange = useCallback(
    (next: string) => {
      setSpecies(next);
      setBreed('');
      if (fieldErrors.species || fieldErrors.breed) {
        setFieldErrors((prev) => ({ ...prev, species: undefined, breed: undefined }));
      }
    },
    [fieldErrors.breed, fieldErrors.species],
  );

  const handleAddPet = useCallback(async () => {
    if (isSubmitting.current) return;
    isSubmitting.current = true;

    Keyboard.dismiss();
    clearErrors();

    if (!token) {
      log.fail('AddPet', 'Submit blocked — no token');
      showErrorToast('Please log in to register a pet.');
      isSubmitting.current = false;
      return;
    }

    if (isAddMode) {
      let existingPets: Awaited<ReturnType<typeof fetchPets>> = [];
      try {
        existingPets = await fetchPets(token);
      } catch (err) {
        isSubmitting.current = false;
        showErrorToast(getErrorMessage(err, 'Unable to verify your pets. Please try again.'));
        return;
      }
      const isPremium = user?.premiumStatus === 'premium';
      const ownedCount = existingPets.filter(
        (p: any) => !p.ownerUserId || !user?._id || p.ownerUserId === user._id,
      ).length;
      if (!canAddAnotherPet(ownedCount, isPremium)) {
        dispatch(
          showUpgradePromptAction({
            feature: 'pets',
            onCancelRedirectBack: true,
          })
        );
        isSubmitting.current = false;
        return;
      }
    }

    const validation = validateRegisterPetForm(petName, species, breed, weight, birthday);
    if (hasRegisterPetFieldErrors(validation)) {
      log.fail('AddPet', 'Validation failed', { ...validation });
      setFieldErrors(validation);
      isSubmitting.current = false;
      return;
    }

    setLoading(true);
    log.info('AddPet', 'Submitting', { name: petName.trim(), species, breed, mode: isEditMode ? 'edit' : isAddMode ? 'add' : 'onboarding' });

    try {
      const weightNum = weight.trim() ? Number(weight) : undefined;
      const apiWeightUnit = weightUnit === 'lbs' ? 'lbs' : 'kg';
      const isLocalPhoto = Boolean(photoUri && !/^https?:\/\//i.test(photoUri));
      const payload = {
        name: petName.trim(),
        species,
        breed: breed.trim(),
        gender,
        birthday: birthday ? dateToApiDateString(birthday) : undefined,
        weight: weightNum,
        weightUnit: apiWeightUnit,
        ...(isEditMode && !photoUri ? { image: null, imagePublicId: null } : {}),
      };

      let pet = isEditMode && editPetId
        ? await updatePet(token, editPetId, payload)
        : await createAndActivatePet(token, payload);

      if (isLocalPhoto && photoUri) {
        try {
          pet = await uploadPetImage(token, pet._id, photoUri);
        } catch (uploadError) {
          log.fail('AddPet', 'Photo upload failed', getErrorMessage(uploadError));
        }
      }

      if (user && !isEditMode) {
        await setSession({
          token,
          user: { ...user, activePetId: pet._id },
        });
      }

      clearActivePetCache();
      clearPetListCache();
      queryClient.invalidateQueries({ queryKey: ['petsList'] });
      queryClient.invalidateQueries({ queryKey: ['pets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });

      log.ok('AddPet', 'Done — navigating', { petId: pet._id, isAddMode, isEditMode });

      showToast(isEditMode ? 'Pet profile updated' : 'Pet added successfully');

      if (isEditMode || isAddMode) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    } catch (error) {
      log.fail('AddPet', 'Submit failed', getErrorMessage(error));
      showErrorToast(getErrorMessage(error, 'Unable to add your pet. Please try again.'));
    } finally {
      setLoading(false);
      isSubmitting.current = false;
    }
  }, [
    birthday,
    breed,
    clearErrors,
    gender,
    isAddMode,
    isEditMode,
    editPetId,
    petName,
    router,
    setSession,
    species,
    token,
    user,
    photoUri,
    weight,
    weightUnit,
  ]);

  const handleDeletePet = useCallback(() => {
    if (!token || !editPetId) return;
    setDeleteConfirmVisible(true);
  }, [token, editPetId]);

  const confirmDeletePet = useCallback(async () => {
    if (!token || !editPetId) return;

    setDeleteConfirmVisible(false);
    setLoading(true);
    try {
      await deletePet(token, editPetId);

      let nextActivePetId: string | null = null;
      try {
        const remainingPets = await fetchPets(token);
        const filteredPets = remainingPets.filter((p) => p._id !== editPetId);
        nextActivePetId = filteredPets[0]?._id ?? null;
      } catch (err) {
        log.warn('DeletePet', 'Failed to fetch remaining pets for fallback', {
          message: err instanceof Error ? err.message : String(err),
        });
      }

      if (user && user.activePetId === editPetId) {
        await setSession({ token, user: { ...user, activePetId: nextActivePetId } });
        clearActivePetCache();
      }

      clearPetListCache();

      queryClient.invalidateQueries({ queryKey: ['petsList'] });
      queryClient.invalidateQueries({ queryKey: ['pets'] });

      showSuccessToast("Pet workspace deleted permanently.");
      router.replace('/(tabs)');
    } catch (error) {
      showErrorToast(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [token, editPetId, user, setSession, router, queryClient]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {/* QR Scanner modal — shown from either entry track */}
      <QrScannerModal
        visible={scannerVisible}
        onClose={() => setScannerVisible(false)}
        onScanSuccess={(scannedToken) => {
          setScannerVisible(false);
          setScannedToken(scannedToken);
          setAcceptModalVisible(true);
        }}
      />

      <AcceptInviteModal
        visible={acceptModalVisible}
        inviteToken={scannedToken}
        onClose={() => {
          setAcceptModalVisible(false);
          setScannedToken(null);
        }}
        onSuccess={() => {
          // Navigate to dashboard after joining
          router.replace('/(tabs)');
        }}
      />

      {/* â”€â”€â”€ Track-selection landing (only on first launch, not add/edit mode) â”€â”€â”€ */}
      {chosenTrack === 'none' ? (
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          {router.canGoBack() && (
            <View style={styles.trackTopBar}>
              <TouchableOpacity
                onPress={() => {
                  if (router.canGoBack()) {
                    router.back();
                  } else {
                    router.replace('/(tabs)');
                  }
                }}
                style={styles.backButtonOnLight}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityLabel="Go back"
              >
                <Ionicons name="chevron-back" size={16} color="#2D9D6E" />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.trackContainer}>
            <View style={styles.trackHeader}>
              <AppText variant="h2" weight="800" align="center" color="#2B2A28" style={styles.trackTitle}>
                Welcome! ðŸ¾
              </AppText>
              <AppText variant="bodySmall" align="center" color="#64748B" style={styles.trackSubtitle}>
                How would you like to get started?
              </AppText>
            </View>

            <View style={styles.trackCards}>
              {/* Add New Pet */}
              <TouchableOpacity
                style={styles.trackCard}
                activeOpacity={0.88}
                onPress={() => setChosenTrack('add')}
              >
                <View style={[styles.trackIconBg, { backgroundColor: '#D9F2E6' }]}>
                  <Ionicons name="paw" size={32} color="#2D9D6E" />
                </View>
                <AppText variant="body" weight="800" color="#2B2A28" style={styles.trackCardTitle}>
                  Add New Pet
                </AppText>
                <AppText variant="caption" color="#64748B" align="center" style={styles.trackCardDesc}>
                  Create a profile for your furry friend and start tracking their care.
                </AppText>
              </TouchableOpacity>

              {/* Join a Pet Family */}
              <TouchableOpacity
                style={[styles.trackCard, styles.trackCardJoin]}
                activeOpacity={0.88}
                onPress={() => setScannerVisible(true)}
              >
                <View style={[styles.trackIconBg, { backgroundColor: '#F0E9DC' }]}>
                  <Ionicons name="qr-code-outline" size={32} color="#8A5A2B" />
                </View>
                <AppText variant="body" weight="800" color="#2B2A28" style={styles.trackCardTitle}>
                  Join a Pet Family
                </AppText>
                <AppText variant="caption" color="#64748B" align="center" style={styles.trackCardDesc}>
                  Scan a QR code from an invitation to join an existing care team.
                </AppText>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      ) : (
        <SafeAreaView style={styles.safeArea} edges={['bottom']}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.flex}
          >
            {/* Fixed Top Header */}
            <LinearGradient
              colors={Colors.headerGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={[styles.headerOuter, { paddingTop: insets.top + 10 }]}
            >
              <View style={styles.headerRow}>
                {(isEditMode || isAddMode || !hasEditPermission || chosenTrack === 'add' || router.canGoBack()) && (
                  <TouchableOpacity
                    onPress={() => {
                      if (chosenTrack === 'add' && !isEditMode && !isAddMode) {
                        setChosenTrack('none');
                      } else if (router.canGoBack()) {
                        router.back();
                      } else {
                        router.replace('/(tabs)');
                      }
                    }}
                    style={styles.backButton}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    accessibilityLabel="Go back"
                  >
                    <Ionicons name="chevron-back" size={18} color={Colors.headerAccent} />
                  </TouchableOpacity>
                )}
                <View style={styles.headerTextContainer}>
                  <AppText variant="h3" weight="800" color={Colors.headerTitle} style={styles.title}>
                    {!hasEditPermission
                      ? (petName ? `${petName}'s Profile` : 'Companion Details')
                      : (isEditMode ? 'Edit Pet Profile' : isAddMode ? 'Add Another Pet' : 'Tell us about your furry friend!')}
                  </AppText>
                  <AppText variant="bodySmall" color={Colors.headerSubtitle} style={styles.subtitle}>
                    {!hasEditPermission
                      ? 'Verified Companion Information'
                      : "Let's create a profile to help you track their healthy lifestyle."}
                  </AppText>
                </View>
              </View>
            </LinearGradient>

            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
              overScrollMode="never"
            >
              <View style={styles.formContainer}>

                {/* Photo avatar — readOnly hides the + badge */}
                <PetPhotoPicker
                  imageUri={photoUri}
                  onImageChange={setPhotoUri}
                  readOnly={!hasEditPermission}
                />

                {!hasEditPermission ? (
                  <View style={styles.readOnlyContainer}>
                    {/* Pet Name Field */}
                    <View style={styles.fieldWrapper}>
                      <AppText variant="bodySmall" weight="700" color="#475569" style={styles.fieldLabel}>
                        Pet Name
                      </AppText>
                      <View style={styles.fieldContainer}>
                        <View style={[styles.fieldIconWrapper, { backgroundColor: '#F0FDF4' }]}>
                          <Ionicons name="paw-outline" size={18} color="#16A34A" />
                        </View>
                        <AppText style={styles.fieldValue} weight="600" color="#2B2A28">
                          {petName || '—'}
                        </AppText>
                        <Ionicons name="lock-closed-outline" size={14} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                      </View>
                    </View>

                    {/* Gender Field */}
                    <View style={styles.fieldWrapper}>
                      <AppText variant="bodySmall" weight="700" color="#475569" style={styles.fieldLabel}>
                        Gender
                      </AppText>
                      <View style={styles.fieldContainer}>
                        <View style={[styles.fieldIconWrapper, { backgroundColor: '#EFF6FF' }]}>
                          <Ionicons name="transgender-outline" size={18} color="#2563EB" />
                        </View>
                        <AppText style={styles.fieldValue} weight="600" color="#2B2A28">
                          {gender || '—'}
                        </AppText>
                        <Ionicons name="lock-closed-outline" size={14} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                      </View>
                    </View>

                    {/* Species Field */}
                    <View style={styles.fieldWrapper}>
                      <AppText variant="bodySmall" weight="700" color="#475569" style={styles.fieldLabel}>
                        Species
                      </AppText>
                      <View style={styles.fieldContainer}>
                        <View style={[styles.fieldIconWrapper, { backgroundColor: getSpeciesTheme(species).bgLight }]}>
                          <SpeciesIcon species={species || 'other'} size={20} />
                        </View>
                        <AppText style={[styles.fieldValue, { textTransform: 'capitalize' }]} weight="600" color="#2B2A28">
                          {species || '—'}
                        </AppText>
                        <Ionicons name="lock-closed-outline" size={14} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                      </View>
                    </View>

                    {/* Breed Field */}
                    <View style={styles.fieldWrapper}>
                      <AppText variant="bodySmall" weight="700" color="#475569" style={styles.fieldLabel}>
                        Breed
                      </AppText>
                      <View style={styles.fieldContainer}>
                        <View style={[styles.fieldIconWrapper, { backgroundColor: '#FFF7ED' }]}>
                          <Ionicons name="git-branch-outline" size={18} color="#D97706" />
                        </View>
                        <AppText style={styles.fieldValue} weight="600" color="#2B2A28">
                          {breed || '—'}
                        </AppText>
                        <Ionicons name="lock-closed-outline" size={14} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                      </View>
                    </View>

                    {/* Birthday Field */}
                    <View style={styles.fieldWrapper}>
                      <AppText variant="bodySmall" weight="700" color="#475569" style={styles.fieldLabel}>
                        Birthday
                      </AppText>
                      <View style={styles.fieldContainer}>
                        <View style={[styles.fieldIconWrapper, { backgroundColor: '#FFF1F2' }]}>
                          <Ionicons name="calendar-outline" size={18} color="#E11D48" />
                        </View>
                        <AppText style={styles.fieldValue} weight="600" color="#2B2A28">
                          {birthday ? birthday.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '—'}
                        </AppText>
                        <Ionicons name="lock-closed-outline" size={14} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                      </View>
                    </View>

                    {/* Weight Field */}
                    <View style={styles.fieldWrapper}>
                      <AppText variant="bodySmall" weight="700" color="#475569" style={styles.fieldLabel}>
                        Weight
                      </AppText>
                      <View style={styles.fieldContainer}>
                        <View style={[styles.fieldIconWrapper, { backgroundColor: '#F0FDFA' }]}>
                          <Ionicons name="scale-outline" size={18} color="#0D9488" />
                        </View>
                        <AppText style={styles.fieldValue} weight="600" color="#2B2A28">
                          {weight ? `${weight} ${weightUnit.toUpperCase()}` : '—'}
                        </AppText>
                        <Ionicons name="lock-closed-outline" size={14} color="#94A3B8" style={{ marginLeft: 'auto' }} />
                      </View>
                    </View>
                  </View>
                ) : (
                  <>
                    <PetLabeledInput
                      label="Pet Name"
                      placeholder="Pet Name"
                      required
                      value={petName}
                      readOnly={!hasEditPermission}
                      onChangeText={(text) => {
                        setPetName(text);
                        if (fieldErrors.petName) {
                          setFieldErrors((prev) => ({ ...prev, petName: undefined }));
                        }
                      }}
                    />
                    {fieldErrors.petName ? (
                      <AppText variant="caption" color="#C62828" style={styles.inlineError}>
                        {fieldErrors.petName}
                      </AppText>
                    ) : null}

                    <GenderSelect
                      value={gender}
                      required
                      onChange={setGender}
                      readOnly={!hasEditPermission}
                    />

                    <SpeciesSelector
                      speciesList={speciesList}
                      value={species}
                      required
                      onChange={handleSpeciesChange}
                      loading={speciesLoading}
                      disabled={isEditMode || !hasEditPermission}
                      readOnly={!hasEditPermission}
                      error={fieldErrors.species}
                    />

                    <BreedSelector
                      value={breed}
                      breeds={breeds}
                      required
                      loading={breedsLoading}
                      disabled={isEditMode || !species || !hasEditPermission}
                      readOnly={!hasEditPermission}
                      error={fieldErrors.breed}
                      onChange={(next) => {
                        setBreed(next);
                        if (fieldErrors.breed) {
                          setFieldErrors((prev) => ({ ...prev, breed: undefined }));
                        }
                      }}
                    />

                    <BirthdayField
                      value={birthday}
                      required
                      readOnly={!hasEditPermission}
                      onChange={(date) => {
                        setBirthday(date);
                        if (fieldErrors.birthday) {
                          setFieldErrors((prev) => ({ ...prev, birthday: undefined }));
                        }
                      }}
                      error={fieldErrors.birthday}
                    />

                    <WeightInput
                      value={weight}
                      unit={weightUnit}
                      readOnly={!hasEditPermission}
                      onValueChange={(text) => {
                        setWeight(text);
                        if (fieldErrors.weight) {
                          setFieldErrors((prev) => ({ ...prev, weight: undefined }));
                        }
                      }}
                      onUnitChange={setWeightUnit}
                    />
                    {fieldErrors.weight ? (
                      <AppText variant="caption" color="#C62828" style={styles.inlineError}>
                        {fieldErrors.weight}
                      </AppText>
                    ) : null}
                  </>
                )}
              </View>
            </ScrollView>

            {hasEditPermission && (
              <View style={styles.footer}>
                <View style={[styles.formContainer, styles.footerRow]}>
                  {isEditMode ? (
                    <TouchableOpacity
                      onPress={handleDeletePet}
                      disabled={loading}
                      style={styles.smallDeleteButton}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="trash-outline" size={20} color="#DC2626" />
                    </TouchableOpacity>
                  ) : null}
                  <CustomButton
                    title={isEditMode ? 'Save Changes' : 'Add Pet'}
                    onPress={handleAddPet}
                    isLoading={loading}
                    disabled={speciesLoading || loading}
                    variant="primary"
                    style={[styles.addButton, isEditMode ? styles.addButtonWithDelete : null]}
                    textStyle={styles.addButtonText}
                  />
                </View>
              </View>
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      )}

      <AppConfirmModal
        visible={deleteConfirmVisible}
        title="Delete Pet"
        message="Are you sure you want to permanently delete this pet profile? All related schedules and data will be lost forever."
        confirmLabel="Delete"
        cancelLabel="Keep pet"
        variant="danger"
        onConfirm={confirmDeletePet}
        onCancel={() => setDeleteConfirmVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#EDF2EA',
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    flexGrow: 1,
    paddingTop: 10,
  },
  formContainer: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
  },
  headerOuter: {
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'ios' ? 12 : 18,
    paddingBottom: 12,
    zIndex: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  headerTextContainer: {
    flex: 1,
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 110, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonOnLight: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(45, 157, 110, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    lineHeight: 24,
    color: Colors.headerTitle,
    marginBottom: 2,
  },
  subtitle: {
    lineHeight: 16,
    color: Colors.headerSubtitle,
    fontSize: 12,
  },
  inlineError: {
    marginTop: -Spacing.xs,
    marginBottom: Spacing.sm,
    marginLeft: 4,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 14,
    paddingTop: Spacing.xs,
    backgroundColor: 'transparent',
  },
  addButton: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    borderWidth: 0,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.white,
    letterSpacing: 0.5,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  smallDeleteButton: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonWithDelete: {
    flex: 1,
  },
  viewOnlyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: Spacing.md,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    gap: 8,
  },
  viewOnlyText: {
    flex: 1,
    lineHeight: 16,
  },
  viewOnlyFooterPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
  },
  viewOnlyFooterText: {
    fontSize: 14,
  },
  // â”€â”€ Read-only card grid design â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  readOnlyContainer: {
    paddingTop: Spacing.md,
  },
  fieldWrapper: {
    marginBottom: Spacing.md,
  },
  fieldLabel: {
    marginBottom: 6,
    marginLeft: 4,
    fontSize: 12,
  },
  fieldContainer: {
    height: 52,
    backgroundColor: '#FFFDF9',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E4DACA',
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fieldIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldValue: {
    fontSize: 14,
    color: '#2B2A28',
  },
  readOnlyAvatarSection: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  readOnlyPillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#86EFAC',
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: -8,
  },
  readOnlyPillBadgeText: {
    marginLeft: 4,
    fontSize: 11,
  },
  premiumDeckCard: {
    backgroundColor: '#FFFDF9',
    borderRadius: 20,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: '#E4DACA',
    gap: Spacing.sm,
  },
  deckItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  deckLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deckIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deckLabel: {
    fontSize: 14,
    color: '#64748B',
  },
  deckValue: {
    fontSize: 15,
    textAlign: 'right',
  },
  deckTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  // â”€â”€ Track-selection landing â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  trackTopBar: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    width: '100%',
    zIndex: 10,
  },
  trackContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  trackHeader: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  trackTitle: {
    fontSize: 28,
    lineHeight: 34,
  },
  trackSubtitle: {
    lineHeight: 18,
    maxWidth: 240,
  },
  trackCards: {
    width: '100%',
    gap: Spacing.md,
  },
  trackCard: {
    backgroundColor: '#FFFDF9',
    borderRadius: 18,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: '#E4DACA',
  },
  trackCardJoin: {
    borderColor: '#E4DACA',
  },
  trackIconBg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  trackCardTitle: {
    fontSize: 17,
    lineHeight: 22,
    textAlign: 'center',
  },
  trackCardDesc: {
    lineHeight: 16,
    maxWidth: 220,
  },
});
