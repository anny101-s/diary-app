import { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Dimensions, TouchableOpacity } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { useSafeRouter } from '@/hooks/useSafeRouter';
import { Image } from 'expo-image';
import dayjs from 'dayjs';

import { Screen } from '@/components/Screen';
import { SoftCard } from '@/components/SoftCard';
import { TagChip } from '@/components/TagChip';
import { useDiary } from '@/contexts/DiaryContext';
import { DiaryEntry, Tag } from '@/types/diary';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function CalendarPage() {
  const router = useSafeRouter();
  const { entries, tags, datesWithEntries } = useDiary();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState<string>(dayjs().format('YYYY-MM'));

  // 日历标记
  const markedDates = useMemo(() => {
    const marks: Record<string, { marked?: boolean; dotColor?: string; selected?: boolean; selectedColor?: string }> = {};
    
    datesWithEntries.forEach((date: string) => {
      marks[date] = {
        marked: true,
        dotColor: '#6C63FF',
      };
    });

    if (selectedDate) {
      marks[selectedDate] = {
        ...marks[selectedDate],
        selected: true,
        selectedColor: '#6C63FF',
      };
    }

    return marks;
  }, [datesWithEntries, selectedDate]);

  // 选中日期的条目
  const selectedDateEntries = useMemo(() => {
    if (!selectedDate) return [];
    return entries
      .filter((entry: DiaryEntry) => entry.date === selectedDate)
      .sort((a: DiaryEntry, b: DiaryEntry) => b.createdAt - a.createdAt);
  }, [entries, selectedDate]);

  // 日期选择
  const onDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
  };

  // 月份变化
  const onMonthChange = (month: DateData) => {
    setCurrentMonth(month.dateString);
  };

  // 获取标签
  const getEntryTags = useCallback((entry: DiaryEntry): Tag[] => {
    return entry.tags
      .map((tagId: string) => tags.find((t: Tag) => t.id === tagId))
      .filter(Boolean) as Tag[];
  }, [tags]);

  // 查看条目
  const handleViewEntry = useCallback((entry: DiaryEntry) => {
    router.push('/editor', { entryId: entry.id });
  }, [router]);

  // 添加新条目
  const handleAddEntry = useCallback(() => {
    if (selectedDate) {
      router.push('/editor', { date: selectedDate });
    } else {
      router.push('/editor', {});
    }
  }, [router, selectedDate]);

  return (
    <Screen style={styles.screen}>
      {/* 日历 */}
      <View style={styles.calendarContainer}>
        <Calendar
          current={currentMonth}
          onDayPress={onDayPress}
          onMonthChange={onMonthChange}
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
      </View>

      {/* 选中日期的条目列表 */}
      <View style={styles.entriesContainer}>
        <View style={styles.entriesHeader}>
          <Text style={styles.entriesTitle}>
            {selectedDate 
              ? dayjs(selectedDate).format('M月D日 dddd') 
              : '选择一个日期查看记录'}
          </Text>
          {selectedDate && (
            <TouchableOpacity onPress={handleAddEntry}>
              <Text style={styles.addText}>+ 添加</Text>
            </TouchableOpacity>
          )}
        </View>

        {!selectedDate ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>点击日历上的日期</Text>
            <Text style={styles.emptySubtext}>查看该日期的日记记录</Text>
          </View>
        ) : selectedDateEntries.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>这一天还没有记录</Text>
            <TouchableOpacity onPress={handleAddEntry}>
              <Text style={styles.emptySubtext}>点击添加第一条记录</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={selectedDateEntries}
            keyExtractor={(item: DiaryEntry) => item.id}
            renderItem={({ item }: { item: DiaryEntry }) => (
              <TouchableOpacity onPress={() => handleViewEntry(item)} activeOpacity={0.9}>
                <SoftCard style={styles.entryCard}>
                  {item.photos.length > 0 && (
                    <FlatList
                      data={item.photos.slice(0, 3)}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      keyExtractor={(photo: { id: string }) => photo.id}
                      renderItem={({ item: photo }: { item: { id: string; localUri: string } }) => (
                        <Image
                          source={{ uri: photo.localUri }}
                          style={styles.photoThumb}
                          contentFit="cover"
                        />
                      )}
                      style={styles.photosScroll}
                    />
                  )}
                  {item.content && (
                    <Text style={styles.entryContent} numberOfLines={2}>
                      {item.content}
                    </Text>
                  )}
                  <View style={styles.entryFooter}>
                    <View style={styles.entryTags}>
                      {getEntryTags(item).slice(0, 3).map((tag: Tag) => (
                        <TagChip key={tag.id} tag={tag} size="small" />
                      ))}
                    </View>
                    <Text style={styles.entryTime}>
                      {dayjs(item.createdAt).format('HH:mm')}
                    </Text>
                  </View>
                </SoftCard>
              </TouchableOpacity>
            )}
            contentContainerStyle={styles.entriesList}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F0F0F3',
  },
  calendarContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#D1D9E6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 4,
  },
  calendar: {
    borderRadius: 12,
  },
  entriesContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  entriesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  entriesTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2D3436',
  },
  addText: {
    fontSize: 14,
    color: '#6C63FF',
    fontWeight: '600',
  },
  entriesList: {
    paddingBottom: 120,
  },
  entryCard: {
    padding: 16,
  },
  photosScroll: {
    marginHorizontal: -4,
    marginBottom: 8,
  },
  photoThumb: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  entryContent: {
    fontSize: 14,
    color: '#2D3436',
    lineHeight: 20,
    marginBottom: 8,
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
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 100,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3436',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#636E72',
    marginTop: 4,
  },
});
