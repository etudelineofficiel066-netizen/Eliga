import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/lib/auth-context';
import {
  getAllMatches,
  getChampionship,
  submitMatchResult,
  validateMatch,
  Match,
  Championship,
} from '@/lib/storage';
import Colors from '@/constants/colors';

const C = Colors.dark;

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [match, setMatch] = useState<Match | null>(null);
  const [championship, setChampionship] = useState<Championship | null>(null);
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!id) return;
    const matches = await getAllMatches();
    const found = matches.find((m) => m.id === id);
    setMatch(found || null);
    if (found) {
      const champ = await getChampionship(found.championshipId);
      setChampionship(champ);
      if (found.scoreA !== null) setScoreA(found.scoreA.toString());
      if (found.scoreB !== null) setScoreB(found.scoreB.toString());
    }
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [id])
  );

  const handleSubmitScore = async () => {
    if (!match || !user) return;
    const sA = parseInt(scoreA);
    const sB = parseInt(scoreB);
    if (isNaN(sA) || isNaN(sB) || sA < 0 || sB < 0) {
      if (Platform.OS !== 'web') Alert.alert('Invalid', 'Please enter valid scores');
      return;
    }

    setSubmitting(true);
    try {
      await submitMatchResult(match.id, sA, sB, user.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadData();
    } catch (e: any) {
      if (Platform.OS !== 'web') Alert.alert('Error', e.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleValidate = async () => {
    if (!match) return;
    setSubmitting(true);
    try {
      await validateMatch(match.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadData();
    } catch (e: any) {
      if (Platform.OS !== 'web') Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: C.background }]}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  if (!match) {
    return (
      <View style={[styles.center, { backgroundColor: C.background }]}>
        <Text style={styles.emptyText}>Match not found</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: C.primary, fontFamily: 'Inter_600SemiBold' }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const isPlayer = user && (match.playerAId === user.id || match.playerBId === user.id);
  const isOrganizer = user && championship?.organizerId === user.id;
  const canSubmit = isPlayer && match.status === 'scheduled';
  const canValidate = isOrganizer && match.status === 'submitted';

  return (
    <View style={[styles.main, { backgroundColor: C.background }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </Pressable>
        <Text style={styles.topTitle}>Match Details</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 20,
          paddingHorizontal: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        {championship && (
          <Pressable
            onPress={() => router.push({ pathname: '/championship/[id]', params: { id: championship.id } })}
            style={styles.champLink}
          >
            <Ionicons name="trophy" size={14} color={C.accent} />
            <Text style={styles.champLinkText}>{championship.name}</Text>
            <Ionicons name="chevron-forward" size={14} color={C.textMuted} />
          </Pressable>
        )}

        <View style={styles.matchCard}>
          <Text style={styles.matchdayLabel}>Matchday {match.matchday}</Text>

          <View style={styles.matchup}>
            <View style={styles.playerBlock}>
              <LinearGradient
                colors={['rgba(0, 230, 118, 0.2)', 'rgba(0, 230, 118, 0.05)']}
                style={styles.playerAvatar}
              >
                <Text style={styles.playerInitial}>
                  {match.playerAName.charAt(0).toUpperCase()}
                </Text>
              </LinearGradient>
              <Text style={styles.playerName} numberOfLines={1}>{match.playerAName}</Text>
            </View>

            <View style={styles.scoreSection}>
              {match.scoreA !== null && match.scoreB !== null ? (
                <View style={styles.finalScore}>
                  <Text style={styles.bigScore}>{match.scoreA}</Text>
                  <Text style={styles.scoreSeparator}>-</Text>
                  <Text style={styles.bigScore}>{match.scoreB}</Text>
                </View>
              ) : (
                <Text style={styles.vsText}>VS</Text>
              )}
            </View>

            <View style={styles.playerBlock}>
              <LinearGradient
                colors={['rgba(0, 188, 212, 0.2)', 'rgba(0, 188, 212, 0.05)']}
                style={styles.playerAvatar}
              >
                <Text style={styles.playerInitial}>
                  {match.playerBName.charAt(0).toUpperCase()}
                </Text>
              </LinearGradient>
              <Text style={styles.playerName} numberOfLines={1}>{match.playerBName}</Text>
            </View>
          </View>

          <View style={[styles.matchStatusBadge, {
            backgroundColor: match.status === 'validated' ? 'rgba(0, 230, 118, 0.1)' : match.status === 'submitted' ? 'rgba(0, 188, 212, 0.1)' : 'rgba(255, 167, 38, 0.1)',
            borderColor: match.status === 'validated' ? C.primary : match.status === 'submitted' ? C.accent : C.warning,
          }]}>
            <Ionicons
              name={match.status === 'validated' ? 'checkmark-circle' : match.status === 'submitted' ? 'time' : 'football'}
              size={16}
              color={match.status === 'validated' ? C.primary : match.status === 'submitted' ? C.accent : C.warning}
            />
            <Text style={[styles.matchStatusText, {
              color: match.status === 'validated' ? C.primary : match.status === 'submitted' ? C.accent : C.warning,
            }]}>
              {match.status === 'scheduled' ? 'To Be Played' : match.status === 'submitted' ? 'Result Submitted - Awaiting Validation' : 'Result Validated'}
            </Text>
          </View>
        </View>

        {canSubmit && (
          <View style={styles.submitSection}>
            <Text style={styles.submitTitle}>Submit Result</Text>
            <View style={styles.scoreInputRow}>
              <View style={styles.scoreInputBlock}>
                <Text style={styles.scoreLabel}>{match.playerAName}</Text>
                <TextInput
                  style={styles.scoreInput}
                  value={scoreA}
                  onChangeText={setScoreA}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={C.textMuted}
                  textAlign="center"
                />
              </View>
              <Text style={styles.scoreDash}>-</Text>
              <View style={styles.scoreInputBlock}>
                <Text style={styles.scoreLabel}>{match.playerBName}</Text>
                <TextInput
                  style={styles.scoreInput}
                  value={scoreB}
                  onChangeText={setScoreB}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={C.textMuted}
                  textAlign="center"
                />
              </View>
            </View>

            <Pressable
              onPress={handleSubmitScore}
              disabled={submitting}
              style={({ pressed }) => [styles.submitBtn, { opacity: pressed || submitting ? 0.7 : 1 }]}
            >
              <LinearGradient
                colors={[C.primary, C.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.submitGradient}
              >
                {submitting ? (
                  <ActivityIndicator color={C.background} />
                ) : (
                  <>
                    <Ionicons name="send" size={18} color={C.background} />
                    <Text style={styles.submitBtnText}>Submit Score</Text>
                  </>
                )}
              </LinearGradient>
            </Pressable>
          </View>
        )}

        {canValidate && (
          <View style={styles.validateSection}>
            <Text style={styles.submitTitle}>Organizer Actions</Text>
            <Text style={styles.validateDesc}>
              Submitted score: {match.scoreA} - {match.scoreB}
            </Text>
            <Pressable
              onPress={handleValidate}
              disabled={submitting}
              style={({ pressed }) => [styles.validateBtn, { opacity: pressed || submitting ? 0.7 : 1 }]}
            >
              {submitting ? (
                <ActivityIndicator color={C.primary} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color={C.primary} />
                  <Text style={styles.validateBtnText}>Validate Result</Text>
                </>
              )}
            </Pressable>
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
  },
  scrollView: {
    flex: 1,
  },
  champLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 20,
  },
  champLinkText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.accent,
    flex: 1,
  },
  matchCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 24,
    alignItems: 'center',
    gap: 20,
  },
  matchdayLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: Colors.dark.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 1,
  },
  matchup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  playerBlock: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  playerAvatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerInitial: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    color: '#FFFFFF',
  },
  playerName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.textSecondary,
    textAlign: 'center',
  },
  scoreSection: {
    paddingHorizontal: 16,
  },
  finalScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bigScore: {
    fontFamily: 'Inter_700Bold',
    fontSize: 36,
    color: '#FFFFFF',
  },
  scoreSeparator: {
    fontFamily: 'Inter_400Regular',
    fontSize: 24,
    color: Colors.dark.textMuted,
  },
  vsText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: Colors.dark.textMuted,
  },
  matchStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    width: '100%',
  },
  matchStatusText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
  submitSection: {
    marginTop: 28,
    gap: 16,
  },
  submitTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#FFFFFF',
  },
  scoreInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  scoreInputBlock: {
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  scoreLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  scoreInput: {
    backgroundColor: Colors.dark.inputBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.inputBorder,
    width: '100%',
    height: 64,
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: '#FFFFFF',
  },
  scoreDash: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: Colors.dark.textMuted,
    marginTop: 20,
  },
  submitBtn: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  submitGradient: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
  },
  submitBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.dark.background,
  },
  validateSection: {
    marginTop: 28,
    gap: 12,
  },
  validateDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  validateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.primary,
  },
  validateBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.dark.primary,
  },
  emptyText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: Colors.dark.textSecondary,
  },
});
