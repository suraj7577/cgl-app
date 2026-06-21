import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../api';
import { colors, radius, shadow, sectionColor } from '../theme';
import AdBanner from '../components/AdBanner';

export default function StatsScreen() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [keep, setKeep] = useState(1);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    api.stats().then((s) => active && setStats(s)).catch(() => {}).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);
  useFocusEffect(load);

  const onReset = () => {
    Alert.alert('Reset statistics', `Keep only your most recent ${keep} test${keep === 1 ? '' : 's'} and clear the rest? This cannot be undone.`,
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: async () => { await api.resetStats(keep); load(); } }]);
  };

  if (loading) return <SafeAreaView style={styles.center}><ActivityIndicator size="large" color={colors.indigo} /></SafeAreaView>;

  const empty = !stats || stats.testsTaken === 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }}>
        <Text style={styles.h1}>Your statistics</Text>

        {empty ? (
          <View style={[styles.panel, shadow.card, { marginTop: 16, alignItems: 'center', paddingVertical: 30 }]}>
            <Text style={{ fontSize: 34 }}>📊</Text>
            <Text style={{ fontWeight: '700', color: colors.ink, marginTop: 8 }}>No data yet</Text>
            <Text style={{ color: colors.muted, marginTop: 4, textAlign: 'center' }}>Take a test and your insights will build up here.</Text>
          </View>
        ) : (
          <>
            <View style={styles.row2}>
              <View style={[styles.kpi, { backgroundColor: colors.indigo }]}>
                <Text style={styles.kpiBig}>{stats.overallAccuracy}%</Text>
                <Text style={styles.kpiLabelW}>Overall accuracy</Text>
              </View>
              <View style={[styles.kpi, styles.kpiLight, shadow.card]}>
                <Text style={[styles.kpiBig, { color: colors.ink }]}>{stats.testsTaken}</Text>
                <Text style={styles.kpiLabel}>Tests analysed</Text>
              </View>
            </View>

            <Panel title="Your strengths" dot={colors.green}>
              {stats.strengths.length ? stats.strengths.map((t) => <Bar key={t.name} name={t.name} acc={t.accuracy} />)
                : <Text style={styles.none}>Take more tests to surface strengths.</Text>}
            </Panel>

            <Panel title="Needs work" dot={colors.red}>
              {stats.needsWork.length ? stats.needsWork.map((t) => <Bar key={t.name} name={t.name} acc={t.accuracy} />)
                : <Text style={styles.none}>Nothing flagged yet.</Text>}
            </Panel>

            <Panel title="By section" dot={colors.indigo}>
              {stats.sections.map((t) => <Bar key={t.name} name={t.name} acc={t.accuracy} />)}
            </Panel>

            <View style={styles.reset}>
              <Text style={styles.resetTitle}>↺ Reset statistics</Text>
              <Text style={styles.resetSub}>Counts in reverse — keep the latest few tests and clear older ones, or set 0 to wipe all.</Text>
              <View style={styles.resetRow}>
                <View style={styles.stepper}>
                  <TouchableOpacity onPress={() => setKeep((k) => Math.max(0, k - 1))} style={styles.stepBtn}><Text style={styles.stepTxt}>−</Text></TouchableOpacity>
                  <Text style={styles.stepVal}>{keep}</Text>
                  <TouchableOpacity onPress={() => setKeep((k) => k + 1)} style={styles.stepBtn}><Text style={styles.stepTxt}>+</Text></TouchableOpacity>
                </View>
                <TouchableOpacity style={styles.resetBtn} onPress={onReset}><Text style={{ color: '#fff', fontWeight: '700' }}>Keep last {keep}</Text></TouchableOpacity>
              </View>
            </View>
          </>
        )}

        <AdBanner style={{ marginTop: 16 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Panel({ title, dot, children }) {
  return (
    <View style={[styles.panel, shadow.card]}>
      <View style={styles.panelHead}><View style={[styles.dot, { backgroundColor: dot }]} /><Text style={styles.panelTitle}>{title}</Text></View>
      {children}
    </View>
  );
}

function Bar({ name, acc }) {
  return (
    <View style={{ marginBottom: 9 }}>
      <View style={styles.barTop}><Text style={styles.barName}>{name}</Text><Text style={styles.barVal}>{acc}%</Text></View>
      <View style={styles.barTrack}><View style={[styles.barFill, { width: `${acc}%`, backgroundColor: sectionColor(acc) }]} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  center: { flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 22, fontWeight: '800', color: colors.ink },
  row2: { flexDirection: 'row', gap: 10, marginTop: 14 },
  kpi: { flex: 1, borderRadius: radius.lg, padding: 14 },
  kpiLight: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line },
  kpiBig: { fontSize: 26, fontWeight: '800', color: '#fff' },
  kpiLabelW: { color: 'rgba(255,255,255,0.85)', fontSize: 10, marginTop: 4 },
  kpiLabel: { color: colors.muted, fontSize: 10, marginTop: 4 },
  panel: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14, marginTop: 12 },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 11 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  panelTitle: { fontWeight: '800', fontSize: 13, color: colors.ink },
  none: { color: colors.muted, fontSize: 12 },
  barTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barName: { fontSize: 12, color: colors.text, fontWeight: '600' },
  barVal: { fontSize: 12, color: colors.muted },
  barTrack: { height: 7, backgroundColor: '#eef0f6', borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  reset: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: '#f0b6b8', padding: 14, marginTop: 14 },
  resetTitle: { fontWeight: '800', fontSize: 13, color: colors.red },
  resetSub: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: 6 },
  resetRow: { flexDirection: 'row', gap: 10, marginTop: 12, alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff' },
  stepBtn: { width: 36, height: 40, backgroundColor: '#f7f8fc', alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 18, color: colors.muted },
  stepVal: { width: 40, textAlign: 'center', fontWeight: '800', fontSize: 14, color: colors.ink },
  resetBtn: { flex: 1, height: 40, borderRadius: 10, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
});
