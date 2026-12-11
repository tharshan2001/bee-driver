import { useCallback } from 'react';
import {
  Easing, useAnimatedScrollHandler, useReducedMotion, useSharedValue, withTiming,
} from 'react-native-reanimated';

/** How far a finger has to travel one way before the header answers, so small wobbles do nothing. */
const SLACK = 16;
const DURATION = 300;

/**
 * Hides a header while the list is read downwards and brings it back on the first real scroll up.
 * `hidden` goes from 0 (shown) to 1 (gone).
 */
export function useHideOnScroll(height: number) {
  const reduceMotion = useReducedMotion();
  const hidden = useSharedValue(0);
  const target = useSharedValue(0);
  const last = useSharedValue(0);
  const travelled = useSharedValue(0);

  const timing = { duration: reduceMotion ? 0 : DURATION, easing: Easing.out(Easing.cubic) };

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      // The bounce past either end is not the reader changing direction.
      const end = Math.max(0, e.contentSize.height - e.layoutMeasurement.height);
      const y = Math.min(Math.max(e.contentOffset.y, 0), end);
      const step = y - last.value;
      last.value = y;
      // Turning round starts the count again.
      travelled.value = step * travelled.value < 0 ? step : travelled.value + step;

      let next = target.value;
      if (y <= height) next = 0;
      else if (travelled.value > SLACK) next = 1;
      else if (travelled.value < -SLACK) next = 0;

      if (next !== target.value) {
        target.value = next;
        hidden.value = withTiming(next, timing);
      }
    },
  }, [height, reduceMotion]);

  const show = useCallback(() => {
    target.value = 0;
    travelled.value = 0;
    hidden.value = withTiming(0, { duration: DURATION });
  }, [hidden, target, travelled]);

  return { hidden, onScroll, show };
}
