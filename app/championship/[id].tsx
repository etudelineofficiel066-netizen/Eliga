import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/lib/auth-context';
import {
  getChampionship,
  getMatchesForChampionship,
  getStandings,
  startChampionship,
  approveRequest,
  getPlayer,
  Championship,
  Match,
  Standing,
} from '@/lib/storage';
import Colors from '@/constants/colors';

const C = Colors.dark;

export default function ChampionshipDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [championship, setChampionship] = useState<Championship | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [pendingNames, setPendingNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const loadData = async () => {
    if (!id) return;
    const [champ, m, s] = await Promise.all([
      getChampionship(id),
      getMatchesForChampionship(id),
      getStandings(id),
    ]);
    setChampionship(champ);
    setMatches(m);
    setStandings(s);

    if (champ?.pendingRequests.length) {
      const names: Record<string, string> = {};
      for (const pid of champ.pendingRequests) {
        const p = await getPlayer(pid);
        if (p) names[pid] = p.pseudo;
      }
      setPendingNames(names);
    }
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [id])
  );

  const handleStart = async () => {
    if (!championship) return;
    const doStart = async () => {
      setStarting(true);
      try {
        await startChampionship(championship.id);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await loadData();
      } catch (e: any) {
        if (Platform.OS !== 'web') {
          Alert.alert('Error', e.message);
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } finally {
        setStarting(false);
      }
    };

    if (Platform.OS === 'web') {
      doStart();
    } else {
      Alert.alert(
        'Start Championship',
        `This will generate the schedule for ${championship.playerIds.length} players. Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Start', onPress: doStart },
        ]
      );
    }
  };

  const handleApprove = async (playerId: string) => {
    if (!championship) return;
    await approveRequest(championship.id, playerId);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await loadData();
  };

  const isOrganizer = user?.id === championship?.organizerId;
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: C.background }]}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!championship) {
    return (
      <View style={[styles.center, { backgroundColor: C.background }]}>
        <Text style={styles.emptyTitle}>Championship not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: C.primary, fontFamily: 'Inter_600SemiBold' }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const matchdays = [...new Set(matches.map((m) => m.matchday))].sort((a, b) => a - b);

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
    <View style={[styles.main, { backgroundColor: C.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>{championship.name}</Text>
        {championship.status !== 'preparation' && (
          <Pressable
            onPress={() => router.push({ pathname: '/standings/[id]', params: { id: championship.id } })}
          >
            <Ionicons name="podium" size={24} color={C.primary} />
          </Pressable>
        )}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['rgba(0, 230, 118, 0.1)', 'rgba(0, 188, 212, 0.05)', 'transparent']}
          style={styles.heroGradient}
        />

        <View style={styles.infoSection}>
          {!!championship.description && (
            <Text style={styles.description}>{championship.description}</Text>
          )}

          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Ionicons name="grid" size={16} color={C.textMuted} />
              <Text style={styles.infoText}>{championship.type === 'round-robin' ? 'Round Robin' : 'Groups'}</Text>
            </View>
            <View style={styles.infoItem}>
              <MaterialCommunityIcons name={getPlatformIcon(championship.platform) as any} size={16} color={C.textMuted} />
              <Text style={styles.infoText}>{championship.platform}</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="people" size={16} color={C.textMuted} />
              <Text style={styles.infoText}>{championship.playerIds.length}/{championship.maxPlayers}</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="calendar" size={16} color={C.textMuted} />
              <Text style={styles.infoText}>{championship.matchdays} matchdays</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="location" size={16} color={C.textMuted} />
              <Text style={styles.infoText}>{championship.region}</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name={championship.visibility === 'public' ? 'globe' : 'lock-closed'} size={16} color={C.textMuted} />
              <Text style={styles.infoText}>{championship.visibility}</Text>
            </View>
          </View>

          <View style={[styles.statusBanner, {
            backgroundColor: championship.status === 'active' ? 'rgba(0, 230, 118, 0.1)' : championship.status === 'completed' ? 'rgba(0, 188, 212, 0.1)' : 'rgba(255, 167, 38, 0.1)',
            borderColor: championship.status === 'active' ? C.primary : championship.status === 'completed' ? C.accent : C.warning,
          }]}>
            <Ionicons
              name={championship.status === 'active' ? 'play-circle' : championship.status === 'completed' ? 'checkmark-circle' : 'time'}
              size={20}
              color={championship.status === 'active' ? C.primary : championship.status === 'completed' ? C.accent : C.warning}
            />
            <Text style={[styles.statusBannerText, {
              color: championship.status === 'active' ? C.primary : championship.status === 'completed' ? C.accent : C.warning,
            }]}>
              {championship.status === 'preparation' ? 'In Preparation' : championship.status === 'active' ? 'Championship is Live' : 'Championship Completed'}
            </Text>
          </View>
        </View>

        {isOrganizer && championship.status === 'preparation' && (
          <View style={styles.section}>
            <Pressable
              onPress={handleStart}
              disabled={starting || championship.playerIds.length < 2}
              style={({ pressed }) => [
                styles.startBtn,
                { opacity: pressed || starting || championship.playerIds.length < 2 ? 0.6 : 1 },
              ]}
            >
              <LinearGradient
                colors={[C.primary, C.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.startGradient}
              >
                {starting ? (
                  <ActivityIndicator color={C.background} />
                ) : (
                  <>
                    <Ionicons name="play" size={22} color={C.background} />
                    <Text style={styles.startText}>Start & Generate Draw</Text>
                  </>
                )}
              </LinearGradient>
            </Pressable>
            {championship.playerIds.length < 2 && (
              <Text style={styles.warningText}>Need at least 2 players to start</Text>
            )}
          </View>
        )}

        {isOrganizer && championship.pendingRequests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Requests</Text>
            {championship.pendingRequests.map((pid) => (
              <View key={pid} style={styles.requestCard}>
                <Text style={styles.requestName}>{pendingNames[pid] || pid}</Text>
                <Pressable onPress={() => handleApprove(pid)} style={styles.approveBtn}>
                  <Ionicons name="checkmark" size={18} color={C.background} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {standings.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Standings</Text>
              <Pressable
                onPress={() => router.push({ pathname: '/standings/[id]', params: { id: championship.id } })}
              >
                <Text style={styles.seeAll}>See All</Text>
              </Pressable>
            </View>
            {standings.slice(0, 5).map((s, idx) => (
              <View key={s.playerId} style={styles.standingRow}>
                <View style={[styles.rankBadge, {
                  backgroundColor: idx === 0 ? 'rgba(255, 215, 0, 0.15)' : idx === 1 ? 'rgba(192, 192, 192, 0.15)' : idx === 2 ? 'rgba(205, 127, 50, 0.15)' : C.surface,
                }]}>
                  <Text style={[styles.rankText, {
                    color: idx === 0 ? C.gold : idx === 1 ? C.silver : idx === 2 ? C.bronze : C.textSecondary,
                  }]}>{s.rank}</Text>
                </View>
                <Text style={styles.standingName} numberOfLines={1}>{s.playerName}</Text>
                <Text style={styles.standingPts}>{s.points} pts</Text>
                {s.title && (
                  <View style={[styles.titleBadge, {
                    backgroundColor: s.title === 'Champion' ? 'rgba(255, 215, 0, 0.15)' : s.title === 'Vice-Champion' ? 'rgba(192, 192, 192, 0.15)' : 'rgba(205, 127, 50, 0.15)',
                  }]}>
                    <Ionicons
                      name="medal"
                      size={12}
                      color={s.title === 'Champion' ? C.gold : s.title === 'Vice-Champion' ? C.silver : C.bronze}
                    />
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {matchdays.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Schedule</Text>
            {matchdays.map((day) => {
              const dayMatches = matches.filter((m) => m.matchday === day);
              return (
                <View key={day} style={styles.matchdayBlock}>
                  <Text style={styles.matchdayTitle}>Matchday {day}</Text>
                  {dayMatches.map((match) => (
                    <Pressable
                      key={match.id}
                      onPress={() => router.push({ pathname: '/match/[id]', params: { id: match.id } })}
                      style={({ pressed }) => [styles.matchRow, { opacity: pressed ? 0.8 : 1 }]}
                    >
                      <Text style={styles.matchPlayerA} numberOfLines={1}>{match.playerAName}</Text>
                      <View style={styles.matchScoreBox}>
                        {match.scoreA !== null && match.scoreB !== null ? (
                          <Text style={styles.matchScoreText}>{match.scoreA} - {match.scoreB}</Text>
                        ) : (
                          <Text style={styles.matchVs}>vs</Text>
                        )}
                      </View>
                      <Text style={styles.matchPlayerB} numberOfLines={1}>{match.playerBName}</Text>
                      <View style={[styles.matchStatusDot, {
                        backgroundColor: match.status === 'validated' ? C.primary : match.status === 'submitted' ? C.accent : C.textMuted,
                      }]} />
                    </Pressable>
                  ))}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  main: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  scrollView: {
    flex: 1,
  },
  heroGradient: {
    height: 100,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  infoSection: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 14,
  },
  description: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.dark.textSecondary,
    lineHeight: 20,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.dark.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  infoText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusBannerText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#FFFFFF',
  },
  seeAll: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.primary,
  },
  startBtn: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  startGradient: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
  },
  startText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.dark.background,
  },
  warningText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.dark.warning,
    textAlign: 'center',
  },
  requestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 14,
  },
  requestName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
  },
  approveBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  standingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 12,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
  },
  standingName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: '#FFFFFF',
    flex: 1,
  },
  standingPts: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: Colors.dark.primary,
  },
  titleBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchdayBlock: {
    gap: 8,
  },
  matchdayTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  matchPlayerA: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.textSecondary,
    flex: 1,
    textAlign: 'right',
  },
  matchScoreBox: {
    paddingHorizontal: 12,
    minWidth: 60,
    alignItems: 'center',
  },
  matchScoreText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#FFFFFF',
  },
  matchVs: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.dark.textMuted,
  },
  matchPlayerB: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.textSecondary,
    flex: 1,
  },
  matchStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: Colors.dark.textSecondary,
  },
});
