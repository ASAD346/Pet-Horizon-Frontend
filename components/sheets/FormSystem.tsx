import React from 'react';
import { View, StyleSheet, TouchableOpacity, TextInput, Switch, Platform, ActivityIndicator } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { CustomButton } from '@/components/ui/AppButton';
import { HomeTheme, Radius, Spacing } from '@/constants/theme';
import { FormSheetColors } from './formSheetStyles';
import { useAppThemeColor } from './useAppThemeColor';
import { useAppSelector } from '@/redux/store';
import { selectIsFormReadOnly } from '@/redux/reducer';


interface BaseInputProps {
  label?: string;
  error?: string;
  required?: boolean;
}

// Helper to render field labels consistently with red asterisk when required
function renderFieldLabel(label?: string, required?: boolean) {
  if (!label) return null;
  return (
    <AppText variant="caption" weight="700" color={FormSheetColors.label} style={styles.fieldLabel}>
      {label}
      {required ? (
        <AppText variant="caption" weight="700" color="#EF4444">
          {' *'}
        </AppText>
      ) : null}
    </AppText>
  );
}

// 1. FormSection
interface FormSectionProps {
  title: string;
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  required?: boolean;
  accentColor?: string;
  accentBg?: string;
  children: React.ReactNode;
}

export function FormSection({ title, icon, required, accentColor: propAccentColor, accentBg: propAccentBg, children }: FormSectionProps) {
  const theme = useAppThemeColor();
  const accentColor = propAccentColor ?? theme.accentColor;
  const accentBg = propAccentBg ?? theme.accentBg;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        {icon ? (
          <View style={[styles.sectionIcon, { backgroundColor: accentBg }]}>
            <MaterialCommunityIcons name={icon} size={16} color={accentColor} />
          </View>
        ) : null}
        <AppText variant="caption" weight="800" color={FormSheetColors.label} style={styles.sectionTitle}>
          {title.toUpperCase()}
          {required ? (
            <AppText variant="caption" weight="800" color="#EF4444">
              {' *'}
            </AppText>
          ) : null}
        </AppText>
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

// 2. FormTextInput
interface FormTextInputProps extends BaseInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  accentColor?: string;
}

export function FormTextInput({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  secureTextEntry,
  keyboardType = 'default',
  error,
  required,
  accentColor: propAccentColor,
}: FormTextInputProps) {
  const theme = useAppThemeColor();
  const accentColor = propAccentColor ?? theme.accentColor;
  const [focused, setFocused] = React.useState(false);
  const isReadOnly = useAppSelector(selectIsFormReadOnly);

  return (
    <View style={styles.fieldContainer}>
      {renderFieldLabel(label, required)}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={FormSheetColors.placeholder}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!isReadOnly}
        style={[
          styles.input,
          multiline ? styles.multilineInput : styles.standardHeight,
          focused && { borderBottomColor: accentColor, borderBottomWidth: 1.5 },
          error ? { borderColor: '#E53935' } : null,
          isReadOnly ? { backgroundColor: '#F3F4F6', color: '#9CA3AF' } : null,
        ]}
      />
      {error ? (
        <AppText variant="caption" color="#E53935" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

// 3. FormNumberInput
interface FormNumberInputProps extends BaseInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  unit?: string; // Integrated inline unit
  accentColor?: string;
}

export function FormNumberInput({
  label,
  value,
  onChangeText,
  placeholder,
  unit,
  error,
  required,
  accentColor: propAccentColor,
}: FormNumberInputProps) {
  const theme = useAppThemeColor();
  const accentColor = propAccentColor ?? theme.accentColor;
  const [focused, setFocused] = React.useState(false);
  const isReadOnly = useAppSelector(selectIsFormReadOnly);

  return (
    <View style={styles.fieldContainer}>
      {renderFieldLabel(label, required)}
      <View
        style={[
          styles.inputContainerRow,
          styles.standardHeight,
          focused && { borderBottomColor: accentColor, borderBottomWidth: 1.5 },
          error ? { borderColor: '#E53935' } : null,
          isReadOnly ? { backgroundColor: '#F3F4F6' } : null,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={FormSheetColors.placeholder}
          keyboardType="decimal-pad"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          editable={!isReadOnly}
          style={[styles.flexInput, isReadOnly ? { color: '#9CA3AF' } : null]}
        />
        {unit ? (
          <View style={styles.unitBadge}>
            <AppText variant="caption" weight="800" color={FormSheetColors.label}>
              {unit}
            </AppText>
          </View>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color="#E53935" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

// 4. FormDateInput
interface FormDateInputProps extends BaseInputProps {
  value: Date;
  onPress: () => void;
}

export function FormDateInput({ label, value, onPress, error, required }: FormDateInputProps) {
  const isReadOnly = useAppSelector(selectIsFormReadOnly);
  return (
    <View style={styles.fieldContainer}>
      {renderFieldLabel(label, required)}
      <TouchableOpacity
        style={[styles.inputContainerRow, styles.standardHeight, isReadOnly ? { backgroundColor: '#F3F4F6' } : null]}
        onPress={onPress}
        activeOpacity={0.7}
        disabled={isReadOnly}
      >
        <Ionicons name="calendar-outline" size={17} color={FormSheetColors.label} style={styles.leftIcon} />
        <AppText variant="bodySmall" weight="600" color={isReadOnly ? '#9CA3AF' : FormSheetColors.text} style={styles.pickerText}>
          {value.toLocaleDateString()}
        </AppText>
        <Ionicons name="chevron-down" size={15} color={FormSheetColors.placeholder} />
      </TouchableOpacity>
      {error ? (
        <AppText variant="caption" color="#E53935" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

// 5. FormTimeInput
interface FormTimeInputProps extends BaseInputProps {
  value: Date;
  onPress: () => void;
}

export function FormTimeInput({ label, value, onPress, error, required }: FormTimeInputProps) {
  const formattedTime = value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isReadOnly = useAppSelector(selectIsFormReadOnly);
  return (
    <View style={styles.fieldContainer}>
      {renderFieldLabel(label, required)}
      <TouchableOpacity
        style={[styles.inputContainerRow, styles.standardHeight, isReadOnly ? { backgroundColor: '#F3F4F6' } : null]}
        onPress={onPress}
        activeOpacity={0.7}
        disabled={isReadOnly}
      >
        <Ionicons name="time-outline" size={17} color={FormSheetColors.label} style={styles.leftIcon} />
        <AppText variant="bodySmall" weight="600" color={isReadOnly ? '#9CA3AF' : FormSheetColors.text} style={styles.pickerText}>
          {formattedTime}
        </AppText>
        <Ionicons name="chevron-down" size={15} color={FormSheetColors.placeholder} />
      </TouchableOpacity>
      {error ? (
        <AppText variant="caption" color="#E53935" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

// 6. FormSelectInput
interface FormSelectInputProps extends BaseInputProps {
  valueLabel: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}

export function FormSelectInput({ label, valueLabel, onPress, icon = 'chevron-down', error, required }: FormSelectInputProps) {
  const isReadOnly = useAppSelector(selectIsFormReadOnly);
  return (
    <View style={styles.fieldContainer}>
      {renderFieldLabel(label, required)}
      <TouchableOpacity
        style={[styles.inputContainerRow, styles.standardHeight, isReadOnly ? { backgroundColor: '#F3F4F6' } : null]}
        onPress={onPress}
        activeOpacity={0.7}
        disabled={isReadOnly}
      >
        <AppText variant="bodySmall" weight="600" color={isReadOnly ? '#9CA3AF' : FormSheetColors.text} style={styles.pickerText}>
          {valueLabel}
        </AppText>
        <Ionicons name={icon} size={16} color={FormSheetColors.label} style={styles.rightIcon} />
      </TouchableOpacity>
      {error ? (
        <AppText variant="caption" color="#E53935" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

// 7. FormSegmentedControl
interface FormSegmentedControlProps extends BaseInputProps {
  options: { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
  accentColor?: string;
}

export function FormSegmentedControl({
  label,
  options,
  selected,
  onSelect,
  error,
  required,
  accentColor: propAccentColor,
}: FormSegmentedControlProps) {
  const theme = useAppThemeColor();
  const accentColor = propAccentColor ?? theme.accentColor;
  const isReadOnly = useAppSelector(selectIsFormReadOnly);
  return (
    <View style={styles.fieldContainer}>
      {renderFieldLabel(label, required)}
      <View style={[styles.segmentedContainer, isReadOnly ? { opacity: 0.65 } : null]}>
        {options.map((option) => {
          const isSelected = selected === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.segmentButton,
                isSelected && styles.segmentButtonActive,
                isSelected && { borderColor: accentColor },
              ]}
              onPress={() => onSelect(option.value)}
              activeOpacity={0.85}
              disabled={isReadOnly}
            >
              <AppText
                variant="caption"
                weight={isSelected ? '800' : '600'}
                color={isSelected ? accentColor : FormSheetColors.label}
                style={styles.segmentText}
              >
                {option.label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>
      {error ? (
        <AppText variant="caption" color="#E53935" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

// 8. FormToggleRow
interface FormToggleRowProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  accentColor?: string;
}

export function FormToggleRow({ label, value, onValueChange, icon, accentColor: propAccentColor }: FormToggleRowProps) {
  const theme = useAppThemeColor();
  const accentColor = propAccentColor ?? theme.accentColor;
  const isReadOnly = useAppSelector(selectIsFormReadOnly);
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleLeft}>
        {icon ? <Ionicons name={icon} size={18} color={FormSheetColors.label} /> : null}
        <AppText variant="bodySmall" weight="600" color={isReadOnly ? '#9CA3AF' : FormSheetColors.text}>
          {label}
        </AppText>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#E5E7EB', true: accentColor }}
        thumbColor={HomeTheme.white}
        ios_backgroundColor="#E5E7EB"
        disabled={isReadOnly}
      />
    </View>
  );
}

// 9. StickyActionFooter
interface StickyActionFooterProps {
  onSave: () => void;
  saveLabel: string;
  saving?: boolean;
  saveDisabled?: boolean;
  accentColor?: string;
}

export function StickyActionFooter({
  onSave,
  saveLabel,
  saving = false,
  saveDisabled = false,
}: StickyActionFooterProps) {
  return (
    <SafeAreaView
      edges={['bottom']}
      style={styles.stickyFooter}
    >
      <CustomButton
        title={saveLabel}
        onPress={onSave}
        isLoading={saving}
        disabled={saveDisabled || saving}
        style={styles.saveButtonCustom}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionIcon: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    letterSpacing: 0.8,
  },
  sectionBody: {
    gap: 10,
  },
  fieldContainer: {
    width: '100%',
    marginBottom: 4,
  },
  fieldLabel: {
    letterSpacing: 0.4,
    marginBottom: 7,
  },
  input: {
    width: '100%',
    backgroundColor: 'transparent',
    borderColor: FormSheetColors.inputBorder,
    borderBottomWidth: 1,
    paddingHorizontal: 2,
    fontSize: 15,
    color: FormSheetColors.text,
  },
  standardHeight: {
    height: 44,
  },
  multilineInput: {
    minHeight: 88,
    paddingTop: 12,
    paddingBottom: 12,
  },
  inputContainerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderColor: FormSheetColors.inputBorder,
    borderBottomWidth: 1,
    paddingHorizontal: 2,
    overflow: 'hidden',
  },
  flexInput: {
    flex: 1,
    height: 44,
    fontSize: 15,
    color: FormSheetColors.text,
  },
  unitBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
    justifyContent: 'center',
  },
  leftIcon: {
    marginRight: 10,
  },
  pickerText: {
    flex: 1,
  },
  rightIcon: {
    marginLeft: 8,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(45, 157, 110, 0.06)',
    borderRadius: 12,
    padding: 3,
    width: '100%',
  },
  segmentButton: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  segmentButtonActive: {
    backgroundColor: 'rgba(45, 157, 110, 0.10)',
  },
  segmentText: {
    fontSize: 13,
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    borderColor: FormSheetColors.inputBorder,
    borderBottomWidth: 1,
    paddingHorizontal: 2,
    height: 48,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stickyFooter: {
    backgroundColor: '#FFFDF9',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#EFE6D8',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 4 : 12,
  },
  saveButtonCustom: {
    width: '100%',
    height: 52,
    borderRadius: 14,
  },
  errorText: {
    marginTop: 4,
  },
});
