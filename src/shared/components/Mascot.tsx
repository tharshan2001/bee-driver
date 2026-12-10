import React, { useEffect } from 'react';
import { Image, ImageSourcePropType, StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';

// The same art as Mr. Buzz in the admin, cut into layers: a shared head, and for every expression
// its own eyes, brows and mouth, antennae and body.
const SPHERE = require('../../../assets/bee/sphere.webp');
const FACES = {
  calm: {
    body: require('../../../assets/bee/calm-body.webp'), antennae: require('../../../assets/bee/calm-ant.webp'),
    eyes: require('../../../assets/bee/calm-eyes.webp'), face: require('../../../assets/bee/calm-face.webp'),
  },
  happy: {
    body: require('../../../assets/bee/happy-body.webp'), antennae: require('../../../assets/bee/happy-ant.webp'),
    eyes: require('../../../assets/bee/happy-eyes.webp'), face: require('../../../assets/bee/happy-face.webp'),
  },
  excited: {
    body: require('../../../assets/bee/excited-body.webp'), antennae: require('../../../assets/bee/excited-ant.webp'),
    eyes: require('../../../assets/bee/excited-eyes.webp'), face: require('../../../assets/bee/excited-face.webp'),
  },
  thinking: {
    body: require('../../../assets/bee/thinking-body.webp'), antennae: require('../../../assets/bee/thinking-ant.webp'),
    eyes: require('../../../assets/bee/thinking-eyes.webp'), face: require('../../../assets/bee/thinking-face.webp'),
  },
  wink: {
    body: require('../../../assets/bee/wink-body.webp'), antennae: require('../../../assets/bee/wink-ant.webp'),
    eyes: require('../../../assets/bee/wink-eyes.webp'), face: require('../../../assets/bee/wink-face.webp'),
  },
  surprised: {
    body: require('../../../assets/bee/surprised-body.webp'), antennae: require('../../../assets/bee/surprised-ant.webp'),
    eyes: require('../../../assets/bee/surprised-eyes.webp'), face: require('../../../assets/bee/surprised-face.webp'),
  },
  sleepy: {
    body: require('../../../assets/bee/sleepy-body.webp'), antennae: require('../../../assets/bee/sleepy-ant.webp'),
    eyes: require('../../../assets/bee/sleepy-eyes.webp'), face: require('../../../assets/bee/sleepy-face.webp'),
  },
};

export type Mood = keyof typeof FACES;

/** The art is drawn on a 215 x 255 canvas. */
const ART = { w: 215, h: 255 };
/** Where the eyes and mouth may show: the front of the head. */
const FRONT = { x: 39, y: 60, w: 137, h: 119, r: 58 };

interface Props {
  mood: Mood;
  height: number;
  /** The mascot shuts its eyes, e.g. while a password is being typed. */
  eyesClosed?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Mascot({ mood, height, eyesClosed, style }: Props) {
  const art = FACES[mood];
  const reduceMotion = useReducedMotion();
  const k = height / ART.h;
  const size = { width: ART.w * k, height };
  const float = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    float.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(float);
  }, [reduceMotion, float]);

  const drift = useAnimatedStyle(() => ({ transform: [{ translateY: -float.value * height * 0.025 }] }));

  const layer = (source: ImageSourcePropType, left = 0, top = 0) => (
    <Image source={source} style={[size, { position: 'absolute', left, top }]} fadeDuration={0} />
  );

  return (
    <Animated.View style={[size, drift, style]} accessible accessibilityRole="image" accessibilityLabel="eBee mascot">
      {layer(art.body)}
      {layer(art.antennae)}
      {layer(SPHERE)}
      <View style={{
        position: 'absolute', overflow: 'hidden', borderRadius: FRONT.r * k,
        left: FRONT.x * k, top: FRONT.y * k, width: FRONT.w * k, height: FRONT.h * k,
      }}>
        {layer(eyesClosed ? FACES.sleepy.eyes : art.eyes, -FRONT.x * k, -FRONT.y * k)}
        {layer(art.face, -FRONT.x * k, -FRONT.y * k)}
      </View>
    </Animated.View>
  );
}
