import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View, Text } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { useAuth } from '../../../context/AuthContext';
import { colors } from '../../../shared/theme';

// Buzz from the character sheet's "Always Here" pose, holding a package.
const BUZZ = require('../../../../assets/bee/buzz-package.webp');

const SPLASH_MIN_MS = 2_000; // long enough to see the mascot and the name
const SPLASH_TIMEOUT_MS = 4_000;

export default function SplashScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const navigated = useRef(false);
  const [shown, setShown] = useState(false);
  const { isLoading, isAuthenticated, mustChangePassword } = useAuth();

  const navigateAway = useCallback(() => {
    if (navigated.current) return;
    navigated.current = true;
    if (isAuthenticated) {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: mustChangePassword ? [{ name: 'SetPassword' }] : [{ name: 'App' }],
        })
      );
    } else {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        })
      );
    }
  }, [navigation, isAuthenticated, mustChangePassword]);

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), SPLASH_MIN_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (shown && !isLoading) {
      navigateAway();
    }
  }, [shown, isLoading, navigateAway]);

  useEffect(() => {
    const timer = setTimeout(() => {
      navigateAway();
    }, SPLASH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [navigateAway]);

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <Image source={BUZZ} style={styles.buzz} fadeDuration={0} accessibilityLabel="eBee mascot holding a package" />
      <Animated.View entering={FadeInDown.delay(300).duration(350)} style={styles.words}>
        <Text style={styles.title}>eBee Go</Text>
        <Text style={styles.subtitle}>Delivering with you</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  buzz: { height: 260, width: 260 * 770 / 1046 },
  words: { alignItems: 'center', marginTop: 18 },
  title: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 32, color: colors.textPrimary },
  subtitle: { fontFamily: 'IBMPlexSans_400Regular', fontSize: 15, color: colors.textTertiary, marginTop: 4 },
});
