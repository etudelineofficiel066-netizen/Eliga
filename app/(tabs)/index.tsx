import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/lib/auth-context';
import {
  getChampionships,
  getAllMatches,
  Championship,
  Match,
} from '@/lib/storage';
import Colors from '@/constants/colors';

const C = Colors.dark;

export default function HomeScreen() {
  const { user, isLoading: authLoading } = useAuth();
  const insets = useSafeAreaInsets();
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [c, m] = await Promise.all([getChampionships(), getAllMatches()]);
      setChampionships(c);
      setMatches(m);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  if (authLoading) {
    return (
      <View style={[styles.center, { backgroundColor: C.background }]}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: C.background, paddingTop: insets.top + (Platform.OS === 'web' ? 67 : 0) }]}>
        <LinearGradient
          colors={[C.primary, C.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.welcomeIcon}
        >
          <Ionicons name="trophy" size={48} color={C.background} />
        </LinearGradient>
        <Text style={styles.welcomeTitle}>Welcome to eLiga</Text>
        <Text style={styles.welcomeSubtitle}>
          Organize and compete in eFootball championships
        </Text>
        <Pressable
          onPress={() => router.push('/(auth)/login')}
          style={({ pressed }) => [styles.welcomeBtn, { opacity: pressed ? 0.8 : 1 }]}
        >
          <LinearGradient
            colors={[C.primary, C.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.welcomeBtnGradient}
          >
            <Text style={styles.welcomeBtnText}>Get Started</Text>
          </LinearGradient>
        </Pressable>
      </View>
    );
  }

  const activeChamps = championships.filter((c) => c.status === 'active');
  const myChamps = championships.filter((c) => c.playerIds.includes(user.id));
  const recentMatches = matches
    .filter((m) => m.playerAId === user.id || m.playerBId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: C.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + webTopInset + 16,
          paddingBottom: insets.bottom + 100,
        },
      ]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />
      }
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.greeting}>
            Hello, {user.pseudo}
          </Text>
          <Text style={styles.subGreeting}>Ready to compete?</Text>
        </View>
        <View style={styles.platformBadge}>
          <MaterialCommunityIcons
            name={
              user.platform === 'PS'
                ? 'playstation'
                : user.platform === 'Xbox'
                ? 'microsoft-xbox'
                : user.platform === 'PC'
                ? 'desktop-tower-monitor'
                : 'cellphone'
            }
            size={18}
            color={C.primary}
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <LinearGradient
            colors={['rgba(0, 230, 118, 0.15)', 'rgba(0, 188, 212, 0.05)']}
            style={styles.statGradient}
          >
            <Text style={styles.statNumber}>{myChamps.length}</Text>
            <Text style={styles.statLabel}>My Leagues</Text>
          </LinearGradient>
        </View>
        <View style={styles.statCard}>
          <LinearGradient
            colors={['rgba(0, 188, 212, 0.15)', 'rgba(0, 230, 118, 0.05)']}
            style={styles.statGradient}
          >
            <Text style={styles.statNumber}>
              {matches.filter((m) => (m.playerAId === user.id || m.playerBId === user.id) && m.status !== 'scheduled').length}
            </Text>
            <Text style={styles.statLabel}>Played</Text>
          </LinearGradient>
        </View>
        <View style={styles.statCard}>
          <LinearGradient
            colors={['rgba(255, 215, 0, 0.15)', 'rgba(255, 167, 38, 0.05)']}
            style={styles.statGradient}
          >
            <Text style={styles.statNumber}>{activeChamps.length}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </LinearGradient>
        </View>
      </View>

      <View style={styles.quickActions}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/championship/create');
          }}
          style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.8 : 1 }]}
        >
          <LinearGradient
            colors={[C.primary, C.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.actionGradient}
          >
            <Ionicons name="add" size={28} color={C.background} />
            <Text style={styles.actionText}>Create League</Text>
          </LinearGradient>
        </Pressable>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/(tabs)/championships');
          }}
          style={({ pressed }) => [styles.actionBtnOutline, { opacity: pressed ? 0.8 : 1 }]}
        >
          <Ionicons name="search" size={22} color={C.primary} />
          <Text style={styles.actionTextOutline}>Discover</Text>
        </Pressable>
      </View>

      {myChamps.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Championships</Text>
          {myChamps.slice(0, 3).map((champ) => (
            <Pressable
              key={champ.id}
              onPress={() => router.push({ pathname: '/championship/[id]', params: { id: champ.id } })}
              style={({ pressed }) => [styles.champCard, { opacity: pressed ? 0.8 : 1 }]}
            >
              <View style={styles.champCardContent}>
                <View style={styles.champCardLeft}>
                  <Text style={styles.champName}>{champ.name}</Text>
                  <View style={styles.champMeta}>
                    <View style={[styles.statusBadge, { backgroundColor: champ.status === 'active' ? 'rgba(0, 230, 118, 0.15)' : champ.status === 'completed' ? 'rgba(0, 188, 212, 0.15)' : 'rgba(255, 167, 38, 0.15)' }]}>
                      <Text style={[styles.statusText, { color: champ.status === 'active' ? C.primary : champ.status === 'completed' ? C.accent : C.warning }]}>
                        {champ.status === 'preparation' ? 'Prep' : champ.status === 'active' ? 'Live' : 'Done'}
                      </Text>
                    </View>
                    <Text style={styles.champPlayers}>
                      {champ.playerIds.length}/{champ.maxPlayers} players
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={C.textMuted} />
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {recentMatches.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Matches</Text>
          {recentMatches.map((match) => (
            <Pressable
              key={match.id}
              onPress={() => router.push({ pathname: '/match/[id]', params: { id: match.id } })}
              style={({ pressed }) => [styles.matchCard, { opacity: pressed ? 0.8 : 1 }]}
            >
              <View style={styles.matchContent}>
                <Text style={[styles.matchPlayer, match.playerAId === user.id && styles.matchPlayerHighlight]}>
                  {match.playerAName}
                </Text>
                <View style={styles.matchScore}>
                  {match.scoreA !== null && match.scoreB !== null ? (
                    <Text style={styles.scoreText}>
                      {match.scoreA} - {match.scoreB}
                    </Text>
                  ) : (
                    <Text style={styles.vsText}>VS</Text>
                  )}
                </View>
                <Text style={[styles.matchPlayer, match.playerBId === user.id && styles.matchPlayerHighlight]}>
                  {match.playerBName}
                </Text>
              </View>
              <Text style={styles.matchDay}>Matchday {match.matchday}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {myChamps.length === 0 && recentMatches.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="football-outline" size={64} color={C.textMuted} />
          <Text style={styles.emptyTitle}>No activity yet</Text>
          <Text style={styles.emptySubtitle}>
            Create a championship or join one to start competing!
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  welcomeIcon: {
    width: 100,
    height: 100,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  welcomeTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 32,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  welcomeBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 280,
  },
  welcomeBtnGradient: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  welcomeBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: Colors.dark.background,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greeting: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    color: '#FFFFFF',
  },
  subGreeting: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  platformBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  statGradient: {
    padding: 16,
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  statNumber: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    color: '#FFFFFF',
  },
  statLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 32,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
  },
  actionText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.dark.background,
  },
  actionBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.primary,
  },
  actionTextOutline: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.dark.primary,
  },
  section: {
    marginBottom: 24,
    gap: 12,
  },
  sectionTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#FFFFFF',
  },
  champCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 16,
  },
  champCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  champCardLeft: {
    flex: 1,
  },
  champName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#FFFFFF',
  },
  champMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  champPlayers: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  matchCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 16,
  },
  matchContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  matchPlayer: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.textSecondary,
    flex: 1,
    textAlign: 'center',
  },
  matchPlayerHighlight: {
    color: Colors.dark.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  matchScore: {
    paddingHorizontal: 16,
  },
  scoreText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#FFFFFF',
  },
  vsText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.dark.textMuted,
  },
  matchDay: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.dark.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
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
    paddingHorizontal: 40,
  },
});
