import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export type FamiliarityChoice = 'unfamiliar' | 'neutral' | 'familiar';

interface FolkloreContent {
  story: string;
  modelDescription: string;
}

interface TranslationOverlayProps {
  translation: string;
  pronunciation: string;
  english: string;
  culturalContext?: string;
  isScanning?: boolean;
  onDismiss?: () => void;
  onFamiliarityChoice?: (choice: FamiliarityChoice) => void;
  folkloreContent?: FolkloreContent | null;
  onFolklorePress?: () => void;
  showFolklore?: boolean;
}

export default function TranslationOverlay({
  translation,
  pronunciation,
  english,
  culturalContext,
  isScanning = false,
  onDismiss,
  onFamiliarityChoice,
  folkloreContent,
  onFolklorePress,
  showFolklore = false,
}: TranslationOverlayProps) {
  // Check if this is an error/nothing detected message
  const isErrorMessage = !translation && (english.includes('Nothing detected') || english.includes('Try again'));

  const [dots, setDots] = useState('.');
  const [definition, setDefinition] = useState<string | null>(null);
  const [loadingDefinition, setLoadingDefinition] = useState(false);
  const [showDefinition, setShowDefinition] = useState(false);
  // 0 = show translation, 1 = show cultural context, 2 = hide everything, 3 = show folklore
  const [viewState, setViewState] = useState(0);

  // Speech is triggered from parent (index.tsx) immediately after scan completes

  // Stop speech when dismissed
  useEffect(() => {
    if (viewState === 2) {
      Speech.stop();
    }
  }, [viewState]);


  useEffect(() => {
    if (isScanning) {
      const interval = setInterval(() => {
        setDots((prev) => (prev.length >= 3 ? '.' : prev + '.'));
      }, 500);
      return () => clearInterval(interval);
    }
  }, [isScanning]);

  const fetchDefinition = async () => {
    if (definition) {
      setShowDefinition(false);
      setDefinition(null);
      return;
    }
    // Definition lookup removed (backend offline) — tap English word to dismiss
    setDefinition(english);
    setShowDefinition(true);
  };

  if (isScanning) {
    return <Text style={styles.scanningText}>{dots}</Text>;
  }

  const handleScreenTap = () => {
    if (isErrorMessage) {
      onDismiss?.();
      return;
    }
    if (viewState === 0) {
      // Translation → Cultural context (also speaks it via useEffect)
      setViewState(1);
    } else if (viewState === 1) {
      if (folkloreContent) {
        // Cultural context → 3D legend
        onFolklorePress?.();
        setViewState(3);
      } else {
        onDismiss?.();
      }
    } else if (viewState === 3) {
      // Legend → dismiss
      onFolklorePress?.();
      onDismiss?.();
    }
  };

  const handleFamiliarityPress = (choice: FamiliarityChoice) => {
    // Notify parent of the choice so it can adjust familiarity level
    onFamiliarityChoice?.(choice);
    // Dismiss the overlay when any familiarity button is pressed
    setViewState(2);
  };

  // If viewState is 2 (hide everything), return null to make the overlay disappear
  if (viewState === 2) {
    return null;
  }

  return (
    <TouchableOpacity
      onPress={handleScreenTap}
      activeOpacity={1}
      style={{ maxHeight: '80%', alignItems: 'center', width: '100%' }}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        style={{ width: '100%' }}
      >
        {viewState === 0 && (
          <>
            <Text style={styles.translation}>{translation}</Text>
            <Text style={styles.pinyin}>{pronunciation}</Text>
            <Text style={styles.tapHint}>tap for cultural context</Text>
            {isErrorMessage ? (
              <Text style={styles.english}>{english}</Text>
            ) : (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  fetchDefinition();
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.english}>{english}</Text>
              </TouchableOpacity>
            )}
            {loadingDefinition && (
              <View style={styles.definitionBubble}>
                <ActivityIndicator color="#7c6a0a" />
              </View>
            )}
            {showDefinition && definition && !loadingDefinition && (
              <View style={styles.definitionBubble}>
                <Text style={styles.definitionText}>{definition}</Text>
              </View>
            )}
          </>
        )}
        {viewState === 1 && culturalContext && culturalContext.length > 0 && (
          <>
            <View style={styles.culturalBubble}>
              <Text style={styles.culturalContext}>{culturalContext}</Text>
            </View>
            <View style={styles.familiarityButtons}>
              <TouchableOpacity style={styles.familiarityButton} onPress={() => handleFamiliarityPress('unfamiliar')}>
                <Text style={styles.familiarityButtonText}>Unfamiliar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.familiarityButton} onPress={() => handleFamiliarityPress('neutral')}>
                <Text style={styles.familiarityButtonText}>Neutral</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.familiarityButton} onPress={() => handleFamiliarityPress('familiar')}>
                <Text style={styles.familiarityButtonText}>Familiar</Text>
              </TouchableOpacity>
            </View>
            {/* Legend button for special items */}
            {folkloreContent && (
              <TouchableOpacity
                style={styles.folkloreButton}
                onPress={(e) => {
                  e.stopPropagation();
                  console.log('✨ Folklore button pressed');
                  onFolklorePress?.();
                  setViewState(3);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.folkloreButtonText}>✨ Discover the Legend</Text>
              </TouchableOpacity>
            )}
          </>
        )}
        {/* Folklore view - shows story and model description */}
        {viewState === 3 && folkloreContent && (
          <>
            <View style={styles.folkloreBubble}>
              <Text style={styles.folkloreTitle}>📖 The Legend</Text>
              <Text style={styles.folkloreStory}>{folkloreContent.story}</Text>
              <Text style={styles.folkloreModelDesc}>{folkloreContent.modelDescription}</Text>
            </View>
            <TouchableOpacity 
              style={styles.folkloreCloseButton} 
              onPress={() => {
                onFolklorePress?.(); // Toggle off the 3D model
                setViewState(2); // Dismiss
              }}
            >
              <Text style={styles.folkloreCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  translation: {
    fontSize: 64,
    color: '#ffd166',
    fontFamily: 'ZCOOLKuaiLe_400Regular',
    textShadowColor: 'rgba(0, 0, 0, 0.95)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
    letterSpacing: 2,
  },
  pinyin: {
    fontSize: 24,
    color: '#fefadc',
    marginTop: 12,
    fontFamily: 'Lexend_400Regular',
    letterSpacing: 1.5,
    textShadowColor: 'rgba(0, 0, 0, 0.95)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  english: {
    fontSize: 26,
    color: '#fefadc',
    marginTop: 8,
    fontFamily: 'NanumPenScript_400Regular',
    textShadowColor: 'rgba(0, 0, 0, 0.95)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  definitionBubble: {
    marginTop: 16,
    backgroundColor: "rgba(254, 250, 220, 0.6)",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderWidth: 2,
    borderColor: '#ffd16680',
    maxWidth: '90%',
    minHeight: 50,
    justifyContent: 'center',
  },
  definitionText: {
    fontSize: 15,
    color: '#7c6a0a',
    fontFamily: 'Lexend_300Light',
    lineHeight: 22,
    textAlign: 'center',
  },
  culturalBubble: {
    marginTop: 20,
    backgroundColor: "rgba(254, 250, 220, 0.95)",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderWidth: 3,
    borderColor: '#ffd166',
    width: '90%',
    alignSelf: 'center',
  },
  culturalContext: {
    fontSize: 15,
    color: '#7c6a0a',
    fontFamily: 'Lexend_300Light',
    lineHeight: 22,
    textAlign: 'center',
  },
  familiarityButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
    width: '90%',
  },
  familiarityButton: {
    backgroundColor: 'rgba(255, 209, 102, 0.8)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#ffd166',
  },
  familiarityButtonText: {
    fontSize: 12,
    color: '#7c6a0a',
    fontFamily: 'Lexend_400Regular',
  },
  folkloreButton: {
    marginTop: 16,
    backgroundColor: 'rgba(255, 182, 193, 0.9)',
    borderRadius: 25,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: '#ff6b9d',
  },
  folkloreButtonText: {
    fontSize: 14,
    color: '#8b1538',
    fontFamily: 'Lexend_500Medium',
  },
  folkloreBubble: {
    marginTop: 20,
    backgroundColor: "rgba(255, 240, 245, 0.95)",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderWidth: 3,
    borderColor: '#ff6b9d',
    width: '90%',
    alignSelf: 'center',
  },
  folkloreTitle: {
    fontSize: 18,
    color: '#8b1538',
    fontFamily: 'Lexend_600SemiBold',
    textAlign: 'center',
    marginBottom: 12,
  },
  folkloreStory: {
    fontSize: 14,
    color: '#5a1025',
    fontFamily: 'Lexend_300Light',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 12,
  },
  folkloreModelDesc: {
    fontSize: 13,
    color: '#8b1538',
    fontFamily: 'Lexend_400Regular',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  folkloreCloseButton: {
    marginTop: 16,
    backgroundColor: 'rgba(255, 107, 157, 0.8)',
    borderRadius: 20,
    paddingHorizontal: 32,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#ff6b9d',
  },
  folkloreCloseButtonText: {
    fontSize: 14,
    color: '#fff',
    fontFamily: 'Lexend_500Medium',
  },
  tapHint: {
    fontSize: 13,
    color: 'rgba(254, 250, 220, 0.6)',
    fontFamily: 'Lexend_300Light',
    marginTop: 12,
    letterSpacing: 1,
  },
  scanningText: {
    color: '#fefadc',
    fontSize: 32,
    fontFamily: 'ZCOOLKuaiLe_400Regular',
    textShadowColor: 'rgba(0, 0, 0, 0.95)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
});
