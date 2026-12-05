import React, { useState } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Platform,
  ViewStyle,
  TextInputProps,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '../ui/AppText';
import { Palette, Spacing } from '../../constants/theme';

type AuthFieldIcon =
  | 'person-outline'
  | 'mail-outline'
  | 'lock-closed-outline'
  | 'keypad-outline';

interface AuthTextFieldProps
  extends Pick<
    TextInputProps,
    'value' | 'onChangeText' | 'keyboardType' | 'secureTextEntry' | 'autoCapitalize' | 'maxLength' | 'editable'
  > {
  placeholder: string;
  icon: AuthFieldIcon;
  label?: string;
  required?: boolean;
  compact?: boolean;
  error?: string;
  style?: ViewStyle;
  showPasswordToggle?: boolean;
}

export function AuthTextField({
  placeholder,
  icon,
  label,
  required,
  value,
  onChangeText,
  keyboardType,
  secureTextEntry,
  autoCapitalize = 'none',
  compact = false,
  error,
  style,
  maxLength,
  editable = true,
  showPasswordToggle = false,
}: AuthTextFieldProps) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  
  const isPassword = Boolean(secureTextEntry);
  const masked = isPassword && !passwordVisible;

  return (
    <View style={[styles.wrapper, compact && styles.wrapperCompact, style]}>
      {label ? (
        <AppText variant="caption" weight="600" color="#8A8178" style={styles.fieldLabel}>
          {label}
          {required ? <AppText variant="caption" weight="600" color="#C07A72"> *</AppText> : null}
        </AppText>
      ) : null}
      <View
        style={[
          styles.container,
          compact && styles.containerCompact,
          isFocused ? styles.containerFocused : null,
          error ? styles.containerError : null,
        ]}
      >
        <Ionicons 
          name={icon} 
          size={18} 
          color={error ? '#C62828' : isFocused ? '#2D9D6E' : '#A39A8E'} 
          style={styles.icon} 
        />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={required && !label ? `${placeholder} *` : placeholder}
          placeholderTextColor={Palette.gray[400]}
          keyboardType={keyboardType}
          secureTextEntry={masked}
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          editable={editable}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={styles.input}
        />
        {isPassword && showPasswordToggle ? (
          <TouchableOpacity
            onPress={() => setPasswordVisible((prev) => !prev)}
            hitSlop={10}
            accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
          >
            <Ionicons
              name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={Palette.gray[400]}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color="#C62828" style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.md,
  },
  wrapperCompact: {
    marginBottom: Spacing.sm,
  },
  fieldLabel: {
    marginBottom: 6,
    marginLeft: 2,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    backgroundColor: 'transparent',
    paddingHorizontal: 2,
    borderBottomWidth: 1,
    borderColor: '#D8CDBC',
  },
  containerCompact: {
    height: 46,
  },
  containerFocused: {
    borderColor: '#2D9D6E',
  },
  containerError: {
    borderColor: '#EF9A9A',
  },
  icon: {
    marginRight: Spacing.sm,
  },
  errorText: {
    marginTop: Spacing.xs,
    marginLeft: Spacing.sm,
    fontWeight: '600',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#2B2A28',
    fontWeight: '500',
    paddingVertical: 0,
  },
});
