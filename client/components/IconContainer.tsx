import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';

interface IconContainerProps {
  icon: string;
  color?: string;
  size?: number;
  containerSize?: number;
  style?: ViewStyle;
  type?: 'primary' | 'secondary' | 'success';
}

export function IconContainer({
  icon,
  color = '#6C63FF',
  size = 22,
  containerSize = 48,
  style,
  type = 'primary',
}: IconContainerProps) {
  const bgColors = {
    primary: 'rgba(108, 99, 255, 0.12)',
    secondary: 'rgba(255, 101, 132, 0.12)',
    success: 'rgba(0, 184, 148, 0.12)',
  };

  return (
    <View
      style={[
        styles.container,
        {
          width: containerSize,
          height: containerSize,
          borderRadius: containerSize / 2,
          backgroundColor: bgColors[type],
        },
        style,
      ]}
    >
      <Feather name={icon as any} size={size} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
