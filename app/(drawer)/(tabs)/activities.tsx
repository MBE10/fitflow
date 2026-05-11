import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  RefreshControl,
} from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { useFocusEffect } from '@react-navigation/native';
import { Plus, Search, X, ChevronDown } from 'lucide-react-native';

const ACTIVITY_TYPES = [
  { value: 'walking', label: 'Walking', emoji: '🚶' },
  { value: 'running', label: 'Running', emoji: '🏃' },
  { value: 'cycling', label: 'Cycling', emoji: '🚴' },
  { value: 'swimming', label: 'Swimming', emoji: '🏊' },
  { value: 'gym', label: 'Gym', emoji: '🏋️' },
  { value: 'yoga', label: 'Yoga', emoji: '🧘' },
  { value: 'hiking', label: 'Hiking', emoji: '🥾' },
  { value: 'sports', label: 'Sports', emoji: '⚽' },
  { value: 'other', label: 'Other', emoji: '💪' },
];

const INTENSITY_OPTIONS = ['low', 'moderate', 'high'];

type Activity = {
  id: string;
  type: string;
  title: string;
  description: string;
  duration_minutes: number;
  distance_km: number;
  calories_burned: number;
  intensity: string;
  notes: string;
  completed_at: string;
};

export default function ActivitiesScreen() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState<string | null>(null);

  const [formType, setFormType] = useState('running');
  const [formTitle, setFormTitle] = useState('');
  const [formDuration, setFormDuration] = useState('');
  const [formDistance, setFormDistance] = useState('');
  const [formCalories, setFormCalories] = useState('');
  const [formIntensity, setFormIntensity] = useState('moderate');
  const [formNotes, setFormNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchActivities = useCallback(async () => {
    if (!user) return;
    let query = supabase
      .from('activities')
      .select('*')
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false })
      .limit(50);

    if (filterType) query = query.eq('type', filterType);

    const { data } = await query;
    if (data) setActivities(data as Activity[]);
  }, [user, filterType]);

  useFocusEffect(
    useCallback(() => {
      fetchActivities();
    }, [fetchActivities])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchActivities();
    setRefreshing(false);
  };

  const resetForm = () => {
    setFormType('running');
    setFormTitle('');
    setFormDuration('');
    setFormDistance('');
    setFormCalories('');
    setFormIntensity('moderate');
    setFormNotes('');
  };

  const handleSave = async () => {
    if (!user || !formDuration) return;
    setSaving(true);
    const typeObj = ACTIVITY_TYPES.find((t) => t.value === formType);
    await supabase.from('activities').insert({
      user_id: user.id,
      type: formType,
      title: formTitle || typeObj?.label || formType,
      duration_minutes: parseInt(formDuration) || 0,
      distance_km: parseFloat(formDistance) || 0,
      calories_burned: parseInt(formCalories) || 0,
      intensity: formIntensity,
      notes: formNotes,
    });
    resetForm();
    setShowModal(false);
    setSaving(false);
    fetchActivities();
  };

  const filtered = activities.filter(
    (a) =>
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.type.toLowerCase().includes(search.toLowerCase())
  );

  const typeEmoji = (type: string) => {
    const found = ACTIVITY_TYPES.find((t) => t.value === type);
    return found?.emoji || '💪';
  };

  const intensityColor = (i: string) => {
    switch (i) {
      case 'low': return '#4CAF50';
      case 'moderate': return '#FF9800';
      case 'high': return '#E8553A';
      default: return '#888';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Activities</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowModal(true)} activeOpacity={0.7}>
          <Plus size={20} color="#fff" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <Search size={18} color="#666" strokeWidth={2} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search activities..."
            placeholderTextColor="#666"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterRow}
        contentContainerStyle={styles.filterContent}
      >
        <TouchableOpacity
          style={[styles.filterChip, !filterType && styles.filterChipActive]}
          onPress={() => setFilterType(null)}
        >
          <Text style={[styles.filterText, !filterType && styles.filterTextActive]}>All</Text>
        </TouchableOpacity>
        {ACTIVITY_TYPES.map((t) => (
          <TouchableOpacity
            key={t.value}
            style={[styles.filterChip, filterType === t.value && styles.filterChipActive]}
            onPress={() => setFilterType(filterType === t.value ? null : t.value)}
          >
            <Text style={styles.filterEmoji}>{t.emoji}</Text>
            <Text style={[styles.filterText, filterType === t.value && styles.filterTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#E8553A" />}
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🏃</Text>
            <Text style={styles.emptyText}>No activities found</Text>
            <Text style={styles.emptySub}>Log your first activity to get started</Text>
          </View>
        ) : (
          filtered.map((act) => (
            <View key={act.id} style={styles.activityCard}>
              <View style={styles.cardLeft}>
                <View style={styles.cardEmojiWrap}>
                  <Text style={styles.cardEmoji}>{typeEmoji(act.type)}</Text>
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle}>{act.title}</Text>
                  <Text style={styles.cardMeta}>
                    {act.duration_minutes} min
                    {act.distance_km > 0 ? ` · ${act.distance_km} km` : ''}
                    {act.calories_burned > 0 ? ` · ${act.calories_burned} cal` : ''}
                  </Text>
                  {act.notes ? <Text style={styles.cardNotes}>{act.notes}</Text> : null}
                </View>
              </View>
              <View style={styles.cardRight}>
                <View style={[styles.intensityBadge, { backgroundColor: intensityColor(act.intensity) + '22' }]}>
                  <Text style={[styles.intensityText, { color: intensityColor(act.intensity) }]}>
                    {act.intensity}
                  </Text>
                </View>
                <Text style={styles.cardDate}>
                  {new Date(act.completed_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log Activity</Text>
              <TouchableOpacity onPress={() => { setShowModal(false); resetForm(); }}>
                <X size={24} color="#888" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.formLabel}>Type</Text>
              <View style={styles.typeGrid}>
                {ACTIVITY_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t.value}
                    style={[styles.typeChip, formType === t.value && styles.typeChipActive]}
                    onPress={() => setFormType(t.value)}
                  >
                    <Text style={styles.typeEmoji}>{t.emoji}</Text>
                    <Text style={[styles.typeLabel, formType === t.value && styles.typeLabelActive]}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.formLabel}>Title (optional)</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. Morning jog in the park"
                placeholderTextColor="#666"
                value={formTitle}
                onChangeText={setFormTitle}
              />

              <View style={styles.formRow}>
                <View style={styles.formHalf}>
                  <Text style={styles.formLabel}>Duration (min)</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="30"
                    placeholderTextColor="#666"
                    value={formDuration}
                    onChangeText={setFormDuration}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.formHalf}>
                  <Text style={styles.formLabel}>Distance (km)</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="0"
                    placeholderTextColor="#666"
                    value={formDistance}
                    onChangeText={setFormDistance}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={styles.formHalf}>
                  <Text style={styles.formLabel}>Calories</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="0"
                    placeholderTextColor="#666"
                    value={formCalories}
                    onChangeText={setFormCalories}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.formHalf}>
                  <Text style={styles.formLabel}>Intensity</Text>
                  <View style={styles.intensityRow}>
                    {INTENSITY_OPTIONS.map((i) => (
                      <TouchableOpacity
                        key={i}
                        style={[styles.intensityOption, formIntensity === i && { backgroundColor: intensityColor(i) }]}
                        onPress={() => setFormIntensity(i)}
                      >
                        <Text style={[styles.intensityOptionText, formIntensity === i && { color: '#fff' }]}>
                          {i.charAt(0).toUpperCase() + i.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              <Text style={styles.formLabel}>Notes (optional)</Text>
              <TextInput
                style={[styles.formInput, { height: 80 }]}
                placeholder="How did it feel?"
                placeholderTextColor="#666"
                value={formNotes}
                onChangeText={setFormNotes}
                multiline
                textAlignVertical="top"
              />

              <TouchableOpacity
                style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save Activity'}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0D0D' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 12,
  },
  pageTitle: {
    fontFamily: 'SpaceGrotesk-Bold',
    fontSize: 28,
    color: '#F5F5F5',
    letterSpacing: -0.5,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E8553A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchRow: { paddingHorizontal: 20, marginBottom: 12 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151515',
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#1E1E1E',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'DMSans-Regular',
    fontSize: 15,
    color: '#F5F5F5',
    paddingVertical: 12,
  },
  filterRow: { maxHeight: 44, marginBottom: 8 },
  filterContent: { paddingHorizontal: 20, gap: 8 },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  filterChipActive: {
    backgroundColor: '#E8553A22',
    borderColor: '#E8553A',
  },
  filterEmoji: { fontSize: 14 },
  filterText: {
    fontFamily: 'DMSans-Medium',
    fontSize: 13,
    color: '#888',
  },
  filterTextActive: { color: '#E8553A' },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingBottom: 24 },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: {
    fontFamily: 'DMSans-Medium',
    fontSize: 16,
    color: '#888',
  },
  emptySub: {
    fontFamily: 'DMSans-Regular',
    fontSize: 13,
    color: '#555',
    marginTop: 4,
  },
  activityCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#151515',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1E1E1E',
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  cardEmojiWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardEmoji: { fontSize: 20 },
  cardInfo: { marginLeft: 12, flex: 1 },
  cardTitle: {
    fontFamily: 'DMSans-Medium',
    fontSize: 15,
    color: '#F5F5F5',
  },
  cardMeta: {
    fontFamily: 'DMSans-Regular',
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  cardNotes: {
    fontFamily: 'DMSans-Regular',
    fontSize: 12,
    color: '#555',
    marginTop: 2,
    fontStyle: 'italic',
  },
  cardRight: { alignItems: 'flex-end', gap: 6 },
  intensityBadge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  intensityText: {
    fontFamily: 'DMSans-Medium',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  cardDate: {
    fontFamily: 'DMSans-Regular',
    fontSize: 12,
    color: '#555',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#111',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontFamily: 'SpaceGrotesk-Bold',
    fontSize: 22,
    color: '#F5F5F5',
  },
  formLabel: {
    fontFamily: 'DMSans-Medium',
    fontSize: 13,
    color: '#AAA',
    marginBottom: 8,
    marginTop: 12,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  typeChipActive: {
    backgroundColor: '#E8553A22',
    borderColor: '#E8553A',
  },
  typeEmoji: { fontSize: 16 },
  typeLabel: {
    fontFamily: 'DMSans-Medium',
    fontSize: 13,
    color: '#888',
  },
  typeLabelActive: { color: '#E8553A' },
  formInput: {
    fontFamily: 'DMSans-Regular',
    fontSize: 15,
    backgroundColor: '#1A1A1A',
    borderRadius: 10,
    padding: 14,
    color: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  formHalf: { flex: 1 },
  intensityRow: {
    flexDirection: 'row',
    gap: 6,
  },
  intensityOption: {
    flex: 1,
    backgroundColor: '#1A1A1A',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  intensityOptionText: {
    fontFamily: 'DMSans-Medium',
    fontSize: 12,
    color: '#888',
  },
  saveButton: {
    backgroundColor: '#E8553A',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 32,
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: {
    fontFamily: 'SpaceGrotesk-Bold',
    fontSize: 16,
    color: '#fff',
  },
});
