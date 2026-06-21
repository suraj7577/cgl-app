import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { colors, radius, shadow } from '../theme';

export default function PaperSelectScreen({ navigation }) {
  const [papers, setPapers] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let active = true;
    api.listPapers().then((d) => active && setPapers(d.papers.filter((p) => p.tier === 2))).catch((e) => active && setErr(e));
    return () => { active = false; };
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}><Text style={{ color: colors.muted, fontSize: 18 }}>‹</Text></TouchableOpacity>
        <View>
          <Text style={styles.title}>Tier 2 Exam</Text>
          <Text style={styles.sub}>Choose a paper (SSC CGL 2026 pattern)</Text>
        </View>
      </View>

      {err ? (
        <View style={styles.center}><Text style={{ fontSize: 30 }}>⚠️</Text><Text style={styles.muted}>{err.message || 'Could not load papers'}</Text></View>
      ) : !papers ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.indigo} /></View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          {papers.map((p) => (
            <TouchableOpacity key={p.id} activeOpacity={0.9} onPress={() => navigation.navigate('Exam', { paperId: p.id })}>
              <View style={[styles.card, shadow.card]}>
                <View style={styles.row}>
                  <Text style={styles.pName}>{p.label.replace('Tier 2 · ', '')}</Text>
                  <View style={styles.arrow}><Text style={{ color: '#fff', fontSize: 15 }}>→</Text></View>
                </View>
                {!!p.sub && <Text style={styles.pSub}>{p.sub}</Text>}
                <View style={styles.metaRow}>
                  <Meta label={`${p.total} questions`} />
                  <Meta label={`${Math.round(p.durationSec / 60)} min`} />
                  <Meta label={`+${p.marking.correct} / ${p.marking.wrong}`} />
                </View>
              </View>
            </TouchableOpacity>
          ))}
          <Text style={styles.note}>Paper 1 is compulsory for all posts. Paper 2 (Statistics) and Paper 3 (Finance & Economics) are post-specific. Computer Knowledge in Paper 1 is qualifying.</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Meta({ label }) {
  return <View style={styles.metaPill}><Text style={styles.metaTxt}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  back: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '800', fontSize: 17, color: colors.ink },
  sub: { fontSize: 11.5, color: colors.muted },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  muted: { color: colors.muted },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pName: { fontWeight: '800', fontSize: 16, color: colors.ink },
  arrow: { width: 28, height: 28, borderRadius: 9, backgroundColor: colors.indigo, alignItems: 'center', justifyContent: 'center' },
  pSub: { fontSize: 12, color: colors.indigo, fontWeight: '600', marginTop: 4 },
  metaRow: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  metaPill: { backgroundColor: colors.paper, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  metaTxt: { fontSize: 11, color: colors.text, fontWeight: '600' },
  note: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: 6, paddingHorizontal: 4 },
});
