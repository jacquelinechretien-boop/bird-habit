import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';

import birdIcon from '@/assets/images/bird-habit-icon.png';

const SKY = '#bee4f5';
const GRASS = '#6fbf5c';
const GRASS_EDGE = '#4e9a46';
// Bushes sit low in the grass band, so they need their own darker green - distinct
// from the lawn color behind them - rather than blending into it.
const BUSH = '#4fa83e';
const BUSH_SHADE = '#397a2c';
const WOOD_LIGHT = '#8b5e3c';
const WOOD_DARK = '#6b4429';
const WOOD_HOLE = '#2a1810';
const INK = '#17140f';
const TITLE_SHADOW = '#5888ff';
const TAGLINE = '#2c5aa8';

/** A little branded loading moment shown while settings load, before routing to onboarding or the tabs. */
export function LoadingScreen() {
  const dotAnims = useRef([0, 1, 2].map(() => new Animated.Value(0.25))).current;

  useEffect(() => {
    const loops = dotAnims.map((value, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(value, { toValue: 1, duration: 350, easing: Easing.ease, useNativeDriver: true }),
          Animated.timing(value, { toValue: 0.25, duration: 350, easing: Easing.ease, useNativeDriver: true }),
          Animated.delay((2 - i) * 150),
        ])
      )
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [dotAnims]);

  return (
    <View style={styles.container}>
      <View style={styles.cloud1} />
      <View style={styles.cloud2} />

      <View style={styles.wordmark}>
        <Text style={styles.title}>BIRD HABIT</Text>
        <Text style={styles.tagline}>Feed the habit.</Text>
      </View>

      <View style={styles.spacer} />

      {/* Taller than the grass strip itself, so the birdhouse/bird/bushes can poke
          up past its top edge into the sky - matching how they'd actually stand
          in a yard, rather than being boxed into the grass color alone. */}
      <View style={styles.bottomArea}>
        <View style={styles.ground}>
          <View style={styles.groundEdge} />
        </View>

        <View style={styles.sceneRow}>
          <Bush width={76} height={56} />
          <Image source={birdIcon} style={styles.bird} resizeMode="contain" />
          <Birdhouse />
          <Bush width={60} height={44} />
        </View>

        <View style={styles.loadingRow}>
          {dotAnims.map((value, i) => (
            <Animated.View key={i} style={[styles.dot, { opacity: value }]} />
          ))}
        </View>
      </View>
    </View>
  );
}

function Bush({ width, height }: { width: number; height: number }) {
  return (
    <View style={{ width, height }}>
      <View style={[styles.bushBlock, { left: width * 0.1, top: height * 0.3, width: width * 0.8, height: height * 0.7 }]} />
      <View style={[styles.bushBlock, { left: 0, top: height * 0.55, width, height: height * 0.45 }]} />
      <View style={[styles.bushBlock, { left: width * 0.2, top: height * 0.15, width: width * 0.6, height: height * 0.35 }]} />
      <View style={[styles.bushShade, { left: width * 0.1, top: height * 0.65, width: width * 0.25, height: height * 0.35 }]} />
    </View>
  );
}

function Birdhouse() {
  return (
    <View style={styles.birdhouse}>
      <View style={[styles.wood, styles.woodDark, { left: 32, top: 0, width: 8, height: 8 }]} />
      <View style={[styles.wood, styles.woodDark, { left: 24, top: 8, width: 24, height: 8 }]} />
      <View style={[styles.wood, styles.woodDark, { left: 16, top: 16, width: 40, height: 8 }]} />
      <View style={[styles.wood, styles.woodDark, { left: 8, top: 24, width: 56, height: 8 }]} />
      <View style={[styles.wood, styles.woodDark, { left: 0, top: 32, width: 72, height: 8 }]} />
      <View style={[styles.wood, styles.woodLight, { left: 8, top: 40, width: 56, height: 32 }]} />
      <View style={[styles.wood, styles.woodHole, { left: 24, top: 56, width: 24, height: 16 }]} />
      <View style={[styles.wood, styles.woodDark, { left: 8, top: 72, width: 56, height: 8 }]} />
      <View style={[styles.wood, styles.woodDark, { left: 24, top: 80, width: 24, height: 72 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SKY,
  },
  cloud1: {
    position: 'absolute',
    top: 24,
    left: 28,
    width: 64,
    height: 22,
    backgroundColor: '#ffffff',
    opacity: 0.9,
  },
  cloud2: {
    position: 'absolute',
    top: 16,
    right: 36,
    width: 44,
    height: 16,
    backgroundColor: '#ffffff',
    opacity: 0.9,
  },
  wordmark: {
    alignItems: 'center',
    paddingTop: 56,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: INK,
    textShadowColor: TITLE_SHADOW,
    textShadowOffset: { width: 4, height: 4 },
    textShadowRadius: 0,
  },
  tagline: {
    marginTop: 10,
    fontSize: 15,
    fontStyle: 'italic',
    fontWeight: '600',
    color: TAGLINE,
  },
  spacer: {
    flex: 1,
  },
  bottomArea: {
    height: 260,
  },
  ground: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 135,
    backgroundColor: GRASS,
  },
  groundEdge: {
    height: 8,
    backgroundColor: GRASS_EDGE,
  },
  sceneRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 15,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  bird: {
    width: 96,
    height: 90,
    marginBottom: -4,
  },
  bushBlock: {
    position: 'absolute',
    backgroundColor: BUSH,
  },
  bushShade: {
    position: 'absolute',
    backgroundColor: BUSH_SHADE,
  },
  birdhouse: {
    width: 72,
    height: 150,
  },
  wood: {
    position: 'absolute',
  },
  woodDark: {
    backgroundColor: WOOD_DARK,
  },
  woodLight: {
    backgroundColor: WOOD_LIGHT,
  },
  woodHole: {
    backgroundColor: WOOD_HOLE,
  },
  loadingRow: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  dot: {
    width: 12,
    height: 12,
    backgroundColor: INK,
  },
});
