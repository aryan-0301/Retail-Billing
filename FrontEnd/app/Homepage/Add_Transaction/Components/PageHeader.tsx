import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

interface PageHeaderProps {
  title: string;
  showSettings?: boolean;
  settingsRoute?: string;
  onBack?: () => void;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  showSettings = true,
  settingsRoute = '/Transaction_Settings',
  onBack
}) => (
  <>
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack || (() => router.back())}>
        <Ionicons name="arrow-back" size={24} color="#333" />
      </TouchableOpacity>
      <View style={styles.titleContainer}>
        <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      </View>
      {showSettings && (
        <TouchableOpacity onPress={() => router.push(settingsRoute as any)}>
          <Ionicons name="settings-outline" size={22} color="#333" />
        </TouchableOpacity>
      )}
    </View>
    <View style={styles.separator} />
  </>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  titleContainer: {
    flex: 1,
    marginHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  separator: {
    height: 1,
    backgroundColor: '#e3f2fd',
  },
});

