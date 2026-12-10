import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import api from '../../../core/api/client';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import { Muted, Title } from '../../../shared/components/ui';
import { timeAgo } from '../../../core/utils/helpers';
import { colors, fonts } from '../../../shared/theme';
import { aboutTab } from '../about';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';
import { useTrip } from '../../trips/TripContext';

export default function AlertDetailScreen() {
  const { alert } = useRoute<RouteProp<RootStackParamList, 'AlertDetail'>>().params;
  const navigation = useNavigation<RootStackNav>();
  const { refresh } = useTrip();
  const tab = aboutTab(alert);

  // Opening it is reading it.
  useEffect(() => {
    if (!alert.read) api.patch(`/alerts/${alert.id}/read`).then(() => refresh()).catch(() => {});
  }, [alert.id, alert.read, refresh]);

  return (
    <Screen back="Alert"
      footer={tab ? <Button title={tab === 'Trip' ? 'View trip' : 'View expenses'}
        onPress={() => navigation.popTo('MainTabs', { screen: tab } as never)} /> : null}>
      <Title style={{ marginTop: 6 }}>{alert.title}</Title>
      <Muted style={{ marginTop: 4 }}>{timeAgo(alert.createdAt)}</Muted>
      <Text style={styles.message}>{alert.message}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.textPrimary, marginTop: 18 },
});
