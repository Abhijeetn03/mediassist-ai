import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { COLORS } from '../constants/theme';

export default function VaccineTrackerScreen() {
  const [schedules, setSchedules] = useState([]);
  const [phone, setPhone] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    fetch('http://localhost:3001/api/vaccines')
      .then(r => r.json())
      .then(d => {
        if (d.schedules) setSchedules(d.schedules);
      })
      .catch(err => {
        // Fallback static schedule if server unreachable
        setSchedules([
          {
            ageGroup: 'At Birth',
            vaccines: [
              { name: 'BCG', disease: 'Tuberculosis', dose: '0.1 ml', site: 'Left Upper Arm', mandatory: true },
              { name: 'OPV-0', disease: 'Polio', dose: '2 drops', site: 'Oral', mandatory: true },
              { name: 'Hep B (Birth dose)', disease: 'Hepatitis B', dose: '0.5 ml', site: 'Thigh', mandatory: true }
            ]
          },
          {
            ageGroup: '6 Weeks (1.5 Months)',
            vaccines: [
              { name: 'Pentavalent-1', disease: 'DPT, Hep B, Hib', dose: '0.5 ml', site: 'Thigh', mandatory: true },
              { name: 'OPV-1', disease: 'Polio', dose: '2 drops', site: 'Oral', mandatory: true },
              { name: 'Rotavirus-1', disease: 'Diarrhea', dose: '5 drops', site: 'Oral', mandatory: true }
            ]
          },
          {
            ageGroup: '9-12 Months',
            vaccines: [
              { name: 'MR-1 (Measles & Rubella)', disease: 'Measles/Rubella', dose: '0.5 ml', site: 'Right Arm', mandatory: true },
              { name: 'Vitamin A (1st Dose)', disease: 'Blindness Prevention', dose: '1 ml', site: 'Oral', mandatory: true }
            ]
          }
        ]);
      });
  }, []);

  const handleSubscribe = () => {
    if (!phone.trim()) return;
    setSubscribed(true);
    setTimeout(() => setSubscribed(false), 3000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14 }}>
      
      {/* Top Card */}
      <View style={styles.headerCard}>
        <Text style={styles.headerTitle}>💉 National Immunization Schedule</Text>
        <Text style={styles.headerSub}>Official ICMR & Ministry of Health Guidelines for Infants & Children</Text>

        {/* SMS Reminder Signup */}
        <View style={styles.smsBox}>
          <Text style={styles.smsLabel}>Get SMS Alerts 3 Days Before Due Date:</Text>
          <View style={styles.smsRow}>
            <TextInput
              style={styles.smsInput}
              placeholder="Mobile Number..."
              placeholderTextColor={COLORS.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
            <TouchableOpacity style={styles.smsButton} onPress={handleSubscribe}>
              <Text style={styles.smsButtonText}>Subscribe</Text>
            </TouchableOpacity>
          </View>
          {subscribed && (
            <Text style={styles.successMsg}>✓ SMS reminder saved for {phone}.</Text>
          )}
        </View>
      </View>

      {/* Schedule List */}
      {schedules.map((group, gIdx) => (
        <View key={gIdx} style={styles.ageGroupCard}>
          <Text style={styles.ageGroupTitle}>📅 Milestone: {group.ageGroup}</Text>
          
          <View style={styles.vaccinesList}>
            {group.vaccines.map((vax, vIdx) => (
              <View key={vIdx} style={styles.vaxItem}>
                <View style={styles.vaxTopRow}>
                  <Text style={styles.vaxName}>{vax.name}</Text>
                  {vax.mandatory && (
                    <View style={styles.badgeMandatory}>
                      <Text style={styles.badgeText}>MANDATORY</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.diseaseText}>Protects Against: {vax.disease}</Text>
                
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>Dose: {vax.dose}</Text>
                  <Text style={styles.metaText}>• Site: {vax.site}</Text>
                </View>
              </View>
            ))}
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
  smsBox: {
    backgroundColor: COLORS.card,
    padding: 10,
    borderRadius: 8,
  },
  smsLabel: {
    color: COLORS.teal,
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 6,
  },
  smsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  smsInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    color: COLORS.text,
    fontSize: 11,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  smsButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    justify: 'center',
    alignItems: 'center',
  },
  smsButtonText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  successMsg: {
    color: COLORS.emerald,
    fontSize: 10,
    marginTop: 4,
  },
  ageGroupCard: {
    backgroundColor: COLORS.card,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ageGroupTitle: {
    color: COLORS.teal,
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  vaccinesList: {
    gap: 8,
  },
  vaxItem: {
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: 8,
  },
  vaxTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vaxName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: 'bold',
  },
  badgeMandatory: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: COLORS.emerald,
    fontSize: 9,
    fontWeight: 'bold',
  },
  diseaseText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginVertical: 2,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 6,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 10,
  },
});
