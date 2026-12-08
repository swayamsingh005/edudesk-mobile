import { Text, View } from 'react-native';
import { useAuth } from '@/lib/auth-context';
import { Button, EmptyState, Screen, Title } from '@/lib/ui';

export default function NoAccessScreen() {
  const { signOut } = useAuth();
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Title>Nothing to show here yet</Title>
        <EmptyState
          title="No teacher or parent role found on this account"
          body="This app is for teachers and parents. Institute owners manage EduDesk from the web dashboard. If you were expecting access, ask your institute to check your invitation."
        />
        <View style={{ marginTop: 8 }}>
          <Button title="Sign out" variant="secondary" onPress={() => signOut()} />
        </View>
      </View>
    </Screen>
  );
}
