import { Lexend_100Thin, Lexend_200ExtraLight, Lexend_300Light, Lexend_400Regular, Lexend_500Medium, Lexend_600SemiBold, Lexend_700Bold, Lexend_800ExtraBold, Lexend_900Black } from '@expo-google-fonts/lexend';
import { NanumPenScript_400Regular } from '@expo-google-fonts/nanum-pen-script';
import { ZCOOLKuaiLe_400Regular } from '@expo-google-fonts/zcool-kuaile';
import { Audio } from 'expo-av';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as Speech from 'expo-speech';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import GlOverlay from '../../components/GlOverlay';
import TranslationOverlay, { FamiliarityChoice } from '../../components/TranslationOverlay';
import WelcomeOverlay from '../../components/WelcomeOverlay';
import { Colors } from '../../constants/theme';
import { scanImageWithGroq } from '../../services/groq';

interface OverlayData {
  english: string;
  translation: string;
  pronunciation: string;
  culturalContext: string;
  isReview?: boolean;
  timesSeenCount?: number;
}

// Folklore stories for special cultural items - connects to the 3D models
export const FOLKLORE_CONTENT: Record<string, { story: string; modelDescription: string }> = {
  mooncake: {
    story: "嫦娥 (Cháng'é) flew to the moon after drinking an immortality elixir. Her husband 后羿 (Hòu Yì), the archer who shot down nine suns, gazes at the moon each Mid-Autumn Festival, hoping to see her.",
    modelDescription: "The maiden you see is 嫦娥, the Moon Goddess, forever dancing on the lunar surface."
  },
  dragonboat: {
    story: "屈原 (Qū Yuán), a beloved poet, drowned himself in the Miluo River in protest of corruption. Villagers raced boats to save him and threw rice dumplings to keep fish from his body.",
    modelDescription: "The dragon boats race each year to honor 屈原's memory and his loyalty to his people."
  },
  lantern: {
    story: "During 元宵节 (Yuánxiāo Jié), the Jade Emperor planned to burn down a village. A fairy warned them to light lanterns, fooling him into thinking it was already ablaze. The lion dance scares away the monster 年 (Nián).",
    modelDescription: "The lion dancer drives away evil spirits, bringing luck and prosperity for the new year."
  }
};

// Helper to check if an item has folklore
export function getFolkloreKey(english: string): string | null {
  const word = english.toLowerCase();
  if (word.includes('mooncake') || word.includes('月饼') || word.includes('mid') || word.includes('autumn')) {
    return 'mooncake';
  }
  if (word.includes('zong') || word.includes('粽') || word.includes('dragon boat') || word.includes('龙舟')) {
    return 'dragonboat';
  }
  if (word.includes('lantern') || word.includes('灯笼') || word.includes('红灯笼') || word.includes('lion') || word.includes('red')) {
    return 'lantern';
  }
  return null;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    ZCOOLKuaiLe_400Regular,
    NanumPenScript_400Regular,
    Lexend_100Thin,
    Lexend_200ExtraLight,
    Lexend_300Light,
    Lexend_400Regular,
    Lexend_500Medium,
    Lexend_600SemiBold,
    Lexend_700Bold,
    Lexend_800ExtraBold,
    Lexend_900Black,
  });

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [overlay, setOverlay] = useState<OverlayData | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [vrMode, setVrMode] = useState(false);
  const [hasSeenWelcome, setHasSeenWelcome] = useState(false);
  
  // Familiarity level: 0-10, affects how much Mandarin appears in descriptions
  // Starts at 0 (English only), increases with "Familiar" presses, decreases with "Unfamiliar"
  const [familiarityLevel, setFamiliarityLevel] = useState(0);
  
  // Controls whether folklore mode is active (shows 3D model + folklore story)
  const [showFolklore, setShowFolklore] = useState(false);

  // Load familiarity level from storage on startup
  useEffect(() => {
    AsyncStorage.getItem('familiarityLevel').then(val => {
      if (val !== null) setFamiliarityLevel(parseInt(val, 10));
    });
  }, []);

  // Handle familiarity button presses
  const handleFamiliarityChoice = (choice: FamiliarityChoice) => {
    setFamiliarityLevel(prev => {
      let next = prev;
      if (choice === 'familiar') next = Math.min(20, prev + 1);
      else if (choice === 'unfamiliar') next = Math.max(0, prev - 1);
      AsyncStorage.setItem('familiarityLevel', String(next));
      console.log(`📊 Familiarity: ${prev} → ${next} (${choice})`);
      return next;
    });
  };

  // Compute 3D models based on detected content - only show when folklore mode is active
  const models = useMemo(() => {
    if (!overlay || !showFolklore) {
      return [];
    }

    const word = (overlay.english || overlay.translation || '').toLowerCase();

    // Dragon Boat / Zongzi
    if (word.includes('zong') || word.includes('粽') || word.includes('dragon boat') || word.includes('龙舟')) {
      return [
        {
          id: 'dragonboat',
          src: require('../../objects/dragon-boats.glb'),
          textures: [require('../../objects/dragon-boat.jpg')],
          position: { x: 0, y: -0.5, z: -2.5 },
          scale: 0.5
        },
      ];
    }

    // Lantern / Lion Dancer
    if (word.includes('lantern') || word.includes('灯笼') || word.includes('红灯笼') || word.includes('lion') || word.includes('red')) {
      return [
        {
          id: 'lion',
          src: require('../../objects/lion-dancer.glb'),
          textures: [require('../../objects/lion-dancer.jpg')],
          position: { x: 0, y: -0.5, z: -2.5 },
          scale: 0.6
        },
      ];
    }

    // Mooncake / Mid-Autumn
    if (word.includes('mooncake') || word.includes('月饼') || word.includes('mid') || word.includes('autumn')) {
      return [
        {
          id: 'midgirl',
          src: require('../../objects/midautumn-girl.glb'),
          textures: [require('../../objects/midautumn-girl.jpg')],
          position: { x: 0, y: -0.5, z: -2.5 },
          scale: 0.6
        },
      ];
    }

    return [];
  }, [overlay, showFolklore]);

  useEffect(() => {
    if (vrMode) {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT);
    } else {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    }
  }, [vrMode]);

  useEffect(() => {
    // Set audio mode to allow silent camera capture
    Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      allowsRecordingIOS: false,
      staysActiveInBackground: false,
    });
  }, []);


  const captureAndAnalyze = async () => {
    if (!cameraRef.current || isScanning) return;

    setIsScanning(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.5,
        skipProcessing: true,
      });

      if (!photo?.base64) {
        throw new Error('No image data captured');
      }

      const data = await scanImageWithGroq(photo.base64, familiarityLevel);
      console.log('✅ Groq result:', JSON.stringify(data));
      setOverlay(data);
      setIsScanning(false);

      // Speak the Chinese word immediately after scan
      const toSpeak = data.translation || data.pronunciation;
      if (toSpeak) {
        console.log('🔊 Speaking:', toSpeak);
        Speech.stop();
        Speech.speak(toSpeak, {
          language: 'zh-CN',
          onStart: () => console.log('🔊 Speech started'),
          onDone: () => console.log('🔊 Speech done'),
          onError: (e) => console.error('🔊 Speech error:', e),
        });
      }
    } catch (error: any) {
      console.error('Scan error:', error?.message);
      const isNotFound = error?.message?.includes('No Chinese cultural item') || error?.message?.includes('nothing found');
      setOverlay({
        translation: '',
        pronunciation: '',
        english: isNotFound ? 'Image too blurry. Try again!' : `Error: ${error?.message ?? 'unknown'}`,
        culturalContext: '',
      });
      setIsScanning(false);
    }
  };

  if (!fontsLoaded || !permission) {
    return <View style={styles.container}><Text>Loading...</Text></View>;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={{ color: 'white', marginBottom: 20 }}>No access to camera</Text>
        <TouchableOpacity onPress={requestPermission} style={styles.grantButton}>
          <Text style={styles.grantButtonText}>Grant</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // VR Mode render - split screen for Google Cardboard
  if (vrMode) {
    return (
      <View style={vrStyles.container}>
        {/* Single camera as background */}
        <CameraView
          style={vrStyles.fullCamera}
          facing="back"
          ref={cameraRef}
        />

        {/* Split overlay container */}
        <View style={vrStyles.splitOverlay}>
          {/* Left eye */}
          <View style={vrStyles.eyeHalf} />

          {/* Center divider */}
          <View style={vrStyles.centerDivider} />

          {/* Right eye */}
          <View style={vrStyles.eyeHalf} />
        </View>

        {/* Tap anywhere to scan */}
        <TouchableOpacity
          style={vrStyles.tapToScanArea}
          onPress={captureAndAnalyze}
          activeOpacity={1}
        >
          <View style={{ flex: 1 }} pointerEvents="box-none">
            {/* Exit VR button - bottom right */}
            <TouchableOpacity
              style={vrStyles.modeButton}
              onPress={() => {
                setVrMode(false);
                setOverlay(null);
              }}
              activeOpacity={0.8}
            >
              <Image
                source={require('../../assets/images/regular.png')}
                style={vrStyles.modeButtonImage}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

      </View>
    );
  }

  // Normal mode render
  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        ref={cameraRef}
      >
        {/* VR Mode Toggle - bottom right */}
        <TouchableOpacity
          style={styles.modeButton}
          onPress={() => {
            setOverlay(null);
            setVrMode(true);
          }}
          activeOpacity={0.8}
        >
          <Image
            source={require('../../assets/images/vr.png')}
            style={styles.modeButtonImage}
            resizeMode="contain"
          />
        </TouchableOpacity>

        {/* Tap anywhere to scan (only when no overlay is shown) */}
        {!overlay && !isScanning && (
          <TouchableOpacity
            style={styles.tapToScanArea}
            onPress={captureAndAnalyze}
            activeOpacity={1}
          />
        )}

        {/* Overlay */}
        {(overlay || isScanning) && (
          <TouchableOpacity
            style={styles.overlayContainer}
            onPress={() => setOverlay(null)}
            activeOpacity={1}
          >
            {overlay ? (
              <TranslationOverlay
                translation={overlay.translation}
                pronunciation={overlay.pronunciation}
                english={overlay.english}
                culturalContext={overlay.culturalContext}
                onDismiss={() => {
                  setOverlay(null);
                  setShowFolklore(false);
                }}
                onFamiliarityChoice={handleFamiliarityChoice}
                folkloreContent={getFolkloreKey(overlay.english) ? FOLKLORE_CONTENT[getFolkloreKey(overlay.english)!] : null}
                onFolklorePress={() => {
                  setShowFolklore(prev => {
                    console.log('🌸 showFolklore toggling to:', !prev);
                    return !prev;
                  });
                }}
                showFolklore={showFolklore}
              />
            ) : (
              <TranslationOverlay
                translation=""
                pronunciation=""
                english=""
                isScanning={true}
              />
            )}
          </TouchableOpacity>
        )}
      </CameraView>
      <GlOverlay models={models} />
      <WelcomeOverlay
        hasSeenWelcome={hasSeenWelcome}
        onWelcomeDismissed={() => setHasSeenWelcome(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.olive,
  },
  camera: {
    flex: 1,
  },
  modeButton: {
    position: 'absolute',
    bottom: 40,
    right: 20,
    zIndex: 50,
  },
  modeButtonImage: {
    width: 50,
    height: 50,
  },

  grantButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 20,
  },
  grantButtonText: {
    color: Colors.red,
    fontFamily: 'ZCOOLKuaiLe_400Regular',
    fontSize: 18,
  },
  tapToScanArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

// VR Mode styles
const vrStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  fullCamera: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  splitOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  eyeHalf: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerDivider: {
    width: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },

  modeButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 50,
  },
  modeButtonImage: {
    width: 50,
    height: 50,
  },

  tapToScanArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
