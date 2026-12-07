import { Stack } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button } from '../../src/design-system/components';
import { useColors } from '../../src/design-system/theme';
import { space, type } from '../../src/design-system/tokens';
import { signOut, useAuth } from '../../src/features/auth/AuthProvider';
import {
  DiaryProvider,
  useDiary,
} from '../../src/features/diary/DiaryProvider';

// Only mounted while signed in. The diary belongs to the owners listed in
// diario.donos; any other account sees a message instead of empty screens.
export default function SignedInLayout() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <DiaryProvider key={user.id}>
      <AccessGate />
    </DiaryProvider>
  );
}

function AccessGate() {
  const colors = useColors();
  const { user } = useAuth();
  const { access, accessError, retry } = useDiary();

  if (access === 'checking') {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.canvas,
        }}
      >
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (access !== 'ok') {
    const denied = access === 'denied';
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: space.xxl,
          gap: space.lg,
          backgroundColor: colors.canvas,
        }}
      >
        <Text style={[type.title, { color: colors.ink }]}>
          {denied ? 'Conta sem acesso' : 'Não foi possível abrir o diário'}
        </Text>
        <Text style={[type.body, { color: colors.inkSecondary }]}>
          {denied
            ? `${user?.email ?? 'Esta conta'} não está liberada para este diário. Entre com a conta dona do diário ou adicione o e-mail em diario.donos (veja o README).`
            : (accessError ??
              'Verifique a internet e se o schema diario está exposto na API.')}
        </Text>
        {denied ? null : <Button label="Tentar de novo" onPress={retry} />}
        <Button label="Sair" variant="outline" onPress={() => void signOut()} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="registrar"
        options={{ presentation: 'fullScreenModal' }}
      />
      <Stack.Screen name="perfil" />
    </Stack>
  );
}
