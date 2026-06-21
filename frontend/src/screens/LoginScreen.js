import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useGoogleAuth } from '../useGoogleAuth';
import { Button, GoogleButton, Field } from '../components/UI';
import { colors } from '../theme';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { signIn: googleSignIn, loading: googleLoading } = useGoogleAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    setLoading(true);
    try { await login(email.trim(), password); }
    catch (e) { Alert.alert('Login failed', e.message || 'Please try again'); }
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

          <Text style={styles.h1}>Welcome back</Text>
          <Text style={styles.sub}>Log in to continue your SSC CGL prep.</Text>

          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />

          <Button title="Log in" onPress={onLogin} loading={loading} style={{ marginTop: 18 }} />

          <View style={styles.divider}><View style={styles.line} /><Text style={styles.or}>or</Text><View style={styles.line} /></View>
          <GoogleButton onPress={googleSignIn} loading={googleLoading} />

          <TouchableOpacity style={styles.footer} onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.footerTxt}>New here? <Text style={styles.linkTxt}>Create an account</Text></Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  body: { padding: 24, paddingTop: 30, flexGrow: 1 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 30 },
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
