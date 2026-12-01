import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, TextInput } from 'react-native';
import { COLORS } from '../constants/theme';

export default function ClinicLocatorScreen() {
  const [clinics, setClinics] = useState([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch('http://localhost:3001/api/clinics')
      .then(r => r.json())
      .then(d => {
        if (d.clinics) setClinics(d.clinics);
      })
      .catch(err => {
        setClinics([
          {
            id: 'phc-101',
            name: 'Primary Health Centre (PHC) Rampur',
            district: 'Rampur Sub-division',
            type: 'PHC',
            contact: '+91 98765 43210',
            distance: '3.2 km away',
            facilities: ['24/7 Maternity', 'Free ORS & Basic Drugs', 'Immunization Day (Wednesdays)'],
            timing: '8:00 AM - 4:00 PM (24/7 Emergency Response)'
          },
          {
            id: 'phc-102',
            name: 'Community Health Centre (CHC) Sundarnagar',
            district: 'Central District',
            type: 'CHC (30-Bed Hospital)',
            contact: '+91 98123 45678',
            distance: '8.5 km away',
            facilities: ['X-Ray & Blood Lab', 'Pediatrician Available', 'Snakebite Anti-venom'],
            timing: '24 Hours Open'
          }
        ]);
      });
  }, []);

  const filtered = clinics.filter(c =>
    c.name.toLowerCase().includes(query.toLowerCase()) ||
    c.district.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14 }}>
      <View style={styles.headerCard}>
        <Text style={styles.headerTitle}>🏥 Primary Health Center (PHC) Directory</Text>
        <Text style={styles.headerSub}>Find nearest Government PHCs, CHCs, and Emergency Ambulances</Text>

        <TextInput
          style={styles.searchInput}
          placeholder="Search village, block, or hospital..."
          placeholderTextColor={COLORS.textMuted}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {filtered.map((item) => (
        <View key={item.id} style={styles.clinicCard}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.typeText}>{item.type}</Text>
              <Text style={styles.clinicName}>{item.name}</Text>
            </View>
            <View style={styles.distBadge}>
              <Text style={styles.distText}>{item.distance}</Text>
            </View>
          </View>

          <Text style={styles.subInfo}>📍 {item.district}</Text>
          <Text style={styles.subInfo}>⏰ {item.timing}</Text>

          <View style={styles.facBox}>
            <Text style={styles.facTitle}>Free Services Offered:</Text>
            <View style={styles.facWrap}>
              {item.facilities.map((f, i) => (
                <Text key={i} style={styles.facChip}>✓ {f}</Text>
              ))}
            </View>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.callButton}
              onPress={() => Linking.openURL(`tel:${item.contact}`)}
            >
              <Text style={styles.callText}>📞 Call PHC</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.mapButton}
              onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name)}`)}
            >
              <Text style={styles.mapText}>🧭 Directions</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  headerCard: {
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
    marginBottom: 10,
  },
  searchInput: {
    backgroundColor: COLORS.card,
    color: COLORS.text,
    fontSize: 11,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  clinicCard: {
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  typeText: {
    color: COLORS.teal,
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  clinicName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 2,
  },
  distBadge: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  distText: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  subInfo: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  facBox: {
    backgroundColor: COLORS.surface,
    padding: 8,
    borderRadius: 8,
    marginVertical: 10,
  },
  facTitle: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  facWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  facChip: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    color: COLORS.emerald,
    fontSize: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  callButton: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  callText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: 'bold',
  },
  mapButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  mapText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
});
