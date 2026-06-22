import React from 'react';
import {
  TextInput,
  StyleSheet,
  View,
  TextInputProps,
  ViewStyle,
} from 'react-native';

interface SoftInputProps extends TextInputProps {
  containerStyle?: ViewStyle;
}

export function SoftInput({ containerStyle, style, ...props }: SoftInputProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      <TextInput
        placeholderTextColor="#B2BEC3"
        style={[styles.input, style]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#E8E8EB',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  input: {
    fontSize: 15,
    color: '#2D3436',
    padding: 0,
    margin: 0,
  },
});
