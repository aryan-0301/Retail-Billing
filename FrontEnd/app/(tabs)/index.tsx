import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { isAuthenticated } from '../../utils/auth';
import MaintenanceScreen from '../../components/Maintainance/Maintanance_screen';
import { pingServer } from '../../services/healthService';
import { navigateToCorrectWorkflow } from '../../utils/navigationGuard';

// Type definitions for navigation (used by other files)
export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  HomePage: undefined;
  PartyDetails: undefined;
  Items: undefined;
  Menu: undefined;
};

export default function TabIndex() {
  const router = useRouter();
  const videoRef = useRef<Video>(null);
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    checkInitialRoute();
  }, []);

  const checkInitialRoute = async () => {
    try {
      // First, check if server is reachable. If not, show maintenance screen.
      const serverUp = await pingServer();
      if (!serverUp) {
        setIsMaintenanceMode(true);
        setIsChecking(false);
        return;
      }

      // Server reachable: proceed with auth flow
      const authenticated = await isAuthenticated();

      // Show splash for 3 seconds instead of 5 for snappier feel
      await new Promise(resolve => setTimeout(resolve, 3000));

      if (authenticated) {
        await navigateToCorrectWorkflow();
      } else {
        router.replace('/Authentication/LogIn');
      }
    } catch (error) {
      router.replace('/Authentication/LogIn');
    } finally {
      setIsChecking(false);
    }
  };

  // Show maintenance screen if server is down
  if (isMaintenanceMode) {
    return <MaintenanceScreen />;
  }

  // Show video animation while checking authentication
  if (isChecking) {
    return (
      <View style={styles.container}>
        <Video
          ref={videoRef}
          source={require('../../assets/logo-animation.mp4')}
          style={styles.video}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay
          isLooping={false}
          isMuted={false}
        />
      </View>
    );
  }

  // Fallback (should not reach here)
  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  video: {
    width: '100%',
    height: '100%',
  },
});
