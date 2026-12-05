import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Share,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { AppText } from '@/components/ui/AppText';
import { InviteQrCode } from '@/components/family/InviteQrCode';
import {
  FormSheetShell,
  FormSection,
} from '@/components/sheets';
import { HomeTheme, Radius, Spacing } from '@/constants/theme';
import { SkeletonQRBox } from '@/components/ui/skeletons';
import { getErrorMessage } from '@/lib/api/errors';
import {
  DEFAULT_INVITE_MODULES,
  INVITE_PERMISSION_OPTIONS,
} from '@/lib/family/invitePermissions';
import {
  buildInviteShareMessage,
  resolveInviteAppLink,
  resolveInviteWebLink,
} from '@/lib/family/inviteLinks';
import { generatePetInvite } from '@/services/family/familyApi';
import type { GenerateInviteResponse } from '@/types/family';

interface InviteFamilySheetProps {
  visible: boolean;
  onClose: () => void;
  petId: string | null;
  token: string | null;
  isPremium?: boolean;
  onInviteGenerated?: (invite: GenerateInviteResponse) => void;
  onScanQrPress?: () => void;
  onUpgradePress?: () => void;
}

export function InviteFamilySheet({
  visible,
  onClose,
  petId,
  token,
  isPremium = false,
  onInviteGenerated,
  onScanQrPress,
  onUpgradePress,
}: InviteFamilySheetProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<GenerateInviteResponse | null>(null);
  const [modules, setModules] = useState<string[]>(DEFAULT_INVITE_MODULES);
  const [copied, setCopied] = useState(false);
  const onInviteGeneratedRef = useRef(onInviteGenerated);
  const requestIdRef = useRef(0);
  const regenerateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasLoadedOnceRef = useRef(false);

  useEffect(() => {
    onInviteGeneratedRef.current = onInviteGenerated;
  }, [onInviteGenerated]);

  const loadInvite = useCallback(async () => {
    if (!petId || !token) {
      setError('Select a pet before inviting members.');
      setInvite(null);
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setLoading(true);
    setError(null);

    try {
      const data = await generatePetInvite(token, {
        petId,
        accessLevel: 'edit',
        allowedModules: modules,
      });
      if (requestIdRef.current !== requestId) return;
      setInvite(data);
      onInviteGeneratedRef.current?.(data);
    } catch (err) {
      if (requestIdRef.current !== requestId) return;
      setInvite(null);
      setError(getErrorMessage(err));
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }, [petId, token, modules]);

  useEffect(() => {
    if (!visible) {
      hasLoadedOnceRef.current = false;
      return;
    }

    setModules(DEFAULT_INVITE_MODULES);
    setInvite(null);
    setError(null);
    setCopied(false);
    if (isPremium && petId && token) {
      setLoading(true);
    } else {
      setLoading(false);
    }
  }, [visible, petId, token, isPremium]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) {
        clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!visible || !petId || !token || !isPremium) return;

    if (regenerateTimerRef.current) {
      clearTimeout(regenerateTimerRef.current);
    }

    const delay = hasLoadedOnceRef.current ? 350 : 0;
    hasLoadedOnceRef.current = true;
    setLoading(true);

    regenerateTimerRef.current = setTimeout(() => {
      void loadInvite();
    }, delay);

    return () => {
      if (regenerateTimerRef.current) {
        clearTimeout(regenerateTimerRef.current);
      }
    };
  }, [visible, petId, token, modules, isPremium, loadInvite]);

  const toggleModule = (moduleId: string) => {
    setModules((current) =>
      current.includes(moduleId)
        ? current.filter((item) => item !== moduleId)
        : [...current, moduleId],
    );
  };

  const appLink = useMemo(
    () => (invite ? resolveInviteAppLink(invite) : null),
    [invite],
  );

  const webLink = useMemo(
    () => (invite ? resolveInviteWebLink(invite) : null),
    [invite],
  );

  const shareLink = isPremium ? webLink || appLink : 'https://pethorizon.app/join/family/••••••';
  const isLockedPreview = !isPremium;

  const handleCopyLink = async () => {
    if (!shareLink) return;
    try {
      await Clipboard.setStringAsync(shareLink);
      setCopied(true);
      if (copiedTimerRef.current) {
        clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleShare = async () => {
    if (!invite) return;
    const directLink = appLink || webLink;
    if (!directLink) return;
    try {
      const message = buildInviteShareMessage(invite, webLink ?? '', appLink ?? undefined);
      await Share.share({
        message,
        url: Platform.OS === 'ios' ? directLink : undefined,
      });
    } catch {
      // User dismissed share sheet.
    }
  };

  const activeGreen = '#2D9D6E';

  return (
    <FormSheetShell
      visible={visible}
      onClose={onClose}
      title="Invite Family Member"
      subtitle={isLockedPreview ? 'Preview · Upgrade to share access' : 'Share access with caregivers'}
      icon="account-group-outline"
      saveLabel={isLockedPreview ? 'Upgrade to Invite' : 'Send Invitation'}
      onSave={
        isLockedPreview
          ? () => {
              onClose();
              onUpgradePress?.();
            }
          : handleShare
      }
      saving={isPremium ? loading : false}
      saveDisabled={isPremium ? loading || !invite : false}
      error={isPremium ? error : null}
      compact
    >
      {isLockedPreview ? (
        <View style={styles.upgradeBanner}>
          <Ionicons name="lock-closed-outline" size={18} color="#2D9D6E" />
          <View style={styles.upgradeTextCol}>
            <AppText variant="bodySmall" weight="700" color="#2B2A28">
              Family Invites require Premium
            </AppText>
            <AppText variant="caption" color="#8A8178" style={styles.upgradeSub}>
              Upgrade your plan to generate invite links, QR codes, and add caregivers.
            </AppText>
          </View>
        </View>
      ) : null}

      <View style={isLockedPreview ? styles.disabledPreviewWrap : undefined} pointerEvents={isLockedPreview ? 'none' : 'auto'}>
      <FormSection title="Permissions" icon="shield-account-outline">
        <View style={styles.permissionsHeaderRow}>
          <AppText variant="caption" color={HomeTheme.textMuted} style={styles.permissionsCountText}>
            {modules.length === INVITE_PERMISSION_OPTIONS.length
              ? 'All permissions active'
              : `${modules.length} of ${INVITE_PERMISSION_OPTIONS.length} active`}
          </AppText>
          <TouchableOpacity
            onPress={() => {
              if (modules.length === INVITE_PERMISSION_OPTIONS.length) {
                setModules([]);
              } else {
                setModules(INVITE_PERMISSION_OPTIONS.map((o) => o.id));
              }
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <AppText variant="caption" weight="700" color={activeGreen}>
              {modules.length === INVITE_PERMISSION_OPTIONS.length ? 'Clear All' : 'Select All'}
            </AppText>
          </TouchableOpacity>
        </View>

        <View style={styles.gridContainer}>
          {INVITE_PERMISSION_OPTIONS.map((option) => {
            const enabled = modules.includes(option.id);
            const activeColor = '#2D9D6E';
            const backgroundColor = enabled ? '#D9F2E6' : '#F3F5F2';
            const textColor = enabled ? '#2D9D6E' : '#5F5B54';
            const iconBg = 'transparent';
            const iconColor = enabled ? '#2D9D6E' : '#8A8178';

            return (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.permissionCard,
                  {
                    backgroundColor,
                    borderWidth: 0,
                  },
                ]}
                onPress={() => toggleModule(option.id)}
                activeOpacity={0.7}
              >
                <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
                  <MaterialCommunityIcons name={option.icon} size={18} color={iconColor} />
                </View>

                <View style={styles.labelCol}>
                  <AppText
                    variant="caption"
                    weight="700"
                    color={textColor}
                    style={styles.cardLabel}
                    numberOfLines={2}
                  >
                    {option.label}
                  </AppText>
                </View>

                <View
                  style={[
                    styles.checkCircle,
                    enabled
                      ? { backgroundColor: activeColor, borderColor: activeColor }
                      : { borderColor: '#CBD5E1', backgroundColor: '#FFFFFF' },
                  ]}
                >
                  {enabled && <Ionicons name="checkmark" size={11} color="#FFFFFF" />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={15} color="#8A8178" />
          <AppText style={styles.infoText}>
            Journal and Expenses access is included automatically.
          </AppText>
        </View>
      </FormSection>

      <FormSection title="Invite Link" icon="link-variant">
        <View style={styles.linkRow}>
          <AppText
            variant="caption"
            weight="500"
            color={shareLink && !isLockedPreview ? '#2B2A28' : HomeTheme.textMuted}
            numberOfLines={1}
            ellipsizeMode="middle"
            style={styles.linkText}
          >
            {isLockedPreview
              ? shareLink
              : loading
                ? 'Generating invite link...'
                : shareLink || 'Invite link unavailable'}
          </AppText>

          <TouchableOpacity
            style={[
              styles.copyPill,
              copied && styles.copyPillDone,
              (!shareLink || isLockedPreview) && styles.actionDisabled,
            ]}
            onPress={handleCopyLink}
            disabled={!shareLink || loading || isLockedPreview}
            activeOpacity={0.75}
          >
            <Ionicons
              name={copied ? 'checkmark' : 'copy-outline'}
              size={14}
              color={copied ? '#FFFFFF' : '#2D9D6E'}
            />
            <AppText
              variant="caption"
              weight="700"
              color={copied ? '#FFFFFF' : '#2D9D6E'}
            >
              {copied ? 'Copied' : 'Copy'}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.shareIconBtn,
              (!shareLink || isLockedPreview) && styles.actionDisabled,
            ]}
            onPress={handleShare}
            disabled={!shareLink || loading || isLockedPreview}
            activeOpacity={0.75}
            accessibilityLabel="Share invite link"
          >
            <Ionicons name="share-outline" size={16} color="#2D9D6E" />
          </TouchableOpacity>
        </View>
      </FormSection>

      <FormSection title="Scan QR Code" icon="qrcode-scan">
        <View style={styles.qrWrap}>
          {webLink && !isLockedPreview ? (
            <InviteQrCode value={webLink} size={156} />
          ) : (
            <View style={styles.qrPlaceholder}>
              <Ionicons
                name={isLockedPreview ? 'lock-closed-outline' : 'qr-code-outline'}
                size={44}
                color={HomeTheme.textMuted}
              />
              {isLockedPreview ? (
                <AppText variant="caption" color={HomeTheme.textMuted} style={styles.qrLockedText}>
                  Unlock Premium to generate QR
                </AppText>
              ) : null}
            </View>
          )}
        </View>
        <AppText variant="caption" color={HomeTheme.textMuted} style={styles.qrCaption}>
          Scan to open the app and join family
        </AppText>
      </FormSection>
      </View>

      {onScanQrPress ? (
        <TouchableOpacity
          style={styles.scanJoinRow}
          onPress={onScanQrPress}
          activeOpacity={0.75}
        >
          <Ionicons name="scan-outline" size={18} color="#2D9D6E" />
          <AppText variant="bodySmall" weight="600" color="#2D9D6E" style={styles.scanJoinText}>
            Have an invite? Scan QR to join a family
          </AppText>
          <Ionicons name="chevron-forward" size={16} color="#B9AFA2" />
        </TouchableOpacity>
      ) : null}
    </FormSheetShell>
  );
}

const styles = StyleSheet.create({
  permissionsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  permissionsCountText: {
    fontSize: 12,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  permissionCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    minHeight: 48,
    gap: 6,
  },
  permissionCardActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.08)',
  },
  iconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelCol: {
    flex: 1,
    justifyContent: 'center',
  },
  cardLabel: {
    fontSize: 12,
    lineHeight: 15,
  },
  checkCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 0,
    paddingVertical: 8,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    color: '#8A8178',
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15,
  },
  qrWrap: {
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F5F2',
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 8,
  },
  linkText: {
    flex: 1,
    fontSize: 12,
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(45, 157, 110, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  copyPillDone: {
    backgroundColor: '#2D9D6E',
  },
  shareIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(45, 157, 110, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionDisabled: {
    opacity: 0.45,
  },
  upgradeBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: Spacing.sm,
  },
  upgradeTextCol: {
    flex: 1,
    gap: 2,
  },
  upgradeSub: {
    lineHeight: 16,
  },
  disabledPreviewWrap: {
    opacity: 0.52,
  },
  qrLockedText: {
    marginTop: 8,
  },
  qrPlaceholder: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
  } as any,
  qrCaption: {
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  scanJoinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(43, 42, 40, 0.12)',
    marginTop: 4,
  },
  scanJoinText: {
    flex: 1,
  },
});
