import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';

import { Screen } from '@/components/Screen';
import { SoftCard } from '@/components/SoftCard';
import { SoftInput } from '@/components/SoftInput';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useDiary } from '@/contexts/DiaryContext';
import { Tag } from '@/types/diary';
import { generateId } from '../../utils/storage';

const TAG_COLORS = [
  '#FF6584', '#6C63FF', '#00B894', '#FDCB6E', '#00CEC9', '#E17055',
  '#FD79A8', '#A29BFE', '#55A3FF', '#FF9F43', '#EE5A24', '#009432',
];

interface TagsScreenProps {
  filterTagId?: string;
  onFilterChange?: (tagId: string | null) => void;
}

export default function TagsScreen({ filterTagId, onFilterChange }: TagsScreenProps) {
  const { tags, entries, addTag, updateTag, removeTag } = useDiary();
  const [showModal, setShowModal] = useState(false);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState(TAG_COLORS[0]);

  // 获取标签使用数量
  const getTagUsageCount = useCallback((tagId: string) => {
    return entries.filter(e => e.tags.includes(tagId)).length;
  }, [entries]);

  // 打开编辑弹窗
  const openEditModal = (tag?: Tag) => {
    if (tag) {
      setEditingTag(tag);
      setTagName(tag.name);
      setTagColor(tag.color);
    } else {
      setEditingTag(null);
      setTagName('');
      setTagColor(TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)]);
    }
    setShowModal(true);
  };

  // 保存标签
  const handleSaveTag = async () => {
    if (!tagName.trim()) {
      Alert.alert('提示', '请输入标签名称');
      return;
    }

    const tag: Tag = {
      id: editingTag?.id || generateId(),
      name: tagName.trim(),
      color: tagColor,
      createdAt: editingTag?.createdAt || Date.now(),
    };

    if (editingTag) {
      await updateTag(tag);
    } else {
      await addTag(tag);
    }

    setShowModal(false);
    setTagName('');
    setEditingTag(null);
  };

  // 删除标签
  const handleDeleteTag = (tag: Tag) => {
    const usageCount = getTagUsageCount(tag.id);
    
    Alert.alert(
      '删除标签',
      `确定要删除「${tag.name}」吗？${usageCount > 0 ? `该标签被 ${usageCount} 条记录使用。` : ''}`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            await removeTag(tag.id);
            if (filterTagId === tag.id && onFilterChange) {
              onFilterChange(null);
            }
          },
        },
      ]
    );
  };

  // 选择标签进行筛选
  const handleSelectTag = (tag: Tag) => {
    if (onFilterChange) {
      onFilterChange(filterTagId === tag.id ? null : tag.id);
    }
  };

  return (
    <Screen style={styles.screen}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 头部 */}
        <View style={styles.header}>
          <Text style={styles.title}>标签管理</Text>
          <TouchableOpacity 
            style={styles.addTagButton}
            onPress={() => openEditModal()}
          >
            <LinearGradient
              colors={['#6C63FF', '#896BFF']}
              style={styles.addButtonGradient}
            >
              <Feather name="plus" size={18} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 筛选说明 */}
        {filterTagId && (
          <View style={styles.filterBanner}>
            <Text style={styles.filterText}>
              当前筛选：{tags.find(t => t.id === filterTagId)?.name}
            </Text>
            <TouchableOpacity onPress={() => onFilterChange?.(null)}>
              <Text style={styles.clearFilterText}>清除筛选</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 标签列表 */}
        <View style={styles.tagsList}>
          {tags.map(tag => {
            const isFiltered = filterTagId === tag.id;
            const usageCount = getTagUsageCount(tag.id);

            return (
              <TouchableOpacity
                key={tag.id}
                onPress={() => handleSelectTag(tag)}
                onLongPress={() => openEditModal(tag)}
                activeOpacity={0.9}
              >
                <SoftCard style={isFiltered ? [styles.tagCard, styles.tagCardFiltered as any] : styles.tagCard as any}>
                  <View style={styles.tagCardContent}>
                    <View style={[styles.tagDot, { backgroundColor: tag.color }]} />
                    <View style={styles.tagInfo}>
                      <Text style={styles.tagName}>{tag.name}</Text>
                      <Text style={styles.tagUsage}>
                        {usageCount} 条记录
                      </Text>
                    </View>
                    <View style={styles.tagActions}>
                      {isFiltered && (
                        <View style={[styles.filterBadge, { backgroundColor: tag.color }]}>
                          <Feather name="check" size={12} color="#FFFFFF" />
                        </View>
                      )}
                      <TouchableOpacity
                        onPress={() => openEditModal(tag)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Feather name="edit-2" size={18} color="#636E72" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteTag(tag)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={styles.deleteButton}
                      >
                        <Feather name="trash-2" size={18} color="#FF6B6B" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </SoftCard>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 空状态 */}
        {tags.length === 0 && (
          <View style={styles.emptyState}>
            <Feather name="tag" size={48} color="#B2BEC3" />
            <Text style={styles.emptyText}>还没有标签</Text>
            <Text style={styles.emptySubtext}>点击右上角添加标签</Text>
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* 标签编辑弹窗 */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingTag ? '编辑标签' : '新建标签'}
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Feather name="x" size={24} color="#636E72" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>标签名称</Text>
              <SoftInput
                value={tagName}
                onChangeText={setTagName}
                placeholder="输入标签名称"
                maxLength={10}
              />

              <Text style={[styles.inputLabel, { marginTop: 20 }]}>选择颜色</Text>
              <View style={styles.colorPicker}>
                {TAG_COLORS.map(color => (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setTagColor(color)}
                    style={[
                      styles.colorOption,
                      { backgroundColor: color },
                      tagColor === color && styles.colorOptionSelected,
                    ]}
                  >
                    {tagColor === color && (
                      <Feather name="check" size={16} color="#FFFFFF" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { marginTop: 20 }]}>预览</Text>
              <View style={styles.preview}>
                <View style={[styles.previewTag, { backgroundColor: `${tagColor}20`, borderColor: tagColor }]}>
                  <Text style={[styles.previewTagText, { color: tagColor }]}>
                    {tagName || '标签名'}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.modalFooter}>
              <PrimaryButton
                title={editingTag ? '保存修改' : '创建标签'}
                onPress={handleSaveTag}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F0F0F3',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2D3436',
  },
  addButtonGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addTagButton: {
    padding: 4,
  },
  filterBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#6C63FF20',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  filterText: {
    fontSize: 14,
    color: '#6C63FF',
    fontWeight: '600',
  },
  clearFilterText: {
    fontSize: 14,
    color: '#6C63FF',
  },
  tagsList: {
    gap: 12,
  },
  tagCard: {
    padding: 16,
  },
  tagCardFiltered: {
    borderWidth: 2,
    borderColor: '#6C63FF',
  },
  tagCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  tagInfo: {
    flex: 1,
  },
  tagName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3436',
  },
  tagUsage: {
    fontSize: 12,
    color: '#636E72',
    marginTop: 2,
  },
  tagActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  filterBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    marginLeft: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2D3436',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#636E72',
    marginTop: 8,
  },
  bottomPadding: {
    height: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3436',
  },
  modalBody: {
    padding: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#636E72',
    marginBottom: 8,
  },
  colorPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  preview: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  previewTag: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  previewTagText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalFooter: {
    paddingHorizontal: 24,
  },
});
