import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import dayjs from 'dayjs';

import { Screen } from '@/components/Screen';
import { SoftCard } from '@/components/SoftCard';
import { TagChip } from '@/components/TagChip';
import { useDiary } from '@/contexts/DiaryContext';
import { DiaryEntry } from '@/types/diary';

// 使用 dayjs 同步获取当前日期
const getTodayDate = () => dayjs().format('YYYY-MM-DD');

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface HomeScreenProps {
  onAddEntry: () => void;
  onViewEntry: (entry: DiaryEntry) => void;
}

export default function HomeScreen({ onAddEntry, onViewEntry }: HomeScreenProps) {
  const { entries, tags, datesWithEntries, refreshData, isLoading, syncStatus, isSyncing } = useDiary();
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [refreshing, setRefreshing] = useState(false);

  // 刷新数据
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  }, [refreshData]);

  // 聚焦时刷新
  useFocusEffect(
    useCallback(() => {
      refreshData();
    }, [refreshData])
  );

  // 日历标记
  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    
    // 标记有记录的日期
    datesWithEntries.forEach(date => {
      marks[date] = {
        marked: true,
        dotColor: '#6C63FF',
      };
    });

    // 选中日期
    marks[selectedDate] = {
      ...marks[selectedDate],
      selected: true,
      selectedColor: '#6C63FF',
    };

    return marks;
  }, [datesWithEntries, selectedDate]);

  // 选中日期的条目
  const selectedDateEntries = useMemo(() => {
    return entries
      .filter(entry => entry.date === selectedDate)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [entries, selectedDate]);

  // 日期选择
  const onDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
  };

  // 获取标签
  const getEntryTags = useCallback((entry: DiaryEntry) => {
    return entry.tags
      .map(tagId => tags.find(t => t.id === tagId))
      .filter(Boolean);
  }, [tags]);

  // 格式化日期显示
  const formatDateDisplay = () => {
    const date = dayjs(selectedDate);
    const today = dayjs();
    
    if (date.isSame(today, 'day')) {
      return { main: '今天', sub: date.format('M月D日 ddd') };
    } else if (date.isSame(today.subtract(1, 'day'), 'day')) {
      return { main: '昨天', sub: date.format('M月D日 ddd') };
    } else {
      return { main: date.format('M月D日'), sub: date.format('ddd') };
    }
  };

  const dateDisplay = formatDateDisplay();

  // 待同步数量
  const pendingCount = syncStatus.pending + syncStatus.error;

  return (
    <Screen style={styles.screen}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* 头部 */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>日记本</Text>
            <Text style={styles.subtitle}>记录生活，留住美好</Text>
          </View>
          {pendingCount > 0 && (
            <TouchableOpacity style={styles.syncBadge} onPress={onRefresh}>
              <LinearGradient
                colors={['#FDCB6E', '#F39C12']}
                style={styles.syncBadgeGradient}
              >
                <Feather name="cloud" size={14} color="#FFF" />
                <Text style={styles.syncBadgeText}>{pendingCount}</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
          {isSyncing && (
            <View style={styles.syncingIndicator}>
              <Feather name="loader" size={18} color="#6C63FF" />
            </View>
          )}
        </View>

        {/* 日历 */}
        <View style={styles.calendarContainer}>
          <SoftCard style={styles.calendarCard}>
            <Calendar
              current={selectedDate}
              onDayPress={onDayPress}
              markedDates={markedDates}
              theme={{
                backgroundColor: 'transparent',
                calendarBackground: 'transparent',
                textSectionTitleColor: '#636E72',
                selectedDayBackgroundColor: '#6C63FF',
                selectedDayTextColor: '#FFFFFF',
                todayTextColor: '#6C63FF',
                dayTextColor: '#2D3436',
                textDisabledColor: '#B2BEC3',
                dotColor: '#6C63FF',
                selectedDotColor: '#FFFFFF',
                arrowColor: '#6C63FF',
                monthTextColor: '#2D3436',
                textDayFontWeight: '400',
                textMonthFontWeight: '700',
                textDayHeaderFontWeight: '500',
                textDayFontSize: 14,
                textMonthFontSize: 16,
                textDayHeaderFontSize: 12,
              }}
              style={styles.calendar}
            />
          </SoftCard>
        </View>

        {/* 日期标题 */}
        <View style={styles.dateSection}>
          <Text style={styles.dateMain}>{dateDisplay.main}</Text>
          <Text style={styles.dateSub}>{dateDisplay.sub}</Text>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={onAddEntry}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#6C63FF', '#896BFF']}
              style={styles.addButtonGradient}
            >
              <Feather name="plus" size={20} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 当日记录列表 */}
        {selectedDateEntries.length === 0 ? (
          <View style={styles.emptyState}>
            <IconContainer icon="book-open" color="#B2BEC3" containerSize={64} />
            <Text style={styles.emptyText}>这一天还没有记录</Text>
            <Text style={styles.emptySubtext}>点击上方按钮开始记录</Text>
          </View>
        ) : (
          selectedDateEntries.map(entry => (
            <TouchableOpacity
              key={entry.id}
              onPress={() => onViewEntry(entry)}
              activeOpacity={0.9}
            >
              <SoftCard style={styles.entryCard}>
                {entry.photos.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.photosScroll}
                    contentContainerStyle={styles.photosContent}
                  >
                    {entry.photos.slice(0, 3).map((photo, index) => (
                      <Image
                        key={photo.id}
                        source={{ uri: photo.localUri }}
                        style={[
                          styles.photoThumb,
                          { width: SCREEN_WIDTH * 0.25 },
                        ]}
                        contentFit="cover"
                      />
                    ))}
                    {entry.photos.length > 3 && (
                      <View style={styles.morePhotos}>
                        <Text style={styles.morePhotosText}>+{entry.photos.length - 3}</Text>
                      </View>
                    )}
                  </ScrollView>
                )}
                {entry.content && (
                  <Text style={styles.entryContent} numberOfLines={3}>
                    {entry.content}
                  </Text>
                )}
                <View style={styles.entryFooter}>
                  <View style={styles.entryTags}>
                    {getEntryTags(entry).slice(0, 3).map(tag => (
                      <TagChip
                        key={tag!.id}
                        tag={tag!}
                        size="small"
                      />
                    ))}
                  </View>
                  <Text style={styles.entryTime}>
                    {dayjs(entry.createdAt).format('HH:mm')}
                  </Text>
                </View>
                {entry.syncStatus === 'pending' && (
                  <View style={styles.syncPendingBadge}>
                    <Feather name="cloud-off" size={12} color="#FDCB6E" />
                  </View>
                )}
              </SoftCard>
            </TouchableOpacity>
          ))
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>
    </Screen>
  );
}

// 本地IconContainer组件（避免重复导入问题）
function IconContainer({ icon, color, containerSize }: { icon: string; color: string; containerSize: number }) {
  return (
    <View
      style={{
        width: containerSize,
        height: containerSize,
        borderRadius: containerSize / 2,
        backgroundColor: `${color}20`,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
      }}
    >
      <Feather name={icon as any} size={containerSize * 0.4} color={color} />
    </View>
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
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2D3436',
  },
  subtitle: {
    fontSize: 14,
    color: '#636E72',
    marginTop: 4,
  },
  syncBadge: {
    marginTop: 4,
  },
  syncBadgeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  syncBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  syncingIndicator: {
    marginTop: 4,
  },
  calendarContainer: {
    marginBottom: 16,
  },
  calendarCard: {
    padding: 12,
  },
  calendar: {
    borderRadius: 12,
  },
  dateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  dateMain: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2D3436',
  },
  dateSub: {
    fontSize: 14,
    color: '#636E72',
    marginLeft: 8,
  },
  addButton: {
    marginLeft: 'auto',
    marginRight: 8,
  },
  addButtonGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3436',
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#636E72',
    marginTop: 4,
  },
  entryCard: {
    padding: 16,
  },
  photosScroll: {
    marginHorizontal: -4,
    marginBottom: 12,
  },
  photosContent: {
    paddingHorizontal: 4,
  },
  photoThumb: {
    height: 100,
    borderRadius: 12,
    marginHorizontal: 4,
  },
  morePhotos: {
    width: 100,
    height: 100,
    borderRadius: 12,
    marginHorizontal: 4,
    backgroundColor: '#E8E8EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  morePhotosText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#636E72',
  },
  entryContent: {
    fontSize: 14,
    color: '#2D3436',
    lineHeight: 22,
    marginBottom: 12,
  },
  entryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  entryTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  entryTime: {
    fontSize: 12,
    color: '#636E72',
  },
  syncPendingBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 4,
  },
  bottomPadding: {
    height: 40,
  },
});
