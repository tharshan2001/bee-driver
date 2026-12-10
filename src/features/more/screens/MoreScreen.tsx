import React, { useCallback, useState } from 'react';
import { Image, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import api from '../../../core/api/client';
import type { DriverProfile } from '../../../core/api/types';
import type { RootStackNav } from '../../../navigation/types';
import Screen from '../../../shared/components/Screen';
import ConfirmSheet from '../../../shared/components/ConfirmSheet';
import Touchable from '../../../shared/components/Touchable';
import { Avatar, Card, Muted, Row, Title } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { colors, fonts } from '../../../shared/theme';

const ASK = {
  online: { title: 'Go online?', message: 'The office can send you trips.', action: 'Go online' },
  offline: { title: 'Go offline?', message: 'The office will not send you trips.', action: 'Go offline' },
  logout: { title: 'Log out?', message: undefined, action: 'Log out', danger: true },
};

export default function MoreScreen() {
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { availability, setAvailability, logout } = useAuth();
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  // What is being asked, and what was last asked so the sheet keeps its words while it slides away.
  const [ask, setAsk] = useState<'online' | 'offline' | 'logout' | null>(null);
  const [shown, setShown] = useState<keyof typeof ASK>('logout');
  const open = (what: keyof typeof ASK) => { setShown(what); setAsk(what); };

  useFocusEffect(useCallback(() => {
    api.get('/driver/profile').then((res) => { if (res.data?.data) setProfile(res.data.data); }).catch(() => {});
  }, []));

  async function confirm() {
    if (ask === 'logout') {
      setAsk(null);
      return logout();
    }
    const online = ask === 'online';
    setAsk(null);
    try {
      await setAvailability(online);
      haptics.confirm();
    } catch {
      haptics.error();
      toast.show({ type: 'error', title: 'Could not change your status' });
    }
  }

  const initials = profile ? `${profile.firstName?.[0] ?? ''}${profile.lastName?.[0] ?? ''}` : '';
  const chevron = <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />;
  const icon = (name: keyof typeof Ionicons.glyphMap) => <Ionicons name={name} size={22} color={colors.textPrimary} />;

  return (
    <Screen tab>
      <Touchable style={styles.who} onPress={() => navigation.navigate('EditProfile')} accessibilityRole="button" accessibilityLabel="Edit profile">
        {profile?.photoUrl
          ? <Image source={{ uri: profile.photoUrl }} style={styles.photo} />
          : <Avatar initials={initials} />}
        <View style={{ flex: 1 }}>
          <Title size={24}>{profile ? `${profile.firstName} ${profile.lastName}` : ' '}</Title>
          <Muted>Edit profile</Muted>
        </View>
        {chevron}
      </Touchable>

      <Card style={styles.online}>
        <View style={{ flex: 1 }}>
          <Text style={styles.onlineTitle}>{availability ? 'Online' : 'Offline'}</Text>
          <Muted style={{ fontSize: 13 }}>{availability ? 'Receiving trips' : 'Not receiving trips'}</Muted>
        </View>
        <Switch value={availability} onValueChange={(value) => open(value ? 'online' : 'offline')} accessibilityLabel="Online"
          trackColor={{ false: colors.separator, true: colors.primary }} thumbColor={colors.background} />
      </Card>

      <View style={{ marginTop: 10 }}>
        <Row left={icon('bar-chart-outline')} title="My stats" onPress={() => navigation.navigate('Stats')} />
        <Row left={icon('location-outline')} title="My location" onPress={() => navigation.navigate('LiveLocation')} />
        <Row left={icon('key-outline')} title="Change password" onPress={() => navigation.navigate('ChangePassword')} />
        <Row left={<Ionicons name="log-out-outline" size={22} color={colors.danger} />} title="Log out" danger last onPress={() => open('logout')} />
      </View>

      <ConfirmSheet visible={ask !== null} {...ASK[shown]} onConfirm={confirm} onClose={() => setAsk(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 4 },
  photo: { width: 72, height: 72, borderRadius: 36 },
  online: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  onlineTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.textPrimary },
});
