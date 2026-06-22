import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
  Platform,
} from 'react-native';

interface SoftCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}

export function SoftCard({ children, style, onPress }: SoftCardProps) {
  if (onPress) {
    return (
      <TouchableOpacity 
        activeOpacity={0.9} 
        onPress={onPress}
        style={styles.touchable}
      >
        <View style={[styles.shadowDark, style]}>
          <View style={styles.shadowLight}>
            {children}
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.shadowDark, style]}>
      <View style={styles.shadowLight}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  touchable: {
    borderRadius: 24,
  },
  shadowDark: {
    ...Platform.select({
      ios: {
        shadowColor: '#D1D9E6',
        shadowOffset: { width: 6, height: 6 },
        shadowOpacity: 0.7,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
      web: {
        shadowColor: '#D1D9E6',
        shadowOffset: { width: 6, height: 6 },
        shadowOpacity: 0.7,
        shadowRadius: 8,
      },
    }),
    marginBottom: 16,
  },
  shadowLight: {
    ...Platform.select({
      ios: {
        shadowColor: '#FFFFFF',
        shadowOffset: { width: -6, height: -6 },
        shadowOpacity: 0.9,
        shadowRadius: 8,
      },
    }),
    backgroundColor: '#F0F0F3',
    borderRadius: 24,
    padding: 20,
  },
});
