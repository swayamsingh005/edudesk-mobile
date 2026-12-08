import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Banner, Button, Title, colors } from '@/lib/ui';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSignIn() {
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setLoading(true);
    setError(null);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (signInError) {
      // Same deliberately generic message as the web app — never reveals
      // whether the email exists.
      setError('That email and password do not match an EduDesk account.');
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              backgroundColor: colors.navy,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 22, fontWeight: '700' }}>ED</Text>
          </View>
          <Title>Sign in to EduDesk</Title>
          <Text style={{ color: colors.muted, fontSize: 13.5, marginTop: 4 }}>
            For teachers and parents
          </Text>
        </View>

        <Text style={{ fontSize: 13, color: colors.ink, marginBottom: 6, fontWeight: '500' }}>
          Email address
        </Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="you@example.com"
          style={{
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 11,
            fontSize: 15,
            marginBottom: 14,
          }}
        />

        <Text style={{ fontSize: 13, color: colors.ink, marginBottom: 6, fontWeight: '500' }}>
          Password
        </Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••••"
          style={{
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 11,
            fontSize: 15,
          }}
        />

        {error && <Banner kind="error">{error}</Banner>}

        <View style={{ marginTop: 20 }}>
          <Button title="Sign in" onPress={onSignIn} loading={loading} />
        </View>

        <Text style={{ color: colors.faint, fontSize: 12, textAlign: 'center', marginTop: 24 }}>
          Your institute owner invites you by email. Follow that link first to create your
          password, then sign in here.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
