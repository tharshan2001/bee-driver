import React from 'react';
import { useNavigation } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import { useTrip } from '../TripContext';
import { summarise } from '../summary';
import { LoadList, LoadSwipe } from './LoadUp';

/** Orders the office added after the round had begun. */
export default function LoadUpScreen() {
  const navigation = useNavigation();
  const { deliveries } = useTrip();
  const { toLoad } = summarise(deliveries);

  return (
    <Screen back="Load up" footer={toLoad.length > 0 ? <LoadSwipe orders={toLoad} onLoaded={() => navigation.goBack()} /> : null}>
      <LoadList orders={toLoad} />
    </Screen>
  );
}
