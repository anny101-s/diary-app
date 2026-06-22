import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Tag } from '../types/diary';

interface TagChipProps {
  tag: Tag;
  selected?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
  size?: 'small' | 'medium';
  style?: ViewStyle;
}

export function TagChip({ 
  tag, 
  selected = false, 
  onPress, 
  onRemove,
  size = 'medium',
  style 
}: TagChipProps) {
  const isSmall = size === 'small';
  
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.container,
        isSmall && styles.containerSmall,
        {
          backgroundColor: selected 
            ? `${tag.color}20` 
            : `${tag.color}10`,
          borderColor: selected ? tag.color : 'transparent',
        },
        style,
      ]}
    >
      <View style={styles.content}>
        {tag.icon && (
          <Feather 
            name={tag.icon as any} 
            size={isSmall ? 12 : 14} 
            color={tag.color} 
            style={styles.icon}
          />
        )}
        <Text 
          style={[
            styles.text,
            isSmall && styles.textSmall,
            { color: tag.color }
          ]}
        >
          {tag.name}
        </Text>
      </View>
      {onRemove && (
        <TouchableOpacity 
          onPress={onRemove}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="x" size={isSmall ? 10 : 12} color={tag.color} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
  },
  containerSmall: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
  },
  textSmall: {
    fontSize: 11,
  },
});
