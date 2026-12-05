import React from 'react';
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { JournalContent } from './JournalContent';
import { Spacing } from '../../constants/theme';

interface LogJournalSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function LogJournalSheet({ visible, onClose }: LogJournalSheetProps) {
  const insets = useSafeAreaInsets();
  const [createTrigger, setCreateTrigger] = React.useState(0);
  const [canAddDailyUpdate, setCanAddDailyUpdate] = React.useState(true);

  React.useEffect(() => {
    if (!visible) {
      setCreateTrigger(0);
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.flex}>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={onClose} />
          <View
            style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}
          >
            <View style={styles.handle} />

            <View style={styles.header}>
              <AppText variant="h3" weight="700" color="#2B2A28" style={styles.headerTitle}>
                Pet Journal
              </AppText>
              {canAddDailyUpdate ? (
                <TouchableOpacity
                  style={styles.addUpdatePill}
                  activeOpacity={0.85}
                  onPress={() => setCreateTrigger((t) => t + 1)}
                >
                  <Ionicons name="add" size={15} color="#FFFDF9" />
                  <AppText variant="caption" weight="700" color="#FFFDF9">
                    Daily Update
                  </AppText>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity onPress={onClose} hitSlop={12} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color="#8A8178" />
              </TouchableOpacity>
            </View>

            <View style={styles.body}>
              <JournalContent
                active={visible}
                onClose={onClose}
                createTrigger={createTrigger}
                hideInlineAddButton
                onCanAddDailyUpdateChange={setCanAddDailyUpdate}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 35, 28, 0.38)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFDF9',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '92%',
    width: '100%',
    paddingTop: Spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E6DCCD',
    marginBottom: Spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    gap: 8,
  },
  addUpdatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2D9D6E',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  body: {
    flexShrink: 1,
    paddingHorizontal: Spacing.lg,
  },
  headerTitle: {
    flex: 1,
    fontSize: 22,
    lineHeight: 28,
    paddingRight: Spacing.sm,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
