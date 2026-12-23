import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { calculateVolume, estimateOneRepMax, formatKg } from './src/domain/progress';

type Exercise = { id: string; name: string; muscle: string; emoji: string };
type LoggedSet = { weight: number; reps: number };
type Workout = { id: string; date: string; exercise: string; sets: LoggedSet[] };
const GREEN = '#C7F36B';
const MUTED = '#899184';
const EXERCISES: Exercise[] = [
  { id: 'bench', name: 'Bench Press', muscle: 'Chest', emoji: '▰' },
  { id: 'squat', name: 'Barbell Squat', muscle: 'Legs', emoji: '◈' },
  { id: 'deadlift', name: 'Deadlift', muscle: 'Back', emoji: '⬆' },
  { id: 'curl', name: 'Bicep Curl', muscle: 'Arms', emoji: '↗' },
  { id: 'shoulder', name: 'Shoulder Press', muscle: 'Shoulders', emoji: '✳' },
  { id: 'row', name: 'Bent-over Row', muscle: 'Back', emoji: '≋' }
];
const STORAGE_KEY = 'liftlog.workouts.v1';

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function ProgressRing({ progress }: { progress: number }) {
  const size = 76;
  const radius = 29;
  const circumference = 2 * Math.PI * radius;
  const animated = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(animated, { toValue: Math.min(progress, 100), duration: 1000, useNativeDriver: false }).start();
  }, [progress, animated]);
  const dash = animated.interpolate({ inputRange: [0, 100], outputRange: [circumference, 0] });
  return <Svg width={size} height={size} viewBox="0 0 76 76">
    <Circle cx="38" cy="38" r={radius} stroke="#30372B" strokeWidth="7" fill="none" />
    <AnimatedCircle cx="38" cy="38" r={radius} stroke={GREEN} strokeWidth="7" strokeLinecap="round" fill="none" strokeDasharray={circumference} strokeDashoffset={dash} rotation="-90" origin="38, 38" />
  </Svg>;
}
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function App() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<'Home' | 'History' | 'Progress'>('Home');
  const [modal, setModal] = useState(false);
  const [exercise, setExercise] = useState(EXERCISES[0]);
  const [weight, setWeight] = useState('40');
  const [reps, setReps] = useState('10');
  const [sets, setSets] = useState<LoggedSet[]>([]);
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(raw => {
      if (raw) setWorkouts(JSON.parse(raw) as Workout[]);
    }).catch(() => undefined).finally(() => setLoaded(true));
    Animated.spring(entrance, { toValue: 1, useNativeDriver: true, tension: 38, friction: 8 }).start();
  }, [entrance]);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(workouts)).catch(() => undefined);
  }, [workouts, loaded]);

  const totalVolume = useMemo(() => workouts.reduce((sum, workout) => sum + calculateVolume(workout.sets), 0), [workouts]);
  const exerciseStats = useMemo(() => EXERCISES.map(item => {
    const entries = workouts.filter(w => w.exercise === item.name);
    const best = entries.flatMap(w => w.sets).reduce((max, s) => Math.max(max, estimateOneRepMax(s.weight, s.reps)), 0);
    return { ...item, sessions: entries.length, best };
  }), [workouts]);
  const recent = workouts.slice(0, 4);
  const totalSets = workouts.reduce((sum, w) => sum + w.sets.length, 0);
  const animatedStyle = { opacity: entrance, transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] };

  function addSet() {
    const w = Number(weight);
    const r = Number(reps);
    if (Number.isFinite(w) && Number.isFinite(r) && w > 0 && Number.isInteger(r) && r > 0) setSets(current => [...current, { weight: w, reps: r }]);
  }

  function saveWorkout() {
    if (!sets.length || sets.some(set => !Number.isFinite(set.weight) || set.weight <= 0 || !Number.isInteger(set.reps) || set.reps <= 0)) return;
    const workout: Workout = { id: String(Date.now()), date: new Date().toISOString(), exercise: exercise.name, sets };
    setWorkouts(current => [workout, ...current]);
    setSets([]);
    setModal(false);
  }

  return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="light-content" backgroundColor="#10130F" />
    <View style={styles.header}>
      <View><Text style={styles.brand}>LIFT<Text style={{ color: GREEN }}>LOG</Text></Text><Text style={styles.eyebrow}>YOUR STRENGTH JOURNEY</Text></View>
      <View style={styles.avatar}><Text style={styles.avatarText}>✦</Text></View>
    </View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Animated.View style={animatedStyle}>
        {tab === 'Home' && <>
          <View style={styles.greetingRow}>
            <View><Text style={styles.muted}>{new Date().toLocaleDateString(undefined, { weekday: 'long' }).toUpperCase()} · LET'S GET STRONGER</Text><Text style={styles.heading}>Make it <Text style={styles.green}>count.</Text></Text></View>
            <ProgressRing progress={Math.min(totalSets / 20 * 100, 100)} />
          </View>
          <Card style={styles.hero}>
            <View style={styles.heroTop}><Text style={styles.heroLabel}>TOTAL LIFTED VOLUME</Text><Text style={styles.liveDot}>● LIVE</Text></View>
            <View style={styles.heroNumberRow}><Text style={styles.heroNumber}>{Math.round(totalVolume).toLocaleString()}</Text><Text style={styles.heroUnit}>KG</Text></View>
            <Text style={styles.heroFoot}>Across all your logged workouts</Text>
            <View style={styles.heroLine}><View style={[styles.heroLineFill, { width: `${Math.min((totalSets / 20) * 100, 100)}%` }]} /></View>
          </Card>
          <View style={styles.statsRow}>
            <Card style={styles.stat}><Text style={styles.statIcon}>◉</Text><Text style={styles.statValue}>{workouts.length}</Text><Text style={styles.statLabel}>WORKOUTS</Text></Card>
            <Card style={styles.stat}><Text style={styles.statIcon}>▤</Text><Text style={styles.statValue}>{totalSets}</Text><Text style={styles.statLabel}>TOTAL SETS</Text></Card>
            <Card style={styles.stat}><Text style={styles.statIcon}>↗</Text><Text style={styles.statValue}>{exerciseStats.filter(x => x.best > 0).length}</Text><Text style={styles.statLabel}>MOVEMENTS</Text></Card>
          </View>
          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Quick start</Text><Text style={styles.muted}>PICK YOUR MOVEMENT</Text></View>
          <View style={styles.exerciseGrid}>
            {EXERCISES.slice(0, 4).map(item => <Pressable key={item.id} onPress={() => { setExercise(item); setModal(true); }} style={({ pressed }) => [styles.exerciseTile, pressed && styles.pressed]}>
              <Text style={styles.exerciseGlyph}>{item.emoji}</Text><Text style={styles.exerciseName}>{item.name}</Text><Text style={styles.exerciseMuscle}>{item.muscle}</Text>
            </Pressable>)}
          </View>
          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Recent sessions</Text><Pressable onPress={() => setTab('History')}><Text style={styles.link}>VIEW ALL ↗</Text></Pressable></View>
          {recent.length ? recent.map(item => <WorkoutRow key={item.id} workout={item} />) : <Card style={styles.empty}><Text style={styles.emptyIcon}>◌</Text><Text style={styles.emptyTitle}>Your story starts here</Text><Text style={styles.muted}>Log your first set and watch your progress grow.</Text></Card>}
          <Pressable style={styles.primaryButton} onPress={() => setModal(true)}><Text style={styles.primaryButtonText}>＋  LOG A WORKOUT</Text></Pressable>
        </>}
        {tab === 'History' && <>
          <Text style={styles.kicker}>YOUR TRAINING JOURNAL</Text><Text style={styles.heading}>The <Text style={styles.green}>work.</Text></Text>
          <Text style={styles.mutedBlock}>Every rep adds up. Here's your training history.</Text>
          {workouts.length ? workouts.map(item => <WorkoutRow key={item.id} workout={item} />) : <EmptyState />}
          <Pressable style={styles.primaryButton} onPress={() => setModal(true)}><Text style={styles.primaryButtonText}>＋  LOG A WORKOUT</Text></Pressable>
        </>}
        {tab === 'Progress' && <>
          <Text style={styles.kicker}>DATA DOESN'T LIE</Text><Text style={styles.heading}>Your <Text style={styles.green}>progress.</Text></Text>
          <Card style={styles.progressHero}><Text style={styles.heroLabel}>TOTAL TRAINING VOLUME</Text><Text style={styles.progressValue}>{Math.round(totalVolume).toLocaleString()} <Text style={styles.heroUnit}>KG</Text></Text><Text style={styles.muted}>Lifetime volume across logged sets</Text></Card>
          <Text style={styles.sectionTitle}>Estimated one-rep max</Text>
          <Text style={styles.mutedBlock}>Epley formula · weight × (1 + reps ÷ 30)</Text>
          {exerciseStats.filter(x => x.best > 0).map(item => <Card key={item.id} style={styles.recordRow}><View><Text style={styles.exerciseName}>{item.name}</Text><Text style={styles.exerciseMuscle}>{item.sessions} logged sessions</Text></View><View style={{ alignItems: 'flex-end' }}><Text style={styles.recordValue}>{formatKg(item.best)} kg</Text><Text style={styles.recordCaption}>EST. 1RM</Text></View></Card>)}
          {!workouts.length && <EmptyState />}
          <Card style={styles.tip}><Text style={styles.tipTitle}>✦  PROGRESS TIP</Text><Text style={styles.muted}>Compare the same movement over time. Small, consistent increases are more useful than chasing a personal record every session.</Text></Card>
        </>}
      </Animated.View>
    </ScrollView>
    <View style={styles.tabBar}>
      {(['Home', 'History', 'Progress'] as const).map(item => <Pressable key={item} onPress={() => setTab(item)} style={styles.tabItem}><Text style={[styles.tabIcon, tab === item && styles.tabActive]}>{item === 'Home' ? '⌂' : item === 'History' ? '▤' : '⌁'}</Text><Text style={[styles.tabLabel, tab === item && styles.tabActive]}>{item.toUpperCase()}</Text></Pressable>)}
      <Pressable onPress={() => setModal(true)} style={styles.addTab}><Text style={styles.addTabText}>＋</Text></Pressable>
    </View>
    <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
      <KeyboardAvoidingView style={styles.modalShade} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalCard}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}><View><Text style={styles.kicker}>NEW TRAINING ENTRY</Text><Text style={styles.modalTitle}>Log your <Text style={styles.green}>sets.</Text></Text></View><Pressable onPress={() => setModal(false)}><Text style={styles.close}>✕</Text></Pressable></View>
          <Text style={styles.fieldLabel}>EXERCISE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pickerScroll}>{EXERCISES.map(item => <Pressable key={item.id} onPress={() => setExercise(item)} style={[styles.pickerChip, exercise.id === item.id && styles.pickerSelected]}><Text style={[styles.pickerText, exercise.id === item.id && styles.pickerTextSelected]}>{item.name}</Text></Pressable>)}</ScrollView>
          <View style={styles.inputRow}><View style={styles.inputGroup}><Text style={styles.fieldLabel}>WEIGHT (KG)</Text><TextInput keyboardType="decimal-pad" value={weight} onChangeText={setWeight} style={styles.numberInput} /></View><View style={styles.inputGroup}><Text style={styles.fieldLabel}>REPS</Text><TextInput keyboardType="number-pad" value={reps} onChangeText={setReps} style={styles.numberInput} /></View><Pressable onPress={addSet} style={styles.addSet}><Text style={styles.addSetText}>＋</Text></Pressable></View>
          <Text style={styles.fieldLabel}>SETS · {sets.length} TOTAL</Text>
          <ScrollView style={styles.setList} nestedScrollEnabled>{sets.map((set, index) => <View key={index} style={styles.setLine}><Text style={styles.setIndex}>SET {index + 1}</Text><Text style={styles.setDetail}>{set.weight} kg  ×  {set.reps} reps</Text><Pressable onPress={() => setSets(current => current.filter((_, i) => i !== index))}><Text style={styles.removeSet}>×</Text></Pressable></View>)}</ScrollView>
          <View style={styles.modalSummary}><Text style={styles.muted}>SESSION VOLUME</Text><Text style={styles.summaryValue}>{calculateVolume(sets).toLocaleString()} kg</Text></View>
          <Pressable disabled={!sets.length} onPress={saveWorkout} style={[styles.primaryButton, !sets.length && { opacity: 0.4 }]}><Text style={styles.primaryButtonText}>SAVE WORKOUT  ↗</Text></Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </SafeAreaView>;
}

function WorkoutRow({ workout }: { workout: Workout }) {
  return <Card style={styles.workoutRow}><View style={styles.workoutGlyph}><Text style={styles.exerciseGlyph}>▰</Text></View><View style={{ flex: 1 }}><Text style={styles.exerciseName}>{workout.exercise}</Text><Text style={styles.exerciseMuscle}>{new Date(workout.date).toLocaleDateString()} · {workout.sets.length} sets</Text></View><View style={{ alignItems: 'flex-end' }}><Text style={styles.recordValue}>{Math.round(calculateVolume(workout.sets))}</Text><Text style={styles.recordCaption}>KG VOL.</Text></View></Card>;
}

function EmptyState() {
  return <Card style={styles.empty}><Text style={styles.emptyIcon}>◌</Text><Text style={styles.emptyTitle}>Nothing logged yet</Text><Text style={styles.muted}>Start with one exercise. Consistency builds strength.</Text></Card>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#10130F' },
  header: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: '#F4F6EF', fontSize: 22, fontWeight: '900', letterSpacing: 1.8 },
  eyebrow: { color: MUTED, fontSize: 8, letterSpacing: 2.1, marginTop: 2, fontWeight: '700' },
  avatar: { width: 38, height: 38, borderRadius: 14, backgroundColor: '#252D1D', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#3B4929' },
  avatarText: { color: GREEN, fontSize: 19 },
  content: { paddingHorizontal: 20, paddingBottom: 28 },
  greetingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 18 },
  muted: { color: MUTED, fontSize: 10, letterSpacing: 0.7 },
  mutedBlock: { color: MUTED, fontSize: 12, lineHeight: 19, marginTop: 7, marginBottom: 20 },
  heading: { color: '#F3F5EF', fontSize: 32, fontWeight: '800', letterSpacing: -1.2, marginTop: 5 },
  green: { color: GREEN },
  card: { backgroundColor: '#1A1F18', borderRadius: 18, borderWidth: 1, borderColor: '#293025', padding: 16, marginBottom: 10 },
  hero: { backgroundColor: '#252E1D', borderColor: '#3C4B2B', padding: 19, marginBottom: 12 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between' },
  heroLabel: { color: '#AEB99D', fontSize: 9, fontWeight: '800', letterSpacing: 1.4 },
  liveDot: { color: GREEN, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  heroNumberRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 10 },
  heroNumber: { color: '#F4F6EF', fontSize: 42, fontWeight: '800', letterSpacing: -1.5 },
  heroUnit: { color: GREEN, fontSize: 13, fontWeight: '800', marginLeft: 7 },
  heroFoot: { color: '#AAB39F', fontSize: 10, marginTop: 1 },
  heroLine: { height: 4, backgroundColor: '#3B472F', borderRadius: 5, marginTop: 18, overflow: 'hidden' },
  heroLineFill: { height: 4, backgroundColor: GREEN, borderRadius: 5 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 23 },
  stat: { flex: 1, padding: 12, marginBottom: 0 },
  statIcon: { color: GREEN, fontSize: 16 },
  statValue: { color: '#F3F5EF', fontSize: 23, fontWeight: '800', marginTop: 8 },
  statLabel: { color: MUTED, fontSize: 8, letterSpacing: 0.8, marginTop: 2, fontWeight: '700' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 12 },
  sectionTitle: { color: '#F1F3EC', fontSize: 16, fontWeight: '800', marginBottom: 10 },
  link: { color: GREEN, fontSize: 9, letterSpacing: 1, fontWeight: '800' },
  exerciseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 19 },
  exerciseTile: { width: '48%', flexGrow: 1, backgroundColor: '#1A1F18', borderWidth: 1, borderColor: '#293025', borderRadius: 16, padding: 14, minHeight: 112, justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.97 }], borderColor: GREEN },
  exerciseGlyph: { color: GREEN, fontSize: 22, fontWeight: '800', marginBottom: 8 },
  exerciseName: { color: '#F0F2EB', fontSize: 12, fontWeight: '800' },
  exerciseMuscle: { color: MUTED, fontSize: 10, marginTop: 4 },
  workoutRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  workoutGlyph: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#293321', alignItems: 'center', justifyContent: 'center' },
  recordValue: { color: GREEN, fontSize: 16, fontWeight: '800' },
  recordCaption: { color: MUTED, fontSize: 8, letterSpacing: 1, marginTop: 3 },
  empty: { alignItems: 'center', paddingVertical: 27 },
  emptyIcon: { color: GREEN, fontSize: 30, marginBottom: 8 },
  emptyTitle: { color: '#F1F3EC', fontWeight: '800', fontSize: 14, marginBottom: 5 },
  primaryButton: { backgroundColor: GREEN, borderRadius: 14, paddingVertical: 17, alignItems: 'center', marginTop: 12, marginBottom: 15 },
  primaryButtonText: { color: '#18200F', fontSize: 11, fontWeight: '900', letterSpacing: 1.1 },
  tabBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 4 : 10, backgroundColor: '#171B15', borderTopWidth: 1, borderTopColor: '#293025' },
  tabItem: { alignItems: 'center', flex: 1, gap: 3 },
  tabIcon: { color: MUTED, fontSize: 20 },
  tabLabel: { color: MUTED, fontSize: 8, letterSpacing: 1, fontWeight: '800' },
  tabActive: { color: GREEN },
  addTab: { width: 42, height: 38, backgroundColor: GREEN, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  addTabText: { color: '#17200F', fontSize: 24, lineHeight: 27, fontWeight: '500' },
  kicker: { color: GREEN, fontSize: 9, letterSpacing: 1.7, fontWeight: '800', marginTop: 14 },
  progressHero: { padding: 20, marginTop: 14, marginBottom: 22 },
  progressValue: { color: '#F3F5EF', fontSize: 34, fontWeight: '900', marginVertical: 10 },
  tip: { borderColor: '#3B4929', marginTop: 18 },
  tipTitle: { color: GREEN, fontWeight: '900', fontSize: 10, letterSpacing: 1, marginBottom: 9 },
  recordRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  modalShade: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.72)' },
  modalCard: { backgroundColor: '#171C15', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 24, maxHeight: '92%', borderWidth: 1, borderColor: '#34402B' },
  modalHandle: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#4B5545', alignSelf: 'center', marginBottom: 17 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 17 },
  modalTitle: { color: '#F3F5EF', fontSize: 27, fontWeight: '900', marginTop: 5 },
  close: { color: MUTED, fontSize: 22, padding: 8 },
  fieldLabel: { color: MUTED, fontSize: 9, letterSpacing: 1.2, fontWeight: '800', marginBottom: 9, marginTop: 10 },
  pickerScroll: { flexGrow: 0, marginBottom: 9 },
  pickerChip: { paddingHorizontal: 13, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#343D2F', marginRight: 7, backgroundColor: '#20271C' },
  pickerSelected: { backgroundColor: '#354426', borderColor: GREEN },
  pickerText: { color: '#A9B19F', fontSize: 10, fontWeight: '700' },
  pickerTextSelected: { color: GREEN },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 5 },
  inputGroup: { flex: 1 },
  numberInput: { backgroundColor: '#242B20', borderWidth: 1, borderColor: '#3A4630', borderRadius: 12, color: '#F3F5EF', fontSize: 22, fontWeight: '800', paddingHorizontal: 14, paddingVertical: 11 },
  addSet: { width: 48, height: 49, backgroundColor: GREEN, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 1 },
  addSetText: { color: '#17200F', fontSize: 25, fontWeight: '700' },
  setList: { maxHeight: 116, backgroundColor: '#20261C', borderRadius: 12, paddingHorizontal: 12 },
  setLine: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#333C2D' },
  setIndex: { color: MUTED, fontSize: 9, fontWeight: '800', width: 55 },
  setDetail: { color: '#EDF0E7', fontSize: 12, fontWeight: '700', flex: 1 },
  removeSet: { color: '#E58D7D', fontSize: 21, paddingHorizontal: 5 },
  modalSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15 },
  summaryValue: { color: GREEN, fontSize: 18, fontWeight: '900' }
});