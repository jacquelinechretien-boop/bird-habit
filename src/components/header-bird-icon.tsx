import { Image, StyleSheet } from 'react-native';

import birdIcon from '@/assets/images/bird-habit-icon.png';

/** The pixel-art bird icon used as a `headerAccessory` on ScreenStub - capped to the height of the title+description block next to it. */
export function HeaderBirdIcon() {
  return <Image source={birdIcon} style={styles.headerBird} resizeMode="contain" />;
}

const styles = StyleSheet.create({
  headerBird: {
    width: 64,
    height: 60,
  },
});
