import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import dayjs from 'dayjs';

import { Screen } from '@/components/Screen';
import { SoftCard } from '@/components/SoftCard';
import { SoftInput } from '@/components/SoftInput';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useDiary } from '@/contexts/DiaryContext';
import {
  getWebDAVConfig,
  saveWebDAVConfig,
  clearWebDAVConfig,
  getLastSyncTime,
  clearAllData,
} from '../../utils/storage';
import { testWebDAVConnection, performSync } from '../../services/webdav';

interface SettingsScreenProps {
  onNavigateToTags?: () => void;
}

export default function SettingsScreen({ onNavigateToTags }: SettingsScreenProps) {
  const { syncStatus, refreshData, isSyncing, sync } = useDiary();
  
  const [serverUrl, setServerUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [hasConfig, setHasConfig] = useState(false);
  const [testing, setTesting] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<number | undefined>();
  const [showPassword, setShowPassword] = useState(false);

  // 加载配置
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    const config = await getWebDAVConfig();
    if (config) {
      setServerUrl(config.serverUrl);
      setUsername(config.username);
      setHasConfig(true);
    }
    const syncTime = await getLastSyncTime();
    setLastSyncTime(syncTime);
  };

  // 测试连接
  const handleTestConnection = async () => {
    if (!serverUrl.trim() || !username.trim() || !password.trim()) {
      Alert.alert('提示', '请填写完整的WebDAV配置信息');
      return;
    }

    setTesting(true);
    try {
      const result = await testWebDAVConnection(serverUrl, username, password);
      if (result.success) {
        Alert.alert('连接成功', 'WebDAV服务器连接正常');
      } else {
        Alert.alert('连接失败', result.error || '无法连接到WebDAV服务器');
      }
    } finally {
      setTesting(false);
    }
  };

  // 保存配置
  const handleSaveConfig = async () => {
    if (!serverUrl.trim() || !username.trim() || !password.trim()) {
      Alert.alert('提示', '请填写完整的WebDAV配置信息');
      return;
    }

    try {
      await saveWebDAVConfig({
        serverUrl: serverUrl.trim(),
        username: username.trim(),
        password: password.trim(),
      });
      setHasConfig(true);
      setPassword(''); // 清空密码字段
      Alert.alert('保存成功', 'WebDAV配置已保存');
    } catch (error) {
      Alert.alert('错误', '保存配置失败');
    }
  };

  // 清除配置
  const handleClearConfig = () => {
    Alert.alert(
      '清除配置',
      '确定要清除WebDAV配置吗？本地数据将保留。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清除',
          style: 'destructive',
          onPress: async () => {
            await clearWebDAVConfig();
            setServerUrl('');
            setUsername('');
            setPassword('');
            setHasConfig(false);
          },
        },
      ]
    );
  };

  // 执行同步
  const handleSync = async () => {
    const result = await sync();
    if (result.success) {
      const syncTime = await getLastSyncTime();
      setLastSyncTime(syncTime);
      Alert.alert('同步完成', `成功同步 ${result.syncedCount} 条记录`);
    } else {
      Alert.alert('同步失败', result.error || '同步过程中出现错误');
    }
  };

  // 清除所有数据
  const handleClearData = () => {
    Alert.alert(
      '清除所有数据',
      '确定要清除所有日记数据吗？此操作不可恢复！',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清除',
          style: 'destructive',
          onPress: async () => {
            await clearAllData();
            await refreshData();
            Alert.alert('已清除', '所有数据已清除');
          },
        },
      ]
    );
  };

  const pendingCount = syncStatus.pending + syncStatus.error;

  return (
    <Screen style={styles.screen}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 头部 */}
        <View style={styles.header}>
          <Text style={styles.title}>设置</Text>
        </View>

        {/* 同步状态卡片 */}
        <SoftCard style={styles.syncCard}>
          <View style={styles.syncCardHeader}>
            <View style={styles.syncIconContainer}>
              <Feather name="cloud" size={24} color="#6C63FF" />
            </View>
            <View style={styles.syncInfo}>
              <Text style={styles.syncTitle}>云端同步</Text>
              <Text style={styles.syncSubtitle}>
                {lastSyncTime
                  ? `上次同步: ${dayjs(lastSyncTime).format('MM/DD HH:mm')}`
                  : '尚未同步过'}
              </Text>
            </View>
            {isSyncing ? (
              <View style={styles.syncingIndicator}>
                <Feather name="loader" size={20} color="#6C63FF" />
              </View>
            ) : pendingCount > 0 ? (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingBadgeText}>{pendingCount}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.syncStats}>
            <View style={styles.syncStatItem}>
              <Text style={styles.syncStatValue}>{syncStatus.total}</Text>
              <Text style={styles.syncStatLabel}>总记录</Text>
            </View>
            <View style={styles.syncStatDivider} />
            <View style={styles.syncStatItem}>
              <Text style={[styles.syncStatValue, { color: '#00B894' }]}>{syncStatus.synced}</Text>
              <Text style={styles.syncStatLabel}>已同步</Text>
            </View>
            <View style={styles.syncStatDivider} />
            <View style={styles.syncStatItem}>
              <Text style={[styles.syncStatValue, { color: '#FDCB6E' }]}>{syncStatus.pending}</Text>
              <Text style={styles.syncStatLabel}>待同步</Text>
            </View>
          </View>

          {hasConfig && (
            <PrimaryButton
              title={isSyncing ? '同步中...' : '立即同步'}
              onPress={handleSync}
              loading={isSyncing}
              disabled={!hasConfig || pendingCount === 0}
              style={styles.syncButton}
            />
          )}
        </SoftCard>

        {/* WebDAV配置 */}
        <Text style={styles.sectionTitle}>WebDAV 配置</Text>
        <SoftCard style={styles.configCard}>
          <Text style={styles.configHint}>
            配置坚果云或其他支持WebDAV的云存储服务
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>服务器地址</Text>
            <SoftInput
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="https://dav.jianguoyun.com/dav/"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>用户名</Text>
            <SoftInput
              value={username}
              onChangeText={setUsername}
              placeholder="输入用户名"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>密码</Text>
            <View style={styles.passwordContainer}>
              <SoftInput
                value={password}
                onChangeText={setPassword}
                placeholder={hasConfig ? '已保存，请输入新密码修改' : '输入密码'}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                containerStyle={styles.passwordInput}
              />
              <TouchableOpacity
                style={styles.showPasswordButton}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Feather
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#636E72"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.configActions}>
            <PrimaryButton
              title="测试连接"
              onPress={handleTestConnection}
              variant="secondary"
              loading={testing}
              style={styles.testButton}
            />
            <PrimaryButton
              title="保存配置"
              onPress={handleSaveConfig}
              style={styles.saveButton}
            />
          </View>

          {hasConfig && (
            <TouchableOpacity
              style={styles.clearConfigButton}
              onPress={handleClearConfig}
            >
              <Text style={styles.clearConfigText}>清除配置</Text>
            </TouchableOpacity>
          )}
        </SoftCard>

        {/* 其他设置 */}
        <Text style={styles.sectionTitle}>其他</Text>
        <SoftCard>
          <TouchableOpacity style={styles.menuItem} onPress={onNavigateToTags}>
            <View style={styles.menuItemLeft}>
              <Feather name="tag" size={20} color="#6C63FF" />
              <Text style={styles.menuItemText}>标签管理</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#B2BEC3" />
          </TouchableOpacity>

          <View style={styles.menuItemDivider} />

          <TouchableOpacity style={styles.menuItem} onPress={handleClearData}>
            <View style={styles.menuItemLeft}>
              <Feather name="trash-2" size={20} color="#FF6B6B" />
              <Text style={[styles.menuItemText, { color: '#FF6B6B' }]}>
                清除所有数据
              </Text>
            </View>
          </TouchableOpacity>
        </SoftCard>

        {/* 关于 */}
        <View style={styles.aboutSection}>
          <Text style={styles.aboutText}>日记本 v1.0.0</Text>
          <Text style={styles.aboutSubtext}>记录生活，留住美好</Text>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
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
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2D3436',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2D3436',
    marginBottom: 12,
    marginTop: 8,
  },
  syncCard: {
    padding: 20,
  },
  syncCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  syncIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(108, 99, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  syncInfo: {
    flex: 1,
    marginLeft: 12,
  },
  syncTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2D3436',
  },
  syncSubtitle: {
    fontSize: 12,
    color: '#636E72',
    marginTop: 2,
  },
  syncingIndicator: {
    padding: 8,
  },
  pendingBadge: {
    backgroundColor: '#FDCB6E',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pendingBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  syncStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    backgroundColor: '#F0F0F3',
    borderRadius: 12,
    marginBottom: 16,
  },
  syncStatItem: {
    alignItems: 'center',
  },
  syncStatValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2D3436',
  },
  syncStatLabel: {
    fontSize: 12,
    color: '#636E72',
    marginTop: 4,
  },
  syncStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#E8E8EB',
  },
  syncButton: {
    marginTop: 4,
  },
  configCard: {
    padding: 20,
  },
  configHint: {
    fontSize: 13,
    color: '#636E72',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#636E72',
    marginBottom: 8,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
  },
  showPasswordButton: {
    position: 'absolute',
    right: 16,
    padding: 4,
  },
  configActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  testButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
  clearConfigButton: {
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E8E8EB',
  },
  clearConfigText: {
    fontSize: 14,
    color: '#FF6B6B',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuItemText: {
    fontSize: 15,
    color: '#2D3436',
  },
  menuItemDivider: {
    height: 1,
    backgroundColor: '#E8E8EB',
  },
  aboutSection: {
    alignItems: 'center',
    marginTop: 32,
  },
  aboutText: {
    fontSize: 14,
    color: '#636E72',
  },
  aboutSubtext: {
    fontSize: 12,
    color: '#B2BEC3',
    marginTop: 4,
  },
  bottomPadding: {
    height: 40,
  },
});
