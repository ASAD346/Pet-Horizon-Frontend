import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Share,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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
}

export function InviteFamilySheet({
  visible,
  onClose,
  petId,
  token,
  isPremium = false,
  onInviteGenerated,
}: InviteFamilySheetProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<GenerateInviteResponse | null>(null);
  const [modules, setModules] = useState<string[]>(DEFAULT_INVITE_MODULES);
  const onInviteGeneratedRef = useRef(onInviteGenerated);
  const requestIdRef = useRef(0);
  const regenerateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    if (!visible) return;

    setModules(DEFAULT_INVITE_MODULES);
    setInvite(null);
    setError(null);
  }, [visible]);

  useEffect(() => {
    if (!visible || !petId || !token) return;

    if (regenerateTimerRef.current) {
      clearTimeout(regenerateTimerRef.current);
    }

    regenerateTimerRef.current = setTimeout(() => {
      void loadInvite();
    }, 350);

    return () => {
      if (regenerateTimerRef.current) {
        clearTimeout(regenerateTimerRef.current);
      }
    };
  }, [visible, petId, token, modules, loadInvite]);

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
      subtitle="Share access with caregivers"
      icon="account-group-outline"
      saveLabel="Send Invitation"
      onSave={handleShare}
      saving={loading}
      saveDisabled={loading || !invite}
      error={error}
      compact
    >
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
            const borderColor = enabled ? 'rgba(45, 157, 110, 0.18)' : 'transparent';
            const backgroundColor = enabled ? 'rgba(45, 157, 110, 0.08)' : 'transparent';
            const textColor = enabled ? '#2D9D6E' : '#6B6257';
            const iconBg = 'transparent';
            const iconColor = enabled ? '#2D9D6E' : '#8A8178';

            return (
              <TouchableOpacity
                key={option.id}
                style={[
                  styles.permissionCard,
                  {
                    borderColor,
                    backgroundColor,
                  },
                  enabled && styles.permissionCardActive,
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

      <FormSection title="Scan QR Code" icon="qrcode-scan">
        <View style={styles.qrWrap}>
          {loading ? (
            <SkeletonQRBox />
          ) : webLink ? (
            <InviteQrCode value={webLink} size={180} />
          ) : (
            <View style={styles.qrPlaceholder}>
              <Ionicons name="qr-code-outline" size={48} color={HomeTheme.textMuted} />
            </View>
          )}
        </View>
        <AppText variant="caption" color={HomeTheme.textMuted} style={styles.qrCaption}>
          Scan to open the app and join family
        </AppText>
      </FormSection>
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
});
