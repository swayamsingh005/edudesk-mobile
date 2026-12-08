import { Text, View } from 'react-native';
import { useAuth } from '@/lib/auth-context';
import { useMembership } from '@/hooks/useMembership';
import { Button, Panel, Row, Screen, Subtitle, Title, colors } from '@/lib/ui';

export default function TeacherProfileScreen() {
  const { viewer, signOut } = useAuth();
  const membership = useMembership('teacher');

  return (
    <Screen>
      <Title>{viewer?.fullName}</Title>
      <Subtitle>{viewer?.email}</Subtitle>

      <Panel>
        <Row>
          <Text style={{ fontSize: 12.5, color: colors.muted }}>Institute</Text>
          <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink, marginTop: 2 }}>
            {membership?.institute_name}
          </Text>
        </Row>
        <Row>
          <Text style={{ fontSize: 12.5, color: colors.muted }}>Role</Text>
          <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink, marginTop: 2 }}>
            Teacher
          </Text>
        </Row>
      </Panel>

      <View style={{ marginTop: 20 }}>
        <Button title="Sign out" variant="secondary" onPress={() => signOut()} />
      </View>
    </Screen>
  );
}
