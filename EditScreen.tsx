import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

const EFFECTS = [
  { id: 'normal', name: 'Normal', icon: 'person', rate: 1.0, shouldCorrectPitch: true },
  { id: 'deep', name: 'Deep', icon: 'body', rate: 0.7, shouldCorrectPitch: false },
  { id: 'chipmunk', name: 'Chipmunk', icon: 'happy', rate: 1.5, shouldCorrectPitch: false },
  { id: 'fast', name: 'Fast', icon: 'play-forward', rate: 1.5, shouldCorrectPitch: true },
  { id: 'slow', name: 'Slow', icon: 'play-back', rate: 0.7, shouldCorrectPitch: true },
  { id: 'alien', name: 'Alien', icon: 'planet', rate: 0.8, shouldCorrectPitch: false },
  { id: 'robot', name: 'Robot', icon: 'hardware-chip', rate: 1.2, shouldCorrectPitch: false },
  { id: 'monster', name: 'Monster', icon: 'skull', rate: 0.5, shouldCorrectPitch: false },
];

export default function EditScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { audioUri } = route.params;

  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeEffect, setActiveEffect] = useState(EFFECTS[0]);
  const [isLoading, setIsLoading] = useState(true);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(1);
  const [waveformHeights, setWaveformHeights] = useState<number[]>([]);

  useEffect(() => {
    // Generate random waveform
    setWaveformHeights(Array.from({ length: 30 }).map(() => 20 + Math.random() * 60));
    loadAudio();
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  async function loadAudio() {
    try {
      const { sound: newSound, status } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: false }
      );
      setSound(newSound);
      if (status.isLoaded) {
        setDuration(status.durationMillis || 1);
      }
      
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded) {
          setPosition(status.positionMillis);
          setDuration(status.durationMillis || 1);
          setIsPlaying(status.isPlaying);
          if (status.didJustFinish) {
            setIsPlaying(false);
            newSound.setPositionAsync(0);
          }
        }
      });
      setIsLoading(false);
    } catch (error) {
      console.error('Error loading audio', error);
      setIsLoading(false);
    }
  }

  async function playPause() {
    if (!sound) return;
    if (isPlaying) {
      await sound.pauseAsync();
    } else {
      await sound.playAsync();
    }
  }

  async function applyEffect(effect: typeof EFFECTS[0]) {
    if (!sound) return;
    setActiveEffect(effect);
    await sound.setRateAsync(effect.rate, effect.shouldCorrectPitch);
    if (!isPlaying) {
      await sound.playAsync();
    }
  }

  function formatTime(millis: number) {
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Edit Voice</Text>
        <View style={{ width: 40 }} />
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#ff4081" />
        </View>
      ) : (
        <>
          <View style={styles.playerContainer}>
            <View style={styles.waveformPlaceholder}>
              {waveformHeights.map((height, i) => (
                <View 
                  key={i} 
                  style={[
                    styles.waveformBar, 
                    { height },
                    (position / duration) > (i / 30) && styles.waveformBarActive
                  ]} 
                />
              ))}
            </View>
            <View style={styles.timeContainer}>
              <Text style={styles.timeText}>{formatTime(position)}</Text>
              <Text style={styles.timeText}>{formatTime(duration)}</Text>
            </View>
            
            <TouchableOpacity style={styles.playButton} onPress={playPause}>
              <Ionicons name={isPlaying ? "pause" : "play"} size={40} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.effectsContainer}>
            <Text style={styles.sectionTitle}>Select Effect</Text>
            <FlatList
              data={EFFECTS}
              numColumns={2}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isActive = activeEffect.id === item.id;
                return (
                  <TouchableOpacity
                    style={[styles.effectCard, isActive && styles.effectCardActive]}
                    onPress={() => applyEffect(item)}
                  >
                    <View style={[styles.iconContainer, isActive && styles.iconContainerActive]}>
                      <Ionicons name={item.icon as any} size={32} color={isActive ? "#fff" : "#ff4081"} />
                    </View>
                    <Text style={[styles.effectName, isActive && styles.effectNameActive]}>{item.name}</Text>
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playerContainer: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    borderRadius: 24,
    marginTop: 20,
  },
  waveformPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 100,
    width: '100%',
    gap: 4,
  },
  waveformBar: {
    width: 4,
    backgroundColor: '#333',
    borderRadius: 2,
  },
  waveformBarActive: {
    backgroundColor: '#ff4081',
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 10,
    marginBottom: 20,
  },
  timeText: {
    color: '#888',
    fontSize: 12,
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ff4081',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#ff4081',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  effectsContainer: {
    flex: 1,
    paddingHorizontal: 15,
    marginTop: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
    marginLeft: 5,
  },
  effectCard: {
    flex: 1,
    margin: 5,
    padding: 20,
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  effectCardActive: {
    borderColor: '#ff4081',
    backgroundColor: '#2a1a20',
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2a1a20',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainerActive: {
    backgroundColor: '#ff4081',
  },
  effectName: {
    color: '#aaa',
    fontSize: 16,
    fontWeight: '500',
  },
  effectNameActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
});