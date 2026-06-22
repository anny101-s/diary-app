import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import dayjs from 'dayjs';
import * as FileSystem from 'expo-file-system/legacy';

// documentDirectory 和 cacheDirectory 是非标准属性，需要类型断言
const FileSystemAny = FileSystem as any;
const DOCUMENT_DIR = FileSystemAny.documentDirectory || FileSystemAny.cacheDirectory || '';

import { Screen } from '@/components/Screen';
import { SoftCard } from '@/components/SoftCard';
import { SoftInput } from '@/components/SoftInput';
import { TagChip } from '@/components/TagChip';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useDiary } from '@/contexts/DiaryContext';
import { DiaryEntry, Photo, Tag } from '@/types/diary';
import { generateId, getCurrentDate } from '@/utils/storage';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface EditorScreenProps {
  editingEntry?: DiaryEntry;
  defaultDate?: string;
  onSave: () => void;
  onCancel: () => void;
}

export default function EditorScreen({
  editingEntry,
  defaultDate,
  onSave,
  onCancel,
}: EditorScreenProps) {
  const { tags, addEntry, updateEntry, removeEntry } = useDiary();
  
  const [date, setDate] = useState<string>(editingEntry?.date || defaultDate || dayjs().format('YYYY-MM-DD'));
  const [photos, setPhotos] = useState<Photo[]>(editingEntry?.photos || []);
  const [content, setContent] = useState(editingEntry?.content || '');
  const [selectedTags, setSelectedTags] = useState<string[]>(editingEntry?.tags || []);
  const [saving, setSaving] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);

  const isEditing = !!editingEntry;

  // 请求权限
  const requestPermissions = async () => {
    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
    const mediaPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (cameraPermission.status !== 'granted' || mediaPermission.status !== 'granted') {
      Alert.alert('权限不足', '请在设置中开启相机和相册访问权限');
      return false;
    }
    return true;
  };

  // 拍照
  const takePhoto = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await addPhoto(result.assets[0].uri);
    }
  };

  // 从相册选择
  const pickFromGallery = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 9 - photos.length,
      quality: 0.8,
    });

    if (!result.canceled) {
      for (const asset of result.assets) {
        await addPhoto(asset.uri);
      }
    }
  };

  // 添加照片
  const addPhoto = async (uri: string) => {
    try {
      // 复制到应用目录
      const fileName = `photo_${generateId()}.jpg`;
      const destPath = `${DOCUMENT_DIR}photos/${fileName}`;
      
      // 确保目录存在
      const dirInfo = await FileSystem.getInfoAsync(`${DOCUMENT_DIR}photos`);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(`${DOCUMENT_DIR}photos`, { intermediates: true });
      }

      // 复制文件
      await FileSystem.copyAsync({ from: uri, to: destPath });

      const newPhoto: Photo = {
        id: generateId(),
        localUri: destPath,
      };

      setPhotos(prev => [...prev, newPhoto]);
    } catch (error) {
      console.error('Error adding photo:', error);
      Alert.alert('错误', '添加照片失败');
    }
  };

  // 删除照片
  const removePhoto = (photoId: string) => {
    Alert.alert('删除照片', '确定要删除这张照片吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => {
          setPhotos(prev => prev.filter(p => p.id !== photoId));
        },
      },
    ]);
  };

  // 切换标签
  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  // 保存
  const handleSave = async () => {
    if (!content.trim() && photos.length === 0) {
      Alert.alert('提示', '请添加文字或照片');
      return;
    }

    setSaving(true);
    try {
      const now = Date.now();
      const entry: DiaryEntry = {
        id: editingEntry?.id || generateId(),
        date,
        createdAt: editingEntry?.createdAt || now,
        updatedAt: now,
        photos,
        content: content.trim(),
        tags: selectedTags,
        syncStatus: 'pending',
      };

      if (isEditing) {
        await updateEntry(entry);
      } else {
        await addEntry(entry);
      }

      onSave();
    } catch (error) {
      console.error('Error saving entry:', error);
      Alert.alert('错误', '保存失败');
    } finally {
      setSaving(false);
    }
  };

  // 删除
  const handleDelete = () => {
    if (!editingEntry) return;

    Alert.alert('删除记录', '确定要删除这条日记吗？此操作不可恢复。', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          await removeEntry(editingEntry.id);
          onSave();
        },
      },
    ]);
  };

  // 选中的标签对象
  const selectedTagObjects = tags.filter(t => selectedTags.includes(t.id));

  return (
    <Screen style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* 头部 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} style={styles.headerButton}>
            <Feather name="x" size={24} color="#2D3436" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isEditing ? '编辑日记' : '新日记'}
          </Text>
          <TouchableOpacity onPress={handleSave} style={styles.headerButton} disabled={saving}>
            {saving ? (
              <Feather name="loader" size={24} color="#6C63FF" />
            ) : (
              <Feather name="check" size={24} color="#6C63FF" />
            )}
          </TouchableOpacity>
        </View>

        {/* 日期 */}
        <View style={styles.dateRow}>
          <Feather name="calendar" size={18} color="#636E72" />
          <Text style={styles.dateText}>{dayjs(date).format('YYYY年M月D日 dddd')}</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 照片区域 */}
          <View style={styles.photosSection}>
            <View style={styles.photosGrid}>
              {photos.map(photo => (
                <TouchableOpacity
                  key={photo.id}
                  style={styles.photoItem}
                  onPress={() => removePhoto(photo.id)}
                  activeOpacity={0.9}
                >
                  <Image source={{ uri: photo.localUri }} style={styles.photoImage} />
                  <View style={styles.photoRemove}>
                    <Feather name="x" size={14} color="#FFFFFF" />
                  </View>
                </TouchableOpacity>
              ))}
              
              {photos.length < 9 && (
                <View style={styles.photoActions}>
                  <TouchableOpacity style={styles.photoActionButton} onPress={takePhoto}>
                    <LinearGradient
                      colors={['#6C63FF', '#896BFF']}
                      style={styles.actionGradient}
                    >
                      <Feather name="camera" size={24} color="#FFFFFF" />
                    </LinearGradient>
                    <Text style={styles.actionText}>拍照</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.photoActionButton} onPress={pickFromGallery}>
                    <View style={styles.galleryGradient}>
                      <Feather name="image" size={24} color="#6C63FF" />
                    </View>
                    <Text style={styles.actionText}>相册</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* 文字输入 */}
          <SoftCard style={styles.contentCard}>
            <TextInput
              style={styles.contentInput}
              placeholder="写下今天的感悟..."
              placeholderTextColor="#B2BEC3"
              multiline
              value={content}
              onChangeText={setContent}
              textAlignVertical="top"
            />
          </SoftCard>

          {/* 标签选择 */}
          <View style={styles.tagsSection}>
            <View style={styles.tagsSectionHeader}>
              <Text style={styles.sectionTitle}>标签</Text>
              <TouchableOpacity onPress={() => setShowTagPicker(!showTagPicker)}>
                <Text style={styles.editTagsText}>
                  {showTagPicker ? '完成' : '编辑'}
                </Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.selectedTags}>
              {selectedTagObjects.length === 0 ? (
                <Text style={styles.noTagsText}>点击下方选择标签</Text>
              ) : (
                selectedTagObjects.map(tag => (
                  <TagChip
                    key={tag.id}
                    tag={tag}
                    selected
                    onRemove={() => toggleTag(tag.id)}
                  />
                ))
              )}
            </View>

            {showTagPicker && (
              <View style={styles.tagPicker}>
                {tags.map(tag => (
                  <TagChip
                    key={tag.id}
                    tag={tag}
                    selected={selectedTags.includes(tag.id)}
                    onPress={() => toggleTag(tag.id)}
                  />
                ))}
              </View>
            )}
          </View>

          {/* 操作按钮 */}
          <View style={styles.actions}>
            <PrimaryButton
              title={isEditing ? '保存修改' : '保存日记'}
              onPress={handleSave}
              loading={saving}
            />
            {isEditing && (
              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
                <Text style={styles.deleteText}>删除此记录</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F0F0F3',
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8EB',
  },
  headerButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3436',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    color: '#636E72',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  photosSection: {
    marginBottom: 20,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  photoItem: {
    width: (SCREEN_WIDTH - 40 - 24) / 3,
    height: (SCREEN_WIDTH - 40 - 24) / 3,
    margin: 6,
    borderRadius: 12,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: '100%',
  },
  photoRemove: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoActions: {
    width: (SCREEN_WIDTH - 40 - 24) / 3,
    height: (SCREEN_WIDTH - 40 - 24) / 3,
    margin: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoActionButton: {
    alignItems: 'center',
    marginVertical: 8,
  },
  actionGradient: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  galleryGradient: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F0F3',
  },
  actionText: {
    fontSize: 12,
    color: '#636E72',
    marginTop: 4,
  },
  contentCard: {
    marginBottom: 20,
    padding: 16,
  },
  contentInput: {
    minHeight: 120,
    fontSize: 15,
    color: '#2D3436',
    lineHeight: 24,
  },
  tagsSection: {
    marginBottom: 20,
  },
  tagsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2D3436',
  },
  editTagsText: {
    fontSize: 14,
    color: '#6C63FF',
  },
  selectedTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  noTagsText: {
    fontSize: 14,
    color: '#B2BEC3',
  },
  tagPicker: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E8E8EB',
  },
  actions: {
    marginTop: 20,
    gap: 16,
  },
  deleteButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  deleteText: {
    fontSize: 14,
    color: '#FF6B6B',
  },
});
