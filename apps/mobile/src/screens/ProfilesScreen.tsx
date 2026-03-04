import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, TextInput, Modal, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NightBackground } from '../components/NightBackground';
import { colors } from '../constants/theme';
import { api, clearTokens } from '../lib/api';

const AVATAR_COLORS = ['#6B48C8', '#C8524A', '#4A8CC4', '#4AC87A', '#C8A84A', '#C84A9A'];

export default function ProfilesScreen({ navigation }: any) {
  const [profiles, setProfiles] = useState<any[]>([]);
  const [quota, setQuota] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [character, setCharacter] = useState('');
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const fetchProfiles = useCallback(async () => {
    try {
      const [pRes, qRes] = await Promise.all([api.get('/profiles'), api.get('/quota')]);
      setProfiles(pRes.data);
      setQuota(qRes.data);
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { fetchProfiles(); }, [fetchProfiles]));

  const activate = async (id: string) => {
    await api.put(`/profiles/${id}/activate`).catch(() => {});
    fetchProfiles();
  };

  const deleteProfile = (id: string, pName: string) => {
    Alert.alert(`Delete ${pName}?`, 'This will remove the profile (stories are kept).', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await api.delete(`/profiles/${id}`).catch(() => {}); fetchProfiles(); } },
    ]);
  };

  const saveProfile = async () => {
    if (!name.trim()) { Alert.alert('Error', 'Name is required'); return; }
    setSaving(true);
    try {
      await api.post('/profiles', { name: name.trim(), favCharacter: character.trim() || undefined, avatarColor: color });
      setShowModal(false); setName(''); setCharacter(''); setColor(AVATAR_COLORS[0]);
      fetchProfiles();
    } catch (err: any) {
      if (err.response?.data?.error === 'PROFILE_LIMIT_REACHED') {
        Alert.alert('Profile Limit', 'Free plan allows 1 child profile. Upgrade for up to 5.', [
          { text: 'Upgrade', onPress: () => { setShowModal(false); navigation.navigate('Paywall'); } },
          { text: 'Cancel', style: 'cancel' },
        ]);
      } else {
        Alert.alert('Error', 'Could not save profile');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await api.post('/auth/logout').catch(() => {});
    await clearTokens();
    navigation.replace('Login');
  };

  return (
    <NightBackground>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Profiles & Settings</Text>

        <Text style={styles.sectionLabel}>Children's Profiles</Text>
        {profiles.map(p => (
          <View key={p.id} style={[styles.profileCard, p.isActive && styles.profileCardActive]}>
            <View style={[styles.avatar, { backgroundColor: p.avatarColor }]}>
              <Text style={styles.avatarText}>{p.name[0]}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{p.name}</Text>
              {p.favCharacter ? <Text style={styles.profileSub}>Loves {p.favCharacter}</Text> : null}
            </View>
            <View style={styles.profileActions}>
              {!p.isActive && (
                <TouchableOpacity style={styles.activateBtn} onPress={() => activate(p.id)}>
                  <Text style={styles.activateBtnText}>Set Active</Text>
                </TouchableOpacity>
              )}
              {p.isActive && <Text style={styles.activeTag}>✓ Active</Text>}
              <TouchableOpacity onPress={() => deleteProfile(p.id, p.name)} style={styles.deleteBtn}>
                <Text style={styles.deleteBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Text style={styles.addBtnText}>+ Add Child Profile</Text>
        </TouchableOpacity>

        {quota && (
          <View style={styles.planCard}>
            <Text style={styles.sectionLabel}>Your Plan</Text>
            <Text style={styles.planTier}>{quota.tier === 'premium' ? '⭐ Premium' : '🌙 Free'}</Text>
            {quota.tier === 'free' && (
              <>
                <Text style={styles.planDetail}>{quota.storiesUsed}/{quota.storiesLimit} stories used today · 1 profile · 10 story history</Text>
                <TouchableOpacity style={styles.upgradeBtn} onPress={() => navigation.navigate('Paywall')}>
                  <Text style={styles.upgradeBtnText}>Upgrade to Premium</Text>
                </TouchableOpacity>
              </>
            )}
            {quota.tier === 'premium' && (
              <Text style={styles.planDetail}>Unlimited stories · 5 profiles · Full history</Text>
            )}
          </View>
        )}

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Add Profile Modal */}
      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Child Profile</Text>

            <Text style={styles.label}>Name *</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Mia" placeholderTextColor={colors.textMuted} />

            <Text style={styles.label}>Favourite Character</Text>
            <TextInput style={styles.input} value={character} onChangeText={setCharacter} placeholder="e.g. Bluey" placeholderTextColor={colors.textMuted} />

            <Text style={styles.label}>Profile Colour</Text>
            <View style={styles.colorRow}>
              {AVATAR_COLORS.map(c => (
                <TouchableOpacity key={c} style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorDotActive]} onPress={() => setColor(c)} />
              ))}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setShowModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSave, saving && styles.btnDisabled]} onPress={saveProfile} disabled={saving}>
                <Text style={styles.modalSaveText}>{saving ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </NightBackground>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, paddingTop: 56, paddingBottom: 60 },
  heading: { fontSize: 24, fontWeight: 'bold', color: colors.star, marginBottom: 24 },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', color: colors.textMuted, marginBottom: 12 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.soft, borderRadius: 16, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  profileCardActive: { borderColor: colors.violet },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
  profileInfo: { flex: 1 },
  profileName: { color: colors.star, fontWeight: '700', fontSize: 15 },
  profileSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  profileActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  activateBtn: { backgroundColor: 'rgba(107,72,200,0.3)', borderRadius: 8, paddingVertical: 5, paddingHorizontal: 10 },
  activateBtnText: { color: '#B09EFF', fontSize: 12, fontWeight: '700' },
  activeTag: { color: colors.gold, fontSize: 12, fontWeight: '700' },
  deleteBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,100,100,0.15)', alignItems: 'center', justifyContent: 'center' },
  deleteBtnText: { color: '#FF6B6B', fontSize: 13 },
  addBtn: { backgroundColor: colors.soft, borderRadius: 14, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: colors.border, marginBottom: 28 },
  addBtnText: { color: colors.violet, fontWeight: 'bold', fontSize: 15 },
  planCard: { backgroundColor: colors.soft, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.border, marginBottom: 24 },
  planTier: { fontSize: 18, fontWeight: 'bold', color: colors.star, marginBottom: 6 },
  planDetail: { color: colors.textMuted, fontSize: 13, lineHeight: 18, marginBottom: 14 },
  upgradeBtn: { backgroundColor: colors.indigo, borderRadius: 12, padding: 13, alignItems: 'center' },
  upgradeBtnText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  logoutBtn: { padding: 16, alignItems: 'center' },
  logoutText: { color: colors.textMuted, fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#12143D', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 28, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.star, marginBottom: 20 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', color: colors.textMuted, marginBottom: 8 },
  input: { backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 15, color: colors.star, marginBottom: 16 },
  colorRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  colorDot: { width: 36, height: 36, borderRadius: 18 },
  colorDotActive: { borderWidth: 3, borderColor: 'white' },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalCancel: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  modalCancelText: { color: colors.textMuted, fontWeight: '600' },
  modalSave: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: colors.indigo, alignItems: 'center' },
  btnDisabled: { opacity: 0.6 },
  modalSaveText: { color: 'white', fontWeight: 'bold' },
});
