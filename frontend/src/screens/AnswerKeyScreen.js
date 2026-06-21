import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '../theme';

const LETTERS = ['A', 'B', 'C', 'D'];
const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'wrong', label: 'Wrong' },
  { id: 'skipped', label: 'Skipped' },
];

export default function AnswerKeyScreen({ route, navigation }) {
  const { answerKey, tier } = route.params;
  const [filter, setFilter] = useState('all');

  const data = useMemo(() => answerKey.filter((q) => {
    if (filter === 'wrong') return q.yourIndex !== null && q.yourIndex !== q.correctIndex;
    if (filter === 'skipped') return q.yourIndex === null;
    return true;
  }), [answerKey, filter]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}><Text style={{ color: colors.muted, fontSize: 18 }}>‹</Text></TouchableOpacity>
        <View>
          <Text style={styles.title}>Answer key</Text>
          <Text style={styles.sub}>Tier {tier} · {answerKey.length} questions</Text>
        </View>
      </View>

      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <TouchableOpacity key={f.id} onPress={() => setFilter(f.id)} style={[styles.chip, filter === f.id && styles.chipOn]}>
            <Text style={[styles.chipTxt, filter === f.id && { color: '#fff' }]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={data}
        keyExtractor={(q) => q.id}
        contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 11 }}
        renderItem={({ item: q }) => {
          const correct = q.yourIndex === q.correctIndex;
          const skipped = q.yourIndex === null;
          return (
            <View style={[styles.card, shadow.card]}>
              <View style={styles.cardTop}>
                <Text style={styles.qn}>Q{q.no} · {q.section}</Text>
                <View style={[styles.badge, { backgroundColor: skipped ? '#eef0f6' : correct ? colors.greenSoft : colors.redSoft }]}>
                  <Text style={[styles.badgeTxt, { color: skipped ? colors.muted : correct ? '#0b7a44' : '#b3262b' }]}>
                    {skipped ? 'Skipped' : correct ? 'Correct' : 'Incorrect'}
                  </Text>
                </View>
              </View>
              <Text style={styles.q}>{q.text}</Text>
              <View style={{ marginTop: 10, gap: 6 }}>
                {q.options.map((opt, i) => {
                  const isCorrect = i === q.correctIndex;
                  const isYours = i === q.yourIndex;
                  return (
                    <View key={i} style={[styles.opt,
                      isCorrect && { borderColor: colors.green, backgroundColor: colors.greenSoft },
                      isYours && !isCorrect && { borderColor: colors.red, backgroundColor: colors.redSoft }]}>
                      <Text style={styles.optKey}>{LETTERS[i]}</Text>
                      <Text style={styles.optTxt}>{opt}</Text>
                      {isCorrect && <Text style={styles.tagOk}>✓ correct</Text>}
                      {isYours && !isCorrect && <Text style={styles.tagNo}>your answer</Text>}
                    </View>
                  );
                })}
              </View>
              {!!q.explanation && (
                <View style={styles.expl}>
                  <Text style={styles.explLabel}>EXPLANATION</Text>
                  <Text style={styles.explTxt}>{q.explanation}</Text>
                </View>
              )}
            </View>
          );
        }}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.muted, marginTop: 30 }}>Nothing here — nice work!</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, paddingBottom: 8 },
  back: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '800', fontSize: 16, color: colors.ink },
  sub: { fontSize: 11, color: colors.muted },
  filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.indigo, borderColor: colors.indigo },
  chipTxt: { fontSize: 12, fontWeight: '700', color: colors.muted },
  card: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qn: { fontWeight: '700', fontSize: 11, color: colors.muted },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  badgeTxt: { fontSize: 9.5, fontWeight: '800' },
  q: { fontSize: 13.5, fontWeight: '600', color: colors.ink, marginTop: 9, lineHeight: 19 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1.5, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9 },
  optKey: { fontWeight: '800', fontSize: 11, color: colors.muted, width: 14 },
  optTxt: { flex: 1, fontSize: 12.5, color: colors.text },
  tagOk: { fontSize: 9.5, fontWeight: '800', color: '#0b7a44' },
  tagNo: { fontSize: 9.5, fontWeight: '800', color: '#b3262b' },
  expl: { marginTop: 11, backgroundColor: colors.indigoSoft, borderRadius: 10, padding: 11 },
  explLabel: { fontSize: 9, fontWeight: '800', color: colors.indigo, letterSpacing: 0.5, marginBottom: 3 },
  explTxt: { fontSize: 11.5, color: '#33408a', lineHeight: 17 },
});
