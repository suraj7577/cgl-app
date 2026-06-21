import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator, Alert, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { colors, radius, shadow } from '../theme';

const LETTERS = ['A', 'B', 'C', 'D'];

function fmt(s) {
  const m = Math.floor(s / 60), ss = s % 60;
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export default function ExamScreen({ route, navigation }) {
  const { paperId, pyqId } = route.params;
  const [paper, setPaper] = useState(null);
  const [error, setError] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [remaining, setRemaining] = useState(0);
  const [navOpen, setNavOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [started, setStarted] = useState(false);
  const tickRef = useRef(null);

  useEffect(() => {
    let active = true;
    const fetcher = pyqId ? api.getPyq(pyqId) : api.getExam(paperId);
    fetcher.then((p) => {
      if (!active) return;
      setPaper(p); setRemaining(p.durationSec);
    }).catch((e) => active && setError(e));
    return () => { active = false; };
  }, [paperId, pyqId]);

  const doSubmit = useCallback(async (auto = false) => {
    if (!paper || submitting) return;
    setSubmitting(true);
    if (tickRef.current) clearInterval(tickRef.current);
    try {
      const questionIds = paper.questions.map((q) => q.id);
      const res = await api.submitExam(paper.paperId, {
        questionIds, answers, timeTakenSec: paper.durationSec - remaining,
      });
      navigation.replace('Result', { result: res });
    } catch (e) {
      setSubmitting(false);
      Alert.alert('Could not submit', e.message || 'Try again');
    }
  }, [paper, answers, remaining, submitting, navigation]);

  // Countdown — only after the user taps Start
  useEffect(() => {
    if (!paper || !started) return;
    tickRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) { clearInterval(tickRef.current); doSubmit(true); return 0; }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(tickRef.current);
  }, [paper, started, doSubmit]);

  // Confirm on hardware back
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { confirmEnd(); return true; });
    return () => sub.remove();
  });

  const confirmEnd = () => {
    const answered = Object.keys(answers).length;
    const total = paper?.questions.length || 0;
    Alert.alert('End test?', `You've answered ${answered} of ${total}. Submit and see your result?`,
      [{ text: 'Keep going', style: 'cancel' }, { text: 'End test', style: 'destructive', onPress: () => doSubmit(false) }]);
  };

  if (error) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={{ fontSize: 40 }}>{error.error === 'free_limit_reached' ? '🔒' : '⚠️'}</Text>
        <Text style={styles.errTitle}>{error.error === 'free_limit_reached' ? 'Daily limit reached' : 'Something went wrong'}</Text>
        <Text style={styles.errSub}>{error.message}</Text>
        <TouchableOpacity style={styles.errBtn} onPress={() => navigation.goBack()}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Back to home</Text>
        </TouchableOpacity>
        {error.error === 'free_limit_reached' && (
          <TouchableOpacity onPress={() => navigation.replace('Premium')} style={{ marginTop: 12 }}>
            <Text style={{ color: colors.indigo, fontWeight: '700' }}>See Premium →</Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    );
  }

  if (!paper) {
    return <SafeAreaView style={styles.center}><ActivityIndicator size="large" color={colors.indigo} /><Text style={styles.loadTxt}>Building your paper…</Text></SafeAreaView>;
  }

  // "Should I start the test?" gate — shown once the paper is ready.
  if (!started) {
    const mins = Math.round(paper.durationSec / 60);
    return (
      <SafeAreaView style={styles.center}>
        <View style={styles.startCard}>
          <View style={styles.startIcon}><Text style={{ fontSize: 26 }}>📝</Text></View>
          <Text style={styles.startTitle}>{paper.name}</Text>
          {!!paper.sub && <Text style={styles.startSub}>{paper.sub}</Text>}
          <View style={styles.startMeta}>
            <View style={styles.startMetaItem}><Text style={styles.startMetaVal}>{paper.total}</Text><Text style={styles.startMetaLbl}>Questions</Text></View>
            <View style={styles.startDivider} />
            <View style={styles.startMetaItem}><Text style={styles.startMetaVal}>{mins}</Text><Text style={styles.startMetaLbl}>Minutes</Text></View>
            <View style={styles.startDivider} />
            <View style={styles.startMetaItem}><Text style={styles.startMetaVal}>+{paper.marking.correct}/{paper.marking.wrong}</Text><Text style={styles.startMetaLbl}>Marking</Text></View>
          </View>
          <Text style={styles.startNote}>The timer starts as soon as you begin and the test auto-submits when time is up. Ready?</Text>
          <TouchableOpacity style={styles.startBtn} onPress={() => setStarted(true)}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Start test</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.startCancel} onPress={() => navigation.goBack()}>
            <Text style={{ color: colors.muted, fontWeight: '700' }}>Not now</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const q = paper.questions[idx];
  const total = paper.questions.length;
  const selected = answers[q.id];
  const isFlagged = !!flagged[q.id];
  const lowTime = remaining <= 60;

  const choose = (i) => setAnswers((a) => ({ ...a, [q.id]: i }));
  const toggleFlag = () => setFlagged((f) => ({ ...f, [q.id]: !f[q.id] }));
  const go = (i) => { setIdx(Math.max(0, Math.min(total - 1, i))); setNavOpen(false); };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.body}>
        {/* BLOCK 1 — control bar */}
        <View style={[styles.blk1, shadow.card]}>
          <TouchableOpacity style={styles.jump} onPress={() => setNavOpen(true)}>
            <View style={styles.bars}><View style={styles.bar} /><View style={styles.bar} /><View style={styles.bar} /></View>
            <Text style={styles.jumpTxt}>Navigate</Text>
          </TouchableOpacity>
          <Text style={[styles.timer, lowTime && { color: colors.red }]}>⏱ <Text style={{ color: lowTime ? colors.red : colors.saffron }}>{fmt(remaining)}</Text></Text>
          <TouchableOpacity style={styles.end} onPress={confirmEnd}><Text style={styles.endTxt}>End</Text></TouchableOpacity>
        </View>

        {/* BLOCK 2 — question card */}
        <View style={[styles.blk2, shadow.card]}>
          <View style={styles.head}>
            <Text style={styles.subject}>{q.section}</Text>
            <TouchableOpacity onPress={toggleFlag} style={[styles.flag, isFlagged && { backgroundColor: colors.red }]}>
              <Text style={{ fontSize: 14, color: isFlagged ? '#fff' : colors.red }}>⚑</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.qno}>{idx + 1} <Text style={{ color: colors.muted, fontWeight: '500' }}>/ {total}</Text></Text>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 6 }}>
            <Text style={styles.qtext}>{q.text}</Text>
            <View style={{ marginTop: 14, gap: 9 }}>
              {q.options.map((opt, i) => {
                const sel = selected === i;
                return (
                  <TouchableOpacity key={i} activeOpacity={0.8} onPress={() => choose(i)} style={[styles.opt, sel && styles.optSel]}>
                    <View style={[styles.key, sel && styles.keySel]}><Text style={[styles.keyTxt, sel && { color: '#fff' }]}>{LETTERS[i]}</Text></View>
                    <Text style={[styles.optTxt, sel && { color: colors.ink, fontWeight: '600' }]}>{opt}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>

        {/* BLOCK 3 — navigation */}
        <View style={styles.blk3}>
          <TouchableOpacity style={styles.prev} onPress={() => go(idx - 1)} disabled={idx === 0}>
            <Text style={[styles.prevTxt, idx === 0 && { opacity: 0.4 }]}>‹ Previous</Text>
          </TouchableOpacity>
          {idx === total - 1 ? (
            <TouchableOpacity style={styles.save} onPress={confirmEnd}><Text style={styles.saveTxt}>Submit ›</Text></TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.save} onPress={() => go(idx + 1)}><Text style={styles.saveTxt}>Save & Next ›</Text></TouchableOpacity>
          )}
        </View>
      </View>

      {/* Navigator modal */}
      <Modal visible={navOpen} animationType="slide" transparent onRequestClose={() => setNavOpen(false)}>
        <View style={styles.sheetWrap}>
          <View style={styles.sheet}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Jump to question</Text>
              <TouchableOpacity onPress={() => setNavOpen(false)}><Text style={{ color: colors.muted, fontSize: 18 }}>✕</Text></TouchableOpacity>
            </View>
            <View style={styles.legend}>
              <Legend c={colors.green} t="Answered" />
              <Legend c={colors.red} t="Flagged" />
              <Legend c={colors.saffron} t="Current" />
              <Legend c="#fff" t="Unseen" border />
            </View>
            <ScrollView contentContainerStyle={styles.grid}>
              {paper.questions.map((qq, i) => {
                const ans = answers[qq.id] !== undefined;
                const fl = flagged[qq.id];
                const cur = i === idx;
                let bg = '#fff', bd = colors.line, fg = colors.muted;
                if (ans) { bg = colors.green; fg = '#fff'; bd = colors.green; }
                if (fl) { bg = colors.red; fg = '#fff'; bd = colors.red; }
                return (
                  <TouchableOpacity key={qq.id} onPress={() => go(i)}
                    style={[styles.cell, { backgroundColor: bg, borderColor: cur ? colors.saffron : bd, borderWidth: cur ? 2 : 1.5 }]}>
                    <Text style={{ color: fg, fontWeight: '700', fontSize: 12 }}>{i + 1}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity style={styles.sheetEnd} onPress={() => { setNavOpen(false); confirmEnd(); }}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>End test</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {submitting && (
        <View style={styles.overlay}><ActivityIndicator size="large" color="#fff" /><Text style={{ color: '#fff', marginTop: 10 }}>Scoring…</Text></View>
      )}
    </SafeAreaView>
  );
}

function Legend({ c, t, border }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 13, height: 13, borderRadius: 4, backgroundColor: c, borderWidth: border ? 1.5 : 0, borderColor: colors.line }} />
      <Text style={{ fontSize: 10, color: colors.muted }}>{t}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  center: { flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', padding: 30 },
  loadTxt: { color: colors.muted, marginTop: 12 },
  errTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, marginTop: 12 },
  errSub: { color: colors.muted, textAlign: 'center', marginTop: 6 },
  errBtn: { backgroundColor: colors.indigo, paddingHorizontal: 20, paddingVertical: 12, borderRadius: radius.md, marginTop: 20 },
  startCard: { backgroundColor: '#fff', borderRadius: radius.xl, borderWidth: 1, borderColor: colors.line, padding: 22, width: '100%', alignItems: 'center', ...shadow.card },
  startIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.indigoSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  startTitle: { fontSize: 19, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  startSub: { fontSize: 12.5, color: colors.indigo, fontWeight: '600', marginTop: 4 },
  startMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 4 },
  startMetaItem: { alignItems: 'center', paddingHorizontal: 14 },
  startMetaVal: { fontSize: 17, fontWeight: '800', color: colors.ink },
  startMetaLbl: { fontSize: 10, color: colors.muted, marginTop: 2 },
  startDivider: { width: 1, height: 30, backgroundColor: colors.line },
  startNote: { fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 18, marginTop: 16 },
  startBtn: { backgroundColor: colors.indigo, height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', marginTop: 18, ...shadow.primary },
  startCancel: { paddingVertical: 12, marginTop: 6 },
  body: { flex: 1, padding: 14, gap: 12 },
  blk1: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 8 },
  jump: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.indigoSoft, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9 },
  bars: { gap: 2.5 },
  bar: { width: 13, height: 2, borderRadius: 2, backgroundColor: colors.indigo },
  jumpTxt: { fontWeight: '700', fontSize: 12, color: colors.indigo },
  timer: { flex: 1, textAlign: 'center', fontWeight: '800', fontSize: 15, color: colors.ink },
  end: { backgroundColor: colors.red, borderRadius: 11, paddingHorizontal: 16, paddingVertical: 9 },
  endTxt: { color: '#fff', fontWeight: '800', fontSize: 12 },
  blk2: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: radius.xl, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subject: { fontWeight: '800', fontSize: 13, color: colors.indigo },
  flag: { width: 34, height: 34, borderRadius: 10, borderWidth: 1.5, borderColor: colors.red, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' },
  qno: { marginTop: 12, fontWeight: '800', fontSize: 13, color: colors.ink },
  qtext: { fontSize: 15, fontWeight: '600', lineHeight: 22, marginTop: 8, color: colors.ink },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#fff', borderRadius: 12, padding: 12 },
  optSel: { borderColor: colors.indigo, backgroundColor: colors.indigoSoft },
  key: { width: 26, height: 26, borderRadius: 8, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  keySel: { backgroundColor: colors.indigo },
  keyTxt: { fontWeight: '800', fontSize: 12, color: colors.muted },
  optTxt: { flex: 1, fontSize: 13.5, color: colors.text },
  blk3: { flexDirection: 'row', gap: 10 },
  prev: { flex: 1, height: 50, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  prevTxt: { fontWeight: '700', fontSize: 13, color: colors.text },
  save: { flex: 1.4, height: 50, borderRadius: radius.md, backgroundColor: colors.indigo, alignItems: 'center', justifyContent: 'center', ...shadow.primary },
  saveTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },
  sheetWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.paper, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '75%' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontWeight: '800', fontSize: 16, color: colors.ink },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  sheetEnd: { backgroundColor: colors.red, height: 46, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(22,26,46,0.7)', alignItems: 'center', justifyContent: 'center' },
});
