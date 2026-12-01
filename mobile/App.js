import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';
import MobileHeader from './src/components/MobileHeader';
import ChatTriageScreen from './src/screens/ChatTriageScreen';
import VaccineTrackerScreen from './src/screens/VaccineTrackerScreen';
import OutbreakFeedScreen from './src/screens/OutbreakFeedScreen';
import ClinicLocatorScreen from './src/screens/ClinicLocatorScreen';
import WhatsAppBridgeModal from './src/components/WhatsAppBridgeModal';
import { COLORS } from './src/constants/theme';

export default function App() {
  const [currentLang, setCurrentLang] = useState('English');
  const [activeTab, setActiveTab] = useState('triage');
  const [isWhatsAppVisible, setIsWhatsAppVisible] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.surface} />
      
      {/* Top Header */}
      <MobileHeader
        currentLang={currentLang}
        setCurrentLang={setCurrentLang}
        onOpenWhatsApp={() => setIsWhatsAppVisible(true)}
      />

      {/* Main Tab Screen View */}
      <View style={styles.contentContainer}>
        {activeTab === 'triage' && <ChatTriageScreen currentLang={currentLang} />}
        {activeTab === 'vaccines' && <VaccineTrackerScreen />}
        {activeTab === 'outbreaks' && <OutbreakFeedScreen />}
        {activeTab === 'clinics' && <ClinicLocatorScreen />}
      </View>

      {/* WhatsApp Modal Simulator */}
      <WhatsAppBridgeModal
        visible={isWhatsAppVisible}
        onClose={() => setIsWhatsAppVisible(false)}
        currentLang={currentLang}
      />

      {/* Bottom Navigation Bar */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.navItem, activeTab === 'triage' && styles.navItemActive]}
          onPress={() => setActiveTab('triage')}
        >
          <Text style={styles.navIcon}>💬</Text>
          <Text style={[styles.navLabel, activeTab === 'triage' && styles.navLabelActive]}>AI Triage</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, activeTab === 'vaccines' && styles.navItemActive]}
          onPress={() => setActiveTab('vaccines')}
        >
          <Text style={styles.navIcon}>💉</Text>
          <Text style={[styles.navLabel, activeTab === 'vaccines' && styles.navLabelActive]}>Vaccines</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, activeTab === 'outbreaks' && styles.navItemActive]}
          onPress={() => setActiveTab('outbreaks')}
        >
          <Text style={styles.navIcon}>🚨</Text>
          <Text style={[styles.navLabel, activeTab === 'outbreaks' && styles.navLabelActive]}>Outbreaks</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, activeTab === 'clinics' && styles.navItemActive]}
          onPress={() => setActiveTab('clinics')}
        >
          <Text style={styles.navIcon}>🏥</Text>
          <Text style={[styles.navLabel, activeTab === 'clinics' && styles.navLabelActive]}>Find PHC</Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  contentContainer: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 8,
  },
  navItemActive: {
    backgroundColor: COLORS.card,
  },
  navIcon: {
    fontSize: 16,
    marginBottom: 2,
  },
  navLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '500',
  },
  navLabelActive: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
});
