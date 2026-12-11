import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import Screen from '../../../shared/components/Screen';
import ConfirmSheet from '../../../shared/components/ConfirmSheet';
import Mascot from '../../../shared/components/Mascot';
import { Muted, Row, Title } from '../../../shared/components/ui';
import { colors } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { fetchMe } from '../api';
import { useLoad } from '../parts';

export default function AgentProfileScreen() {
  const navigation = useNavigation<RootStackNav>();
  const { logout } = useAuth();
  const { data: me } = useLoad(fetchMe);
  const [asking, setAsking] = useState(false);
  const icon = (name: keyof typeof Ionicons.glyphMap) => <Ionicons name={name} size={22} color={colors.textPrimary} />;

  return (
    <Screen tab>
      <View style={styles.who}>
        <Mascot mood="calm" height={80} />
        <View style={{ flex: 1 }}>
          <Title size={24}>{me ? `${me.firstName} ${me.lastName}` : ' '}</Title>
          <Muted>{me ? [`Agent ${me.agentCode}`, me.locationName || me.city].filter(Boolean).join(' · ') : ' '}</Muted>
        </View>
      </View>
      <View style={{ marginTop: 10 }}>
        <Row left={icon('people-outline')} title="My customers" onPress={() => navigation.navigate('Customers')} />
        <Row left={icon('receipt-outline')} title="Payouts" onPress={() => navigation.navigate('Payouts')} />
        <Row left={icon('key-outline')} title="Change password" onPress={() => navigation.navigate('ChangePassword')} />
        <Row left={<Ionicons name="log-out-outline" size={22} color={colors.danger} />} title="Log out" danger last
          onPress={() => setAsking(true)} />
      </View>
      <ConfirmSheet visible={asking} title="Log out?" action="Log out" danger
        onConfirm={() => { setAsking(false); logout(); }} onClose={() => setAsking(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 4 },
});
