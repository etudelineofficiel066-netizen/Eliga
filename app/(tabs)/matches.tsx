import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  RefreshControl,
  Platform,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth-context';
import { getAllMatches, getChampionships, Match, Championship } from '@/lib/storage';
import Colors from '@/constants/colors';

const C = Colors.dark;

export default function MatchesScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [matches, setMatches] = useState<Match[]>([]);
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'submitted' | 'validated'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const [m, c] = await Promise.all([getAllMatches(), getChampionships()]);
    setMatches(m);
    setChampionships(c);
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

  const myMatches = user
    ? matches.filter((m) => m.playerAId === user.id || m.playerBId === user.id)
    : [];

  const filteredMatches =
    filter === 'all' ? myMatches : myMatches.filter((m) => m.status === filter);

  const sortedMatches = [...filteredMatches].sort((a, b) => {
    const statusOrder = { scheduled: 0, submitted: 1, validated: 2 };
    if (statusOrder[a.status] !== statusOrder[b.status])
      return statusOrder[a.status] - statusOrder[b.status];
    return a.matchday - b.matchday;
  });

  const getChampName = (champId: string) => {
    return championships.find((c) => c.id === champId)?.name || 'Unknown';
  };

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const FILTERS: { key: typeof filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'scheduled', label: 'Upcoming' },
    { key: 'submitted', label: 'Pending' },
    { key: 'validated', label: 'Complete' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: C.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 16 }]}>
        <Text style={styles.title}>Matches</Text>
        <Text style={styles.subtitle}>{sortedMatches.length} match{sortedMatches.length !== 1 ? 'es' : ''}</Text>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />
        }
        showsVerticalScrollIndicator={false}
      >
        {!user ? (
          <View style={styles.emptyState}>
            <Ionicons name="log-in-outline" size={56} color={C.textMuted} />
            <Text style={styles.emptyTitle}>Sign in to see your matches</Text>
            <Pressable
              onPress={() => router.push('/(auth)/login')}
              style={styles.signInBtn}
            >
              <Text style={styles.signInText}>Sign In</Text>
            </Pressable>
          </View>
        ) : sortedMatches.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="football-outline" size={56} color={C.textMuted} />
            <Text style={styles.emptyTitle}>No matches yet</Text>
            <Text style={styles.emptySubtitle}>Join a championship to get matches scheduled</Text>
          </View>
        ) : (
          sortedMatches.map((match) => {
            const isPlayerA = match.playerAId === user.id;
            const didWin =
              match.scoreA !== null && match.scoreB !== null
                ? isPlayerA
                  ? match.scoreA > match.scoreB
                  : match.scoreB > match.scoreA
                : null;
            const isDraw =
              match.scoreA !== null && match.scoreB !== null && match.scoreA === match.scoreB;

            return (
              <Pressable
                key={match.id}
                onPress={() => router.push({ pathname: '/match/[id]', params: { id: match.id } })}
                style={({ pressed }) => [styles.matchCard, { opacity: pressed ? 0.9 : 1 }]}
              >
                <Text style={styles.matchChamp} numberOfLines={1}>
                  {getChampName(match.championshipId)}
                </Text>
                <Text style={styles.matchDayLabel}>Matchday {match.matchday}</Text>

                <View style={styles.matchContent}>
                  <View style={styles.playerSide}>
                    <Text
                      style={[
                        styles.playerName,
                        match.playerAId === user.id && styles.playerNameHighlight,
                      ]}
                      numberOfLines={1}
                    >
                      {match.playerAName}
                    </Text>
                  </View>

                  <View style={styles.scoreCenter}>
                    {match.scoreA !== null && match.scoreB !== null ? (
                      <View style={styles.scoreRow}>
                        <Text style={styles.score}>{match.scoreA}</Text>
                        <Text style={styles.scoreDash}>-</Text>
                        <Text style={styles.score}>{match.scoreB}</Text>
                      </View>
                    ) : (
                      <Text style={styles.vsLabel}>VS</Text>
                    )}
                    <View
                      style={[
                        styles.matchStatusBadge,
                        {
                          backgroundColor:
                            match.status === 'scheduled'
                              ? 'rgba(255, 167, 38, 0.15)'
                              : match.status === 'submitted'
                              ? 'rgba(0, 188, 212, 0.15)'
                              : 'rgba(0, 230, 118, 0.15)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.matchStatusText,
                          {
                            color:
                              match.status === 'scheduled'
                                ? C.warning
                                : match.status === 'submitted'
                                ? C.accent
                                : C.primary,
                          },
                        ]}
                      >
                        {match.status === 'scheduled' ? 'To Play' : match.status === 'submitted' ? 'Submitted' : 'Validated'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.playerSide}>
                    <Text
                      style={[
                        styles.playerName,
                        match.playerBId === user.id && styles.playerNameHighlight,
                      ]}
                      numberOfLines={1}
                    >
                      {match.playerBName}
                    </Text>
                  </View>
                </View>

                {didWin !== null && (
                  <View style={styles.resultRow}>
                    <Ionicons
                      name={isDraw ? 'remove-circle' : didWin ? 'checkmark-circle' : 'close-circle'}
                      size={16}
                      color={isDraw ? C.warning : didWin ? C.primary : C.danger}
                    />
                    <Text
                      style={[
                        styles.resultText,
                        { color: isDraw ? C.warning : didWin ? C.primary : C.danger },
                      ]}
                    >
                      {isDraw ? 'Draw' : didWin ? 'Win' : 'Loss'}
                    </Text>
                  </View>
                )}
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
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: '#FFFFFF',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    paddingVertical: 12,
  },
  filterChip: {
    paddingHorizontal: 16,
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
  list: {
    flex: 1,
    paddingHorizontal: 20,
  },
  matchCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 16,
    marginBottom: 12,
  },
  matchChamp: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.dark.textMuted,
    marginBottom: 2,
  },
  matchDayLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.dark.textMuted,
    marginBottom: 12,
  },
  matchContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerSide: {
    flex: 1,
    alignItems: 'center',
  },
  playerName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
  },
  playerNameHighlight: {
    color: Colors.dark.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  scoreCenter: {
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 6,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  score: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    color: '#FFFFFF',
  },
  scoreDash: {
    fontFamily: 'Inter_400Regular',
    fontSize: 18,
    color: Colors.dark.textMuted,
  },
  vsLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.dark.textMuted,
  },
  matchStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  matchStatusText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
    paddingTop: 10,
  },
  resultText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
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
  signInBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 230, 118, 0.15)',
    marginTop: 4,
  },
  signInText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.dark.primary,
  },
});
