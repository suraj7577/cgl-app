import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useGoogleAuth } from '../useGoogleAuth';
import { Button, GoogleButton, Field } from '../components/UI';
import { colors } from '../theme';

export default function SignupScreen({ navigation }) {
  const { signup } = useAuth();
  const { signIn: googleSignIn, loading: googleLoading } = useGoogleAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const onSignup = async () => {
    if (password.length < 6) return Alert.alert('Password too short', 'Use at least 6 characters.');
    if (password !== confirm) return Alert.alert('Passwords don\u2019t match', 'Please re-enter the same password in both fields.');
    setLoading(true);
    try { await signup(name.trim(), email.trim(), password); }
    catch (e) { Alert.alert('Sign up failed', e.message || 'Please try again'); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={styles.mark}><Text style={styles.markTxt}>C</Text></View>
            <Text style={styles.brandTxt}>CGL<Text style={{ color: colors.indigo }}>Prep</Text></Text>
          </View>

          <Text style={styles.h1}>Create your account</Text>
          <Text style={styles.sub}>Start with 3 free mock tests. No card needed.</Text>

          <Field label="Full name" value={name} onChangeText={setName} placeholder="Your name" />
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Create a password" />
          <Field label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry placeholder="Re-enter password" />

          <Button title="Sign up" onPress={onSignup} loading={loading} style={{ marginTop: 18 }} />

          <View style={styles.divider}><View style={styles.line} /><Text style={styles.or}>or</Text><View style={styles.line} /></View>
          <GoogleButton onPress={googleSignIn} loading={googleLoading} />

          <TouchableOpacity style={styles.footer} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerTxt}>Already have an account? <Text style={styles.linkTxt}>Log in</Text></Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  body: { padding: 24, paddingTop: 30, flexGrow: 1 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 24 },
  mark: { width: 38, height: 38, borderRadius: 11, backgroundColor: colors.indigo, alignItems: 'center', justifyContent: 'center' },
  markTxt: { color: '#fff', fontWeight: '800', fontSize: 18 },
  brandTxt: { fontSize: 18, fontWeight: '800', color: colors.ink },
  h1: { fontSize: 26, fontWeight: '800', color: colors.ink },
  sub: { color: colors.muted, marginTop: 6, fontSize: 14 },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 14 },
  line: { flex: 1, height: 1, backgroundColor: colors.line },
  or: { marginHorizontal: 10, color: colors.muted, fontSize: 12 },
  footer: { marginTop: 'auto', paddingTop: 24, alignItems: 'center' },
  footerTxt: { color: colors.muted, fontSize: 14 },
  linkTxt: { color: colors.indigo, fontWeight: '700' },
});
