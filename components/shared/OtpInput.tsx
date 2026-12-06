import React, { useRef, useState, useEffect } from 'react';
import { View, TextInput, StyleSheet, NativeSyntheticEvent, TextInputKeyPressEventData } from 'react-native';
import { Palette, Radius } from '@/constants/theme';

interface OtpInputProps {
  value: string;
  onChange: (code: string) => void;
  length?: number;
  error?: string;
}

export function OtpInput({ value, onChange, length = 6, error }: OtpInputProps) {
  const inputs = useRef<Array<TextInput | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  // Split value into an array of characters
  const codeArray = value.split('').concat(Array(length).fill('')).slice(0, length);

  const handleChangeText = (text: string, index: number) => {
    const cleanText = text.replace(/\D/g, '');
    const latestArray = valueRef.current.split('').concat(Array(length).fill('')).slice(0, length);

    if (cleanText.length > 1) {
      // Handle paste or rapid multi-digit input starting from index (or 0 if full code)
      const chars = cleanText.slice(0, length).split('');
      const startAt = chars.length >= length ? 0 : index;
      const nextArray = [...latestArray];
      for (let i = 0; i < chars.length && startAt + i < length; i++) {
        nextArray[startAt + i] = chars[i];
      }
      const nextCode = nextArray.join('').slice(0, length);
      valueRef.current = nextCode;
      onChange(nextCode);
      const focusTarget = Math.min(startAt + chars.length, length - 1);
      inputs.current[focusTarget]?.focus();
      return;
    }

    const nextArray = [...latestArray];
    nextArray[index] = cleanText;
    const nextCode = nextArray.join('');
    valueRef.current = nextCode;
    onChange(nextCode);

    if (cleanText !== '' && index < length - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
    if (e.nativeEvent.key === 'Backspace') {
      const latestArray = valueRef.current.split('').concat(Array(length).fill('')).slice(0, length);
      if (latestArray[index] === '' && index > 0) {
        const nextArray = [...latestArray];
        nextArray[index - 1] = '';
        const nextCode = nextArray.join('');
        valueRef.current = nextCode;
        onChange(nextCode);
        inputs.current[index - 1]?.focus();
      }
    }
  };

  return (
    <View style={styles.container}>
      {Array.from({ length }).map((_, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            inputs.current[index] = ref;
          }}
          style={[
            styles.input,
            codeArray[index] !== '' && styles.inputFilled,
            focusedIndex === index && styles.inputFocused,
            !!error && styles.inputError,
          ]}
          value={codeArray[index]}
          onChangeText={(text) => handleChangeText(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          onFocus={() => setFocusedIndex(index)}
          onBlur={() => setFocusedIndex(null)}
          keyboardType="number-pad"
          maxLength={length}
          selectTextOnFocus
          textAlign="center"
          autoFocus={index === 0}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginVertical: 16,
    gap: 8,
  },
  input: {
    flex: 1,
    height: 52,
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderColor: '#D8CDBC',
    fontSize: 20,
    fontWeight: '600',
    color: '#2B2A28',
  },
  inputFilled: {
    borderColor: '#B9AFA2',
  },
  inputFocused: {
    borderColor: '#2D9D6E',
  },
  inputError: {
    borderColor: Palette.error,
  },
});
