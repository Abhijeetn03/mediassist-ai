import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { COLORS } from '../constants/theme';

export default function MobileHeader({ currentLang, setCurrentLang, onOpenWhatsApp }) {
  const languages = ['English', 'Hindi', 'Tamil', 'Telugu', 'Marathi', 'Bengali'];

  const callEmergency = () => {
    Linking.openURL('tel:108');
  };

  return (
    <View style={styles.headerContainer}>
      <View style={styles.brandRow}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoText}>🏥</Text>
        </View>
        <View>
          <View style={styles.titleRow}>
            <Text style={styles.appTitle}>MediAssist Mobile</Text>
            <View style={styles.liveTag}>
              <Text style={styles.liveTagText}>AI Triage</Text>
            </View>
          </View>
          <Text style={styles.subTitle}>Multilingual Healthcare for Underserved Areas</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        {/* Language Picker */}
        <View style={styles.langContainer}>
          <Text style={styles.langLabel}>🌐</Text>
          <TouchableOpacity
            style={styles.langButton}
            onPress={() => {
              const nextIndex = (languages.indexOf(currentLang) + 1) % languages.length;
              setCurrentLang(languages[nextIndex]);
            }}
          >
            <Text style={styles.langText}>{currentLang}</Text>
          </TouchableOpacity>
        </View>

        {/* WhatsApp Bridge Button */}
        <TouchableOpacity style={styles.waButton} onPress={onOpenWhatsApp}>
          <Text style={styles.waButtonText}>💬 WA Mode</Text>
        </TouchableOpacity>

        {/* SOS Button */}
        <TouchableOpacity style={styles.sosButton} onPress={callEmergency}>
          <Text style={styles.sosText}>📞 108 SOS</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: COLORS.surface,
    paddingTop: 45,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.teal,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  logoText: {
    fontSize: 20,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  liveTag: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  liveTagText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '600',
  },
  subTitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langLabel: {
    fontSize: 12,
    marginRight: 4,
  },
  langButton: {},
  langText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  waButton: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  waButtonText: {
    color: COLORS.emerald,
    fontSize: 11,
    fontWeight: 'bold',
  },
  sosButton: {
    backgroundColor: COLORS.rose,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sosText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
});
