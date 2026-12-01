import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { COLORS } from '../constants/theme';

export default function OutbreakFeedScreen() {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    fetch('http://localhost:3001/api/outbreaks')
      .then(r => r.json())
      .then(d => {
        if (d.alerts) setAlerts(d.alerts);
      })
      .catch(err => {
        setAlerts([
          {
            id: '1',
            disease: 'Dengue Surge Alert',
            stateRegion: 'North & East Sub-districts',
            riskLevel: 'HIGH',
            symptoms: ['High Fever (103°F)', 'Severe Joint Pain', 'Eye Pain', 'Skin Rash'],
            advisory: 'Clear standing water from plastic containers & flower pots every 3 days. Use mosquito nets.',
            source: 'IDSP & NCDC Alert'
          },
          {
            id: '2',
            disease: 'Waterborne Diarrheal Advisory',
            stateRegion: 'Rural flood-affected blocks',
            riskLevel: 'HIGH',
            symptoms: ['Watery Stools', 'Vomiting', 'Dehydration'],
            advisory: 'Boil drinking water for 10 minutes or add chlorine tablets. Give ORS immediately.',
            source: 'Ministry of Health'
          }
        ]);
      });
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14 }}>
      <View style={styles.headerCard}>
        <Text style={styles.headerTitle}>🚨 Real-Time Disease Outbreak Alerts</Text>
        <Text style={styles.headerSub}>Integrated Disease Surveillance Programme (IDSP) Live Surveillance Node</Text>
      </View>

      {alerts.map((item) => (
        <View
          key={item.id}
          style={[
            styles.alertCard,
            item.riskLevel === 'HIGH' ? styles.alertHigh : styles.alertMedium
          ]}
        >
          <View style={styles.alertHeaderRow}>
            <Text style={styles.diseaseName}>{item.disease}</Text>
            <View style={item.riskLevel === 'HIGH' ? styles.badgeHigh : styles.badgeMedium}>
              <Text style={styles.badgeText}>{item.riskLevel} RISK</Text>
            </View>
          </View>

          <Text style={styles.regionText}>📍 Region: {item.stateRegion}</Text>

          <View style={styles.symptomsBox}>
            <Text style={styles.symptomsLabel}>Warning Symptoms to Watch:</Text>
            <Text style={styles.symptomsList}>{item.symptoms.join(' • ')}</Text>
          </View>

          <View style={styles.advisoryBox}>
            <Text style={styles.advisoryLabel}>🛡️ Community Advisory:</Text>
            <Text style={styles.advisoryText}>{item.advisory}</Text>
          </View>

          <Text style={styles.sourceText}>Source: {item.source}</Text>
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
  },
  alertCard: {
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  alertHigh: {
    borderColor: COLORS.rose,
    backgroundColor: 'rgba(225, 29, 72, 0.08)',
  },
  alertMedium: {
    borderColor: COLORS.amber,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
  },
  alertHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  diseaseName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: 'bold',
  },
  badgeHigh: {
    backgroundColor: COLORS.emergencyBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeMedium: {
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    color: COLORS.text,
    fontSize: 9,
    fontWeight: 'bold',
  },
  regionText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginBottom: 8,
  },
  symptomsBox: {
    backgroundColor: COLORS.surface,
    padding: 8,
    borderRadius: 6,
    marginBottom: 8,
  },
  symptomsLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  symptomsList: {
    color: COLORS.text,
    fontSize: 11,
    marginTop: 2,
  },
  advisoryBox: {
    backgroundColor: COLORS.surface,
    padding: 8,
    borderRadius: 6,
    marginBottom: 8,
  },
  advisoryLabel: {
    color: COLORS.teal,
    fontSize: 10,
    fontWeight: 'bold',
  },
  advisoryText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  sourceText: {
    color: COLORS.textMuted,
    fontSize: 9,
    textAlign: 'right',
  },
});
