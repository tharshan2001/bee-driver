import React, { useEffect } from 'react';
import { Image, ImageSourcePropType, StyleProp, View, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { colors } from '../theme';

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

/** `parcel` is the delighted face holding a box, for when there is loading to do; `cash` holds notes, and keeps still. */
export type Mood = keyof typeof FACES | 'parcel' | 'cash';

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

/** Drawn on the same canvas as the art, so it sits in the same place at any size. */
function Parcel({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${ART.w} ${ART.h}`} style={{ position: 'absolute' }}>
      <G stroke="#7C5526" strokeWidth={3} strokeLinejoin="round">
        <Path d="M62 190h91v58H62z" fill="#D3A263" />
        <Path d="M62 190h91v15H62z" fill="#E3BA80" />
        <Path d="M107.5 214l12 7v14l-12 7-12-7v-14z" fill={colors.primary} />
      </G>
      <Path d="M99 190h17v15H99z" fill="#F3DCAE" />
      <Ellipse cx={60} cy={222} rx={11} ry={15} fill="#232020" />
      <Ellipse cx={155} cy={222} rx={11} ry={15} fill="#232020" />
    </Svg>
  );
}

const NOTE = { fill: '#DDF1D6', edge: '#4F8A57', tint: '#BFE0B8' };

/** One banknote, drawn with its top-left corner at (x, y). */
function Note({ x, y, fill = NOTE.fill }: { x: number; y: number; fill?: string }) {
  return (
    <G stroke={NOTE.edge} strokeWidth={3} strokeLinejoin="round">
      <Path d={`M${x} ${y}h90v42H${x}z`} fill={fill} />
      <Circle cx={x + 45} cy={y + 21} r={11} fill={NOTE.tint} strokeWidth={2.5} />
      <Circle cx={x + 12} cy={y + 21} r={3.5} fill={NOTE.tint} strokeWidth={0} />
      <Circle cx={x + 78} cy={y + 21} r={3.5} fill={NOTE.tint} strokeWidth={0} />
    </G>
  );
}

/** A stack of notes held in both hands, the top one tilted as if being counted. */
function Cash({ width, height }: { width: number; height: number }) {
  const canvas = { width, height, position: 'absolute' as const };
  const box = `0 0 ${ART.w} ${ART.h}`;
  return (
    <Svg {...canvas} viewBox={box}>
      <Note x={62} y={212} fill={NOTE.tint} />
      <Note x={62} y={205} />
      <G stroke={NOTE.edge} strokeWidth={3}>
        <Path d="M96 205h22v50H96z" fill={colors.primary} />
      </G>
      <G rotation={-8} origin="107, 218">
        <Note x={62} y={192} />
      </G>
      <Ellipse cx={60} cy={230} rx={11} ry={15} fill="#232020" />
      <Ellipse cx={155} cy={230} rx={11} ry={15} fill="#232020" />
    </Svg>
  );
}

export default function Mascot({ mood, height, eyesClosed, style }: Props) {
  // Holding a box takes the arms-down body with the delighted face.
  const art = mood === 'parcel'
    ? { ...FACES.calm, eyes: FACES.excited.eyes, face: FACES.excited.face }
    : mood === 'cash' ? { ...FACES.calm, eyes: FACES.happy.eyes, face: FACES.happy.face }
    : FACES[mood];
  const reduceMotion = useReducedMotion();
  const k = height / ART.h;
  const size = { width: ART.w * k, height };
  const float = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || mood === 'cash') return;
    float.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(float);
  }, [reduceMotion, mood, float]);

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
      {mood === 'parcel' && <Parcel width={size.width} height={height} />}
      {mood === 'cash' && <Cash width={size.width} height={height} />}
    </Animated.View>
  );
}
