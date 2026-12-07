import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Text,
  View,
  type TextInput,
} from 'react-native';
import { Button, Screen, TextField } from '../src/design-system/components';
import { Logo } from '../src/design-system/Logo';
import { useColors } from '../src/design-system/theme';
import { space, type } from '../src/design-system/tokens';
import {
  signInWithEmail,
  signInWithGoogle,
} from '../src/features/auth/AuthProvider';

// Account in the diário-fitness project. There is no sign-up screen.
export default function SignIn() {
  const colors = useColors();
  const [busy, setBusy] = useState<'google' | 'email' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordRef = useRef<TextInput>(null);

  async function run(kind: 'google' | 'email', action: () => Promise<unknown>) {
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível entrar.');
    } finally {
      setBusy(null);
    }
  }

  const submitEmail = () => {
    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }
    void run('email', () => signInWithEmail(email, password));
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen withTabBar={false} contentStyle={{ flexGrow: 1, paddingTop: 96 }}>
        <Logo size={64} />
        <View style={{ gap: space.sm }}>
          <Text
            accessibilityRole="header"
            style={[
              type.screenTitle,
              { color: colors.ink, fontSize: 44, lineHeight: 50 },
            ]}
          >
            Macro
          </Text>
          <Text style={[type.body, { color: colors.inkSecondary }]}>
            Suas refeições, calorias e macros contra o gasto do dia.
          </Text>
        </View>
        <View style={{ flex: 1 }} />
        {showEmail ? (
          <View style={{ gap: space.md }}>
            <TextField
              label="E-mail"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <TextField
              ref={passwordRef}
              label="Senha"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={submitEmail}
            />
            <Button
              label="Entrar"
              loading={busy === 'email'}
              onPress={submitEmail}
            />
          </View>
        ) : null}
        {error ? (
          <Text
            accessibilityRole="alert"
            style={[type.small, { color: colors.danger }]}
          >
            {error}
          </Text>
        ) : null}
        <View style={{ gap: space.md }}>
          <Button
            label="Entrar com Google"
            variant={showEmail ? 'outline' : 'primary'}
            loading={busy === 'google'}
            disabled={busy === 'email'}
            onPress={() => void run('google', signInWithGoogle)}
          />
          {!showEmail ? (
            <Button
              label="Entrar com e-mail"
              variant="outline"
              disabled={busy !== null}
              onPress={() => setShowEmail(true)}
            />
          ) : null}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
