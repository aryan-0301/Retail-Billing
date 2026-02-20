import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../app/Party Details/components/Header';

const Settings: React.FC = () => {
  const [showLogoutModal, setShowLogoutModal] = React.useState(false);

  const settingsOptions = [
    {
      id: 'change-password',
      title: 'Change Password',
      description: 'Update your account password',
      icon: 'lock-closed-outline' as keyof typeof Ionicons.glyphMap,
      iconColor: '#4CAF50',
      iconBg: '#E8F5E9',
      route: '/Settings/ChangePassword',
    },
    {
      id: 'change-username',
      title: 'Change Username',
      description: 'Update your username',
      icon: 'person-outline' as keyof typeof Ionicons.glyphMap,
      iconColor: '#2196F3',
      iconBg: '#E3F2FD',
      route: '/Settings/ChangeUsername',
    },
    {
      id: 'change-email',
      title: 'Change Email',
      description: 'Update your email address',
      icon: 'mail-outline' as keyof typeof Ionicons.glyphMap,
      iconColor: '#FF9800',
      iconBg: '#FFF3E0',
      route: '/Settings/ChangeEmail',
    },
    {
      id: 'logout',
      title: 'Log Out',
      description: 'Sign out of your account',
      icon: 'log-out-outline' as keyof typeof Ionicons.glyphMap,
      iconColor: '#9C27B0',
      iconBg: '#F3E5F5',
      route: null, // Handled inline
    },
    {
      id: 'delete-account',
      title: 'Delete Account',
      description: 'Permanently delete your account',
      icon: 'trash-outline' as keyof typeof Ionicons.glyphMap,
      iconColor: '#F44336',
      iconBg: '#FFEBEE',
      route: '/Settings/DeleteAccount',
      isDanger: true,
    },
  ];

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    const { clearToken, clearUserData } = await import('../../utils/auth');
    await clearToken();
    await clearUserData();
    router.replace('/Authentication/LogIn');
  };

  const handleOptionPress = (option: typeof settingsOptions[0]) => {
    if (option.id === 'logout') {
      handleLogout();
    } else if (option.route) {
      router.push(option.route as any);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <Header title="Settings" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Settings</Text>

          {settingsOptions.map((option, index) => (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.optionCard,
                option.isDanger && styles.dangerCard,
                index === settingsOptions.length - 1 && styles.lastCard,
              ]}
              onPress={() => handleOptionPress(option)}
              activeOpacity={0.7}
            >
              <View style={[styles.iconContainer, { backgroundColor: option.iconBg }]}>
                <Ionicons name={option.icon} size={24} color={option.iconColor} />
              </View>

              <View style={styles.optionContent}>
                <Text style={[
                  styles.optionTitle,
                  option.isDanger && styles.dangerText
                ]}>
                  {option.title}
                </Text>
                <Text style={styles.optionDescription}>{option.description}</Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color={option.isDanger ? '#F44336' : '#999'}
              />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={{ alignItems: 'center', width: '100%' }}>
              <View style={{
                width: 64, height: 64, borderRadius: 32, backgroundColor: '#FEE2E2',
                alignItems: 'center', justifyContent: 'center', marginBottom: 16
              }}>
                <Ionicons name="log-out" size={32} color="#DC2626" />
              </View>

              <Text style={styles.modalTitle}>Confirm Logout</Text>

              <Text style={styles.modalMessage}>
                Are you sure you want to log out of your account?
              </Text>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalButtonCancel]}
                  onPress={() => setShowLogoutModal(false)}
                >
                  <Text style={styles.modalButtonTextCancel}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: '#DC2626', borderColor: '#DC2626' }]}
                  onPress={confirmLogout}
                >
                  <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Logout</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  section: {
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 12,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  lastCard: {
    marginBottom: 0,
  },
  dangerCard: {
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  dangerText: {
    color: '#F44336',
  },
  optionDescription: {
    fontSize: 13,
    color: '#666',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    width: '85%',
    maxWidth: 340,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 15,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  modalButtonCancel: {
    backgroundColor: '#fff',
    borderColor: '#E5E7EB',
  },
  modalButtonTextCancel: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default Settings;

