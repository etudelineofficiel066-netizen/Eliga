import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
  Platform,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/lib/auth-context';
import { searchChampionships, Championship, joinChampionship } from '@/lib/storage';
import Colors from '@/constants/colors';

const C = Colors.dark;

const PLATFORM_FILTERS = ['All', 'PS', 'Xbox', 'PC', 'Mobile'];
const STATUS_FILTERS = ['All', 'preparation', 'active', 'completed'];

export default function ChampionshipsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [query, setQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const results = await searchChampionships({
      query: query || undefined,
      platform: platformFilter !== 'All' ? platformFilter : undefined,
      status: statusFilter !== 'All' ? statusFilter : undefined,
    });
    setChampionships(results);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [query, platformFilter, statusFilter])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleJoin = async (champ: Championship) => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    try {
      await joinChampionship(champ.id, user.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadData();
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const getPlatformIcon = (p: string) => {
    switch (p) {
      case 'PS': return 'playstation';
      case 'Xbox': return 'microsoft-xbox';
      case 'PC': return 'desktop-tower-monitor';
      case 'Mobile': return 'cellphone';
      default: return 'earth';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 16 }]}>
        <Text style={styles.title}>Discover</Text>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/championship/create');
          }}
        >
          <Ionicons name="add-circle" size={28} color={C.primary} />
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={C.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search championships..."
          placeholderTextColor={C.textMuted}
          value={query}
          onChangeText={setQuery}
        />
        {!!query && (
          <Pressable onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={20} color={C.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterRow}
        contentContainerStyle={styles.filterContent}
      >
        {PLATFORM_FILTERS.map((p) => (
          <Pressable
            key={p}
            onPress={() => {
              setPlatformFilter(p);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={[styles.filterChip, platformFilter === p && styles.filterChipActive]}
          >
            {p !== 'All' ? (
              <MaterialCommunityIcons
                name={getPlatformIcon(p) as any}
                size={14}
                color={platformFilter === p ? C.background : C.textSecondary}
              />
            ) : null}
            <Text style={[styles.filterText, platformFilter === p && styles.filterTextActive]}>
              {p}
            </Text>
          </Pressable>
        ))}
        <View style={styles.filterDivider} />
        {STATUS_FILTERS.map((s) => (
          <Pressable
            key={s}
            onPress={() => {
              setStatusFilter(s);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={[styles.filterChip, statusFilter === s && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, statusFilter === s && styles.filterTextActive]}>
              {s === 'All' ? 'Status' : s === 'preparation' ? 'Prep' : s === 'active' ? 'Live' : 'Done'}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.list}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {championships.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="trophy-outline" size={56} color={C.textMuted} />
            <Text style={styles.emptyTitle}>No championships found</Text>
            <Text style={styles.emptySubtitle}>Try adjusting your filters or create one!</Text>
          </View>
        ) : (
          championships.map((champ) => {
            const isJoined = user ? champ.playerIds.includes(user.id) : false;
            const isFull = champ.playerIds.length >= champ.maxPlayers;
            const isOrganizer = user?.id === champ.organizerId;

            return (
              <Pressable
                key={champ.id}
                onPress={() => router.push({ pathname: '/championship/[id]', params: { id: champ.id } })}
                style={({ pressed }) => [styles.champCard, { opacity: pressed ? 0.9 : 1 }]}
              >
                <View style={styles.champHeader}>
                  <View style={styles.champTitleRow}>
                    <Text style={styles.champName} numberOfLines={1}>{champ.name}</Text>
                    {champ.visibility === 'private' && (
                      <Ionicons name="lock-closed" size={14} color={C.warning} />
                    )}
                  </View>
                  <View style={[styles.statusBadge, {
                    backgroundColor: champ.status === 'active' ? 'rgba(0, 230, 118, 0.15)' : champ.status === 'completed' ? 'rgba(0, 188, 212, 0.15)' : 'rgba(255, 167, 38, 0.15)',
                  }]}>
                    <Text style={[styles.statusText, {
                      color: champ.status === 'active' ? C.primary : champ.status === 'completed' ? C.accent : C.warning,
                    }]}>
                      {champ.status === 'preparation' ? 'Preparation' : champ.status === 'active' ? 'Live' : 'Completed'}
                    </Text>
                  </View>
                </View>

                {!!champ.description && (
                  <Text style={styles.champDesc} numberOfLines={2}>{champ.description}</Text>
                )}

                <View style={styles.champInfo}>
                  <View style={styles.infoItem}>
                    <MaterialCommunityIcons name={getPlatformIcon(champ.platform) as any} size={14} color={C.textMuted} />
                    <Text style={styles.infoText}>{champ.platform}</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Ionicons name="people" size={14} color={C.textMuted} />
                    <Text style={styles.infoText}>{champ.playerIds.length}/{champ.maxPlayers}</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Ionicons name="calendar" size={14} color={C.textMuted} />
                    <Text style={styles.infoText}>{champ.matchdays} days</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Ionicons name="grid" size={14} color={C.textMuted} />
                    <Text style={styles.infoText}>{champ.type === 'round-robin' ? 'Round Robin' : 'Groups'}</Text>
                  </View>
                </View>

                <View style={styles.champFooter}>
                  <Text style={styles.organizerText}>
                    by {champ.organizerName}
                  </Text>
                  {!isJoined && !isOrganizer && champ.status === 'preparation' && !isFull && (
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        handleJoin(champ);
                      }}
                      style={[styles.joinBtn]}
                    >
                      <Text style={styles.joinText}>
                        {champ.visibility === 'private' ? 'Request' : 'Join'}
                      </Text>
                    </Pressable>
                  )}
                  {isJoined && (
                    <View style={styles.joinedBadge}>
                      <Ionicons name="checkmark-circle" size={14} color={C.primary} />
                      <Text style={styles.joinedText}>Joined</Text>
                    </View>
                  )}
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: '#FFFFFF',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.inputBg,
    marginHorizontal: 20,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.dark.inputBorder,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#FFFFFF',
  },
  filterRow: {
    maxHeight: 52,
    marginTop: 12,
  },
  filterContent: {
    paddingHorizontal: 20,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  filterChipActive: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  filterText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  filterTextActive: {
    color: Colors.dark.background,
  },
  filterDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.dark.border,
  },
  list: {
    flex: 1,
    paddingHorizontal: 20,
    marginTop: 12,
  },
  champCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 16,
    marginBottom: 12,
  },
  champHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  champTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  champName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 8,
  },
  statusText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  champDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginBottom: 10,
  },
  champInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.dark.textMuted,
  },
  champFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
    paddingTop: 10,
  },
  organizerText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.dark.textMuted,
  },
  joinBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 230, 118, 0.15)',
  },
  joinText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: Colors.dark.primary,
  },
  joinedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  joinedText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.dark.primary,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: 12,
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: Colors.dark.textSecondary,
  },
  emptySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.dark.textMuted,
    textAlign: 'center',
  },
});
