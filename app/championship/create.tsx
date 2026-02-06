import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useAuth } from '@/lib/auth-context';
import { createChampionship } from '@/lib/storage';
import Colors from '@/constants/colors';

const C = Colors.dark;

export default function CreateChampionshipScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'round-robin' | 'groups'>('round-robin');
  const [platform, setPlatform] = useState<'PS' | 'Xbox' | 'PC' | 'Mobile' | 'All'>('All');
  const [region, setRegion] = useState('');
  const [maxPlayers, setMaxPlayers] = useState('8');
  const [matchdays, setMatchdays] = useState('7');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    if (!name.trim()) {
      setError('Championship name is required');
      return;
    }
    const players = parseInt(maxPlayers);
    if (isNaN(players) || players < 2 || players > 64) {
      setError('Players must be between 2 and 64');
      return;
    }
    const days = parseInt(matchdays);
    if (isNaN(days) || days < 1) {
      setError('Matchdays must be at least 1');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const now = new Date();
      const endDate = new Date(now);
      endDate.setDate(endDate.getDate() + days * 7);

      await createChampionship({
        name: name.trim(),
        description: description.trim(),
        type,
        organizerId: user.id,
        organizerName: user.pseudo,
        platform,
        region: region.trim() || 'Global',
        maxPlayers: players,
        matchdays: days,
        startDate: now.toISOString(),
        endDate: endDate.toISOString(),
        visibility,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e: any) {
      setError(e.message || 'Failed to create championship');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const PLATFORMS = [
    { value: 'All', icon: 'earth', label: 'All' },
    { value: 'PS', icon: 'playstation', label: 'PS' },
    { value: 'Xbox', icon: 'microsoft-xbox', label: 'Xbox' },
    { value: 'PC', icon: 'desktop-tower-monitor', label: 'PC' },
    { value: 'Mobile', icon: 'cellphone', label: 'Mobile' },
  ] as const;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: insets.top + webTopInset + 16,
            paddingBottom: insets.bottom + (Platform.OS === 'web' ? 34 : 20),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="close" size={24} color={C.text} />
          </Pressable>
          <Text style={styles.title}>New Championship</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Name</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="trophy-outline" size={20} color={C.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g., eLiga Season 1"
                placeholderTextColor={C.textMuted}
                value={name}
                onChangeText={setName}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Describe your championship..."
              placeholderTextColor={C.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Type</Text>
            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => {
                  setType('round-robin');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={[styles.toggleBtn, type === 'round-robin' && styles.toggleBtnActive]}
              >
                <Ionicons name="repeat" size={18} color={type === 'round-robin' ? C.background : C.textSecondary} />
                <Text style={[styles.toggleText, type === 'round-robin' && styles.toggleTextActive]}>
                  Round Robin
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setType('groups');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={[styles.toggleBtn, type === 'groups' && styles.toggleBtnActive]}
              >
                <Ionicons name="grid" size={18} color={type === 'groups' ? C.background : C.textSecondary} />
                <Text style={[styles.toggleText, type === 'groups' && styles.toggleTextActive]}>
                  Groups
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Platform</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.platformRow}>
                {PLATFORMS.map((p) => (
                  <Pressable
                    key={p.value}
                    onPress={() => {
                      setPlatform(p.value as any);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    style={[styles.platformChip, platform === p.value && styles.platformChipActive]}
                  >
                    <MaterialCommunityIcons
                      name={p.icon as any}
                      size={16}
                      color={platform === p.value ? C.background : C.textSecondary}
                    />
                    <Text style={[styles.platformText, platform === p.value && styles.platformTextActive]}>
                      {p.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>

          <View style={styles.rowInputs}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Max Players</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="people-outline" size={20} color={C.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={maxPlayers}
                  onChangeText={setMaxPlayers}
                  keyboardType="number-pad"
                  placeholder="8"
                  placeholderTextColor={C.textMuted}
                />
              </View>
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Matchdays</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="calendar-outline" size={20} color={C.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={matchdays}
                  onChangeText={setMatchdays}
                  keyboardType="number-pad"
                  placeholder="7"
                  placeholderTextColor={C.textMuted}
                />
              </View>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Region</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="location-outline" size={20} color={C.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g., Europe, Africa, Global"
                placeholderTextColor={C.textMuted}
                value={region}
                onChangeText={setRegion}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Visibility</Text>
            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => {
                  setVisibility('public');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={[styles.toggleBtn, visibility === 'public' && styles.toggleBtnActive]}
              >
                <Ionicons name="globe-outline" size={18} color={visibility === 'public' ? C.background : C.textSecondary} />
                <Text style={[styles.toggleText, visibility === 'public' && styles.toggleTextActive]}>
                  Public
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setVisibility('private');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                style={[styles.toggleBtn, visibility === 'private' && styles.toggleBtnActive]}
              >
                <Ionicons name="lock-closed-outline" size={18} color={visibility === 'private' ? C.background : C.textSecondary} />
                <Text style={[styles.toggleText, visibility === 'private' && styles.toggleTextActive]}>
                  Private
                </Text>
              </Pressable>
            </View>
          </View>

          {!!error && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={16} color={C.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Pressable
            onPress={handleCreate}
            disabled={loading}
            style={({ pressed }) => [styles.createBtn, { opacity: pressed || loading ? 0.8 : 1 }]}
          >
            <LinearGradient
              colors={[C.primary, C.accent]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.createGradient}
            >
              {loading ? (
                <ActivityIndicator color={C.background} />
              ) : (
                <>
                  <Ionicons name="add-circle" size={22} color={C.background} />
                  <Text style={styles.createText}>Create Championship</Text>
                </>
              )}
            </LinearGradient>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#FFFFFF',
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: Colors.dark.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.inputBorder,
    paddingHorizontal: 16,
    height: 52,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#FFFFFF',
  },
  textArea: {
    backgroundColor: Colors.dark.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.dark.inputBorder,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#FFFFFF',
    minHeight: 80,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.dark.inputBg,
    borderWidth: 1,
    borderColor: Colors.dark.inputBorder,
  },
  toggleBtnActive: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  toggleText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  toggleTextActive: {
    color: Colors.dark.background,
  },
  platformRow: {
    flexDirection: 'row',
    gap: 8,
  },
  platformChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.dark.inputBg,
    borderWidth: 1,
    borderColor: Colors.dark.inputBorder,
  },
  platformChipActive: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  platformText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.dark.textSecondary,
  },
  platformTextActive: {
    color: Colors.dark.background,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 12,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: Colors.dark.danger,
  },
  createBtn: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  createGradient: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
  },
  createText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: Colors.dark.background,
  },
});
