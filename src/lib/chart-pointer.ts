import type { GestureResponderEvent, NativeMouseEvent, NativeSyntheticEvent } from 'react-native';

/**
 * Pulls viewport-relative coordinates off a hover or press event (web only).
 * Hover events carry clientX/clientY directly; press events (touch/click) only
 * carry pageX/pageY, which need the scroll offset subtracted to line up with
 * getBoundingClientRect's viewport-relative box.
 */
export function getClientPoint(
  event: NativeSyntheticEvent<NativeMouseEvent> | GestureResponderEvent
): { x: number; y: number } | null {
  const native = event.nativeEvent as unknown as {
    clientX?: number;
    clientY?: number;
    pageX?: number;
    pageY?: number;
  };
  if (typeof native.clientX === 'number' && typeof native.clientY === 'number') {
    return { x: native.clientX, y: native.clientY };
  }
  if (typeof native.pageX === 'number' && typeof native.pageY === 'number') {
    const scrollX = typeof window !== 'undefined' ? window.scrollX : 0;
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    return { x: native.pageX - scrollX, y: native.pageY - scrollY };
  }
  return null;
}
