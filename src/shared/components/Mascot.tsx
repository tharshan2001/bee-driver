import React, { useEffect } from 'react';
import { Image, ImageSourcePropType, StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';

// Each mood is a clip cut into a grid of frames, so the mascot can sit on any background.
const SHEETS = {
  /** Flies in with a parcel. Plays once and holds. */
  parcel: { source: require('../../../assets/bee-parcel-frames.png'), w: 304, h: 440, cols: 9, rows: 3, frames: 27, frameMs: 50, loop: false },
  wave: { source: require('../../../assets/bee-wave-frames.png'), w: 236, h: 351, cols: 5, rows: 3, frames: 15, frameMs: 83, loop: true },
  calm: { source: require('../../../assets/bee-calm-frames.png'), w: 219, h: 340, cols: 4, rows: 3, frames: 11, frameMs: 140, loop: true },
};

export type Mood = keyof typeof SHEETS;

interface Props {
  mood: Mood;
  height: number;
  /** The mascot looks away, e.g. while a password is being typed. */
  eyesClosed?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Mascot({ mood, height, eyesClosed, style }: Props) {
  const sheet = SHEETS[mood];
  const reduceMotion = useReducedMotion();
  const width = Math.round(height * (sheet.w / sheet.h));
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || eyesClosed) { progress.value = sheet.loop ? 0 : sheet.frames - 1; return; }
    progress.value = 0;
    const end = sheet.loop ? sheet.frames : sheet.frames - 1;
    const run = withTiming(end, { duration: end * sheet.frameMs, easing: Easing.linear });
    progress.value = sheet.loop ? withRepeat(run, -1) : run;
    return () => cancelAnimation(progress);
  }, [reduceMotion, eyesClosed, sheet, progress]);

  const frame = useAnimatedStyle(() => {
    const n = Math.floor(progress.value) % sheet.frames;
    return { transform: [{ translateX: -(n % sheet.cols) * width }, { translateY: -Math.floor(n / sheet.cols) * height }] };
  }, [width, height, sheet]);

  const size = { width: width * sheet.cols, height: height * sheet.rows };

  return (
    <View style={[{ width, height, overflow: 'hidden' }, style]} accessible accessibilityRole="image"
      accessibilityLabel="eBee mascot">
      {eyesClosed ? (
        <Image source={require('../../../assets/bee-eyes-closed.png') as ImageSourcePropType}
          style={{ width, height }} resizeMode="contain" fadeDuration={0} />
      ) : (
        <Animated.View style={[size, frame]}>
          <Image source={sheet.source as ImageSourcePropType} style={size} fadeDuration={0} resizeMethod="scale" />
        </Animated.View>
      )}
    </View>
  );
}
