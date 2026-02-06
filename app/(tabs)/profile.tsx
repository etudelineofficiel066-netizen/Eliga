import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  TextInput,
  Alert,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/lib/auth-context';
import {
  getPlayerChampionships,
  getCodeSubmissions,
  submitCode,
  Championship,
  CodeSubmission,
} from '@/lib/storage';
import Colors from '@/constants/colors';

const C = Colors.dark;

export default function ProfileScreen() {
  const { user, logout, update } = useAuth();
  const insets = useSafeAreaInsets();
  const [championships, setChampionships] = useState<Championship[]>([]);
  const [codeSubmissions, setCodeSubmissions] = useState<CodeSubmission[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [editPseudo, setEditPseudo] = useState('');
  const [editTeam, setEditTeam] = useState('');
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({});

  const loadData = async () => {
    if (!user) return;
    const [c, codes] = await Promise.all([
      getPlayerChampionships(user.id),
      getCodeSubmissions(user.id),
    ]);
    setChampionships(c);
    setCodeSubmissions(codes);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
      if (user) {
        setEditPseudo(user.pseudo);
        setEditTeam(user.team);
      }
    }, [user])
  );

  const handleSaveProfile = async () => {
    if (!editPseudo.trim() || !editTeam.trim()) return;
    await update({ pseudo: editPseudo.trim(), team: editTeam.trim() });
    setEditMode(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      logout();
      return;
    }
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => logout(),
      },
    ]);
  };

  const handleSubmitCode = async (submission: CodeSubmission) => {
    const code = codeInputs[submission.id];
    if (!code?.trim()) return;
    try {
      await submitCode(submission.id, code.trim());
      setCodeInputs((prev) => ({ ...prev, [submission.id]: '' }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadData();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: C.background, paddingTop: insets.top + webTopInset }]}>
        <Ionicons name="person-circle-outline" size={80} color={C.textMuted} />
        <Text style={styles.emptyTitle}>Sign in to view your profile</Text>
        <Pressable
          onPress={() => router.push('/(auth)/login')}
          style={styles.signInBtn}
        >
          <Text style={styles.signInText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  const pendingCodes = codeSubmissions.filter((c) => c.status === 'requested');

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
    <ScrollView
      style={[styles.scrollView, { backgroundColor: C.background }]}
      contentContainerStyle={{
        paddingTop: insets.top + webTopInset + 16,
        paddingBottom: insets.bottom + 100,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.profileHeader}>
        <LinearGradient
          colors={[C.primary, C.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.avatar}
        >
          <Text style={styles.avatarText}>
            {user.pseudo.charAt(0).toUpperCase()}
          </Text>
        </LinearGradient>

        <View style={styles.profileInfo}>
          {editMode ? (
            <View style={styles.editForm}>
              <TextInput
                style={styles.editInput}
                value={editPseudo}
                onChangeText={setEditPseudo}
                placeholder="Pseudo"
                placeholderTextColor={C.textMuted}
              />
              <TextInput
                style={styles.editInput}
                value={editTeam}
                onChangeText={setEditTeam}
                placeholder="Team"
                placeholderTextColor={C.textMuted}
              />
              <View style={styles.editActions}>
                <Pressable onPress={() => setEditMode(false)} style={styles.cancelEditBtn}>
                  <Ionicons name="close" size={20} color={C.textSecondary} />
                </Pressable>
                <Pressable onPress={handleSaveProfile} style={styles.saveEditBtn}>
                  <Ionicons name="checkmark" size={20} color={C.background} />
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.nameRow}>
                <Text style={styles.profileName}>{user.pseudo}</Text>
                <Pressable onPress={() => setEditMode(true)}>
                  <Ionicons name="pencil" size={16} color={C.textMuted} />
                </Pressable>
              </View>
              <Text style={styles.profileUsername}>@{user.username}</Text>
            </>
          )}
        </View>
      </View>

      <View style={styles.detailsGrid}>
        <View style={styles.detailItem}>
          <MaterialCommunityIcons name={getPlatformIcon(user.platform) as any} size={20} color={C.primary} />
          <Text style={styles.detailLabel}>{user.platform}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="shield" size={20} color={C.accent} />
          <Text style={styles.detailLabel}>{user.team}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="location" size={20} color={C.warning} />
          <Text style={styles.detailLabel}>{user.region}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="star" size={20} color={C.gold} />
          <Text style={styles.detailLabel}>{user.level}</Text>
        </View>
      </View>

      {pendingCodes.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="key" size={18} color={C.warning} />
            <Text style={styles.sectionTitle}>eFootball Code Required</Text>
          </View>
          <Text style={styles.codeNotice}>
            You've been titled! Please submit your eFootball code securely.
          </Text>
          {pendingCodes.map((sub) => (
            <View key={sub.id} style={styles.codeCard}>
              <View style={styles.codeInputRow}>
                <TextInput
                  style={styles.codeInput}
                  placeholder="Enter eFootball code"
                  placeholderTextColor={C.textMuted}
                  value={codeInputs[sub.id] || ''}
                  onChangeText={(text) =>
                    setCodeInputs((prev) => ({ ...prev, [sub.id]: text }))
                  }
                  secureTextEntry
                  autoCorrect={false}
                />
                <Pressable
                  onPress={() => handleSubmitCode(sub)}
                  style={styles.submitCodeBtn}
                >
                  <Ionicons name="send" size={18} color={C.background} />
                </Pressable>
              </View>
              <View style={styles.codeSecurityNote}>
                <Ionicons name="shield-checkmark" size={12} color={C.primary} />
                <Text style={styles.securityText}>
                  Your code is hashed and never stored in plain text
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {codeSubmissions.filter((c) => c.status === 'received' || c.status === 'validated').length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="checkmark-circle" size={18} color={C.primary} />
            <Text style={styles.sectionTitle}>Submitted Codes</Text>
          </View>
          {codeSubmissions
            .filter((c) => c.status === 'received' || c.status === 'validated')
            .map((sub) => (
              <View key={sub.id} style={styles.submittedCodeCard}>
                <Ionicons name="lock-closed" size={16} color={C.primary} />
                <Text style={styles.submittedCodeText}>
                  Code {sub.status === 'validated' ? 'validated' : 'received'}
                </Text>
                <Text style={styles.submittedCodeDate}>
                  {sub.receivedAt ? new Date(sub.receivedAt).toLocaleDateString() : ''}
                </Text>
              </View>
            ))}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Championship History</Text>
        {championships.length === 0 ? (
          <Text style={styles.emptyText}>No championship history yet</Text>
        ) : (
          championships.map((champ) => (
            <Pressable
              key={champ.id}
              onPress={() => router.push({ pathname: '/championship/[id]', params: { id: champ.id } })}
              style={({ pressed }) => [styles.historyCard, { opacity: pressed ? 0.9 : 1 }]}
            >
              <View style={styles.historyContent}>
                <Text style={styles.historyName}>{champ.name}</Text>
                <View style={styles.historyMeta}>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          champ.status === 'active'
                            ? 'rgba(0, 230, 118, 0.15)'
                            : champ.status === 'completed'
                            ? 'rgba(0, 188, 212, 0.15)'
                            : 'rgba(255, 167, 38, 0.15)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color: champ.status === 'active' ? C.primary : champ.status === 'completed' ? C.accent : C.warning,
                        },
                      ]}
                    >
                      {champ.status}
                    </Text>
                  </View>
                  <Text style={styles.historyPlayers}>
                    {champ.playerIds.length} players
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.textMuted} />
            </Pressable>
          ))
        )}
      </View>

      <Pressable
        onPress={handleLogout}
        style={({ pressed }) => [styles.logoutBtn, { opacity: pressed ? 0.8 : 1 }]}
      >
        <Ionicons name="log-out-outline" size={20} color={C.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  scrollView: {
    flex: 1,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: Colors.dark.background,
  },
  profileInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    color: '#FFFFFF',
  },
  profileUsername: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
  editForm: {
    gap: 8,
  },
  editInput: {
    backgroundColor: Colors.dark.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.dark.inputBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#FFFFFF',
  },
  editActions: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelEditBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.dark.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveEditBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 24,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  detailLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.textSecondary,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#FFFFFF',
  },
  codeNotice: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: Colors.dark.textSecondary,
  },
  codeCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 14,
    gap: 8,
  },
  codeInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  codeInput: {
    flex: 1,
    backgroundColor: Colors.dark.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.dark.inputBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: '#FFFFFF',
  },
  submitCodeBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: Colors.dark.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeSecurityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  securityText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.dark.textMuted,
  },
  submittedCodeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 14,
  },
  submittedCodeText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.textSecondary,
    flex: 1,
  },
  submittedCodeDate: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.dark.textMuted,
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.dark.textMuted,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.dark.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: 14,
  },
  historyContent: {
    flex: 1,
  },
  historyName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#FFFFFF',
  },
  historyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    textTransform: 'capitalize' as const,
  },
  historyPlayers: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.dark.textMuted,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.danger,
    marginTop: 8,
  },
  logoutText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.dark.danger,
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: Colors.dark.textSecondary,
  },
  signInBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 230, 118, 0.15)',
  },
  signInText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.dark.primary,
  },
});
