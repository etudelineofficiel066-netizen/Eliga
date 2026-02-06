import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { getStandings, getChampionship, Standing, Championship } from '@/lib/storage';
import Colors from '@/constants/colors';

const C = Colors.dark;

export default function StandingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [standings, setStandings] = useState<Standing[]>([]);
  const [championship, setChampionship] = useState<Championship | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        if (!id) return;
        const [s, c] = await Promise.all([getStandings(id), getChampionship(id)]);
        setStandings(s);
        setChampionship(c);
        setLoading(false);
      };
      load();
    }, [id])
  );

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: C.background }]}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  const topThree = standings.slice(0, 3);
  const rest = standings.slice(3);

  return (
    <View style={[styles.main, { backgroundColor: C.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </Pressable>
        <Text style={styles.topTitle}>Standings</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {championship && (
          <Text style={styles.champName}>{championship.name}</Text>
        )}

        {topThree.length > 0 && (
          <View style={styles.podium}>
            {topThree.length >= 2 && (
              <View style={[styles.podiumItem, styles.podiumSecond]}>
                <View style={[styles.podiumAvatar, { borderColor: C.silver }]}>
                  <Text style={styles.podiumInitial}>
                    {topThree[1].playerName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.podiumName} numberOfLines={1}>{topThree[1].playerName}</Text>
                <Text style={styles.podiumPts}>{topThree[1].points} pts</Text>
                <View style={[styles.podiumBar, { height: 60, backgroundColor: 'rgba(192, 192, 192, 0.15)' }]}>
                  <Text style={[styles.podiumRank, { color: C.silver }]}>2</Text>
                </View>
              </View>
            )}

            {topThree.length >= 1 && (
              <View style={[styles.podiumItem, styles.podiumFirst]}>
                <Ionicons name="medal" size={24} color={C.gold} style={{ marginBottom: 4 }} />
                <LinearGradient
                  colors={['rgba(255, 215, 0, 0.3)', 'rgba(255, 215, 0, 0.1)']}
                  style={[styles.podiumAvatar, { borderColor: C.gold }]}
                >
                  <Text style={styles.podiumInitial}>
                    {topThree[0].playerName.charAt(0).toUpperCase()}
                  </Text>
                </LinearGradient>
                <Text style={[styles.podiumName, { color: C.gold }]} numberOfLines={1}>
                  {topThree[0].playerName}
                </Text>
                <Text style={[styles.podiumPts, { color: C.gold }]}>{topThree[0].points} pts</Text>
                {topThree[0].title && (
                  <Text style={styles.titleLabel}>{topThree[0].title}</Text>
                )}
                <View style={[styles.podiumBar, { height: 80, backgroundColor: 'rgba(255, 215, 0, 0.15)' }]}>
                  <Text style={[styles.podiumRank, { color: C.gold }]}>1</Text>
                </View>
              </View>
            )}

            {topThree.length >= 3 && (
              <View style={[styles.podiumItem, styles.podiumThird]}>
                <View style={[styles.podiumAvatar, { borderColor: C.bronze }]}>
                  <Text style={styles.podiumInitial}>
                    {topThree[2].playerName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.podiumName} numberOfLines={1}>{topThree[2].playerName}</Text>
                <Text style={styles.podiumPts}>{topThree[2].points} pts</Text>
                <View style={[styles.podiumBar, { height: 45, backgroundColor: 'rgba(205, 127, 50, 0.15)' }]}>
                  <Text style={[styles.podiumRank, { color: C.bronze }]}>3</Text>
                </View>
              </View>
            )}
          </View>
        )}

        <View style={styles.tableSection}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, { width: 30 }]}>#</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>Player</Text>
            <Text style={[styles.tableHeaderCell, styles.numCell]}>P</Text>
            <Text style={[styles.tableHeaderCell, styles.numCell]}>W</Text>
            <Text style={[styles.tableHeaderCell, styles.numCell]}>D</Text>
            <Text style={[styles.tableHeaderCell, styles.numCell]}>L</Text>
            <Text style={[styles.tableHeaderCell, styles.numCell]}>GF</Text>
            <Text style={[styles.tableHeaderCell, styles.numCell]}>GA</Text>
            <Text style={[styles.tableHeaderCell, styles.numCell]}>GD</Text>
            <Text style={[styles.tableHeaderCell, { width: 40, textAlign: 'right' as const }]}>Pts</Text>
          </View>

          {standings.map((s, idx) => (
            <View
              key={s.playerId}
              style={[
                styles.tableRow,
                idx % 2 === 0 && styles.tableRowAlt,
                idx < 3 && styles.tableRowTop,
              ]}
            >
              <View style={[styles.rankCell, { width: 30 }]}>
                <Text style={[styles.rankNum, {
                  color: idx === 0 ? C.gold : idx === 1 ? C.silver : idx === 2 ? C.bronze : C.textSecondary,
                }]}>{s.rank}</Text>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={styles.tablePlayerName} numberOfLines={1}>{s.playerName}</Text>
                {s.title && (
                  <Ionicons
                    name="medal"
                    size={12}
                    color={s.title === 'Champion' ? C.gold : s.title === 'Vice-Champion' ? C.silver : C.bronze}
                  />
                )}
              </View>
              <Text style={[styles.tableCell, styles.numCell]}>{s.played}</Text>
              <Text style={[styles.tableCell, styles.numCell]}>{s.won}</Text>
              <Text style={[styles.tableCell, styles.numCell]}>{s.drawn}</Text>
              <Text style={[styles.tableCell, styles.numCell]}>{s.lost}</Text>
              <Text style={[styles.tableCell, styles.numCell]}>{s.goalsFor}</Text>
              <Text style={[styles.tableCell, styles.numCell]}>{s.goalsAgainst}</Text>
              <Text style={[styles.tableCell, styles.numCell, { color: s.goalDifference > 0 ? C.primary : s.goalDifference < 0 ? C.danger : C.textSecondary }]}>
                {s.goalDifference > 0 ? '+' : ''}{s.goalDifference}
              </Text>
              <Text style={[styles.tableCell, { width: 40, textAlign: 'right' as const, fontFamily: 'Inter_700Bold', color: '#FFFFFF' }]}>
                {s.points}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: C.gold }]} />
            <Text style={styles.legendText}>Champion</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: C.silver }]} />
            <Text style={styles.legendText}>Vice-Champion</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: C.bronze }]} />
            <Text style={styles.legendText}>Third Place</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  champName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  podium: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: 32,
    paddingHorizontal: 8,
    gap: 8,
  },
  podiumItem: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  podiumFirst: {},
  podiumSecond: {},
  podiumThird: {},
  podiumAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.dark.surface,
  },
  podiumInitial: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#FFFFFF',
  },
  podiumName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
    maxWidth: 90,
  },
  podiumPts: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: Colors.dark.textMuted,
  },
  titleLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    color: Colors.dark.gold,
    textTransform: 'uppercase' as const,
  },
  podiumBar: {
    width: '100%',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  podiumRank: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
  },
  tableSection: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  tableHeaderCell: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: Colors.dark.textMuted,
    textTransform: 'uppercase' as const,
  },
  numCell: {
    width: 28,
    textAlign: 'center' as const,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tableRowAlt: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  tableRowTop: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.dark.primary,
  },
  rankCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNum: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
  },
  tablePlayerName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: '#FFFFFF',
    flex: 1,
  },
  tableCell: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.dark.textMuted,
  },
});
