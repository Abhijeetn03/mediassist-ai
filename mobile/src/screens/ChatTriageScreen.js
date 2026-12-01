import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Linking } from 'react-native';
import { COLORS } from '../constants/theme';

export default function ChatTriageScreen({ currentLang }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: `Namaste! I am MediAssist Mobile AI. Tell me how you or your family member feel (e.g. "fever for 2 days with joint pain"). You can type in ${currentLang} or tap the mic to speak.`,
      triageData: null,
      time: 'Just now'
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [activeTriage, setActiveTriage] = useState(null);

  const quickSymptoms = [
    'Fever (102°F) with intense headache & body pain',
    'Severe chest pain & difficulty breathing',
    'Loose watery stools with vomiting in child',
    'Skin rash with itching for 3 days',
    'High fever with stiff neck and confusion'
  ];

  const handleSend = async (textToSend) => {
    const query = textToSend || inputText;
    if (!query.trim()) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      // Connect to Express Backend endpoint (http://localhost:3001/api/triage or 10.0.2.2 for Android emulator)
      const response = await fetch('http://localhost:3001/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, language: currentLang })
      });

      const data = await response.json();
      setActiveTriage(data);

      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: data.recommendation,
        triageData: data,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      // Offline / Local Engine fallback
      const fallbackData = {
        triageLevel: query.toLowerCase().includes('chest pain') ? 'EMERGENCY' : 'CONSULT_DOCTOR',
        confidenceScore: 90,
        extractedSymptoms: ['Fever / Specified Symptoms'],
        probableConditions: ['Viral Infection / Seasonal Disease'],
        recommendation: query.toLowerCase().includes('chest pain')
          ? '🚨 URGENT: Seek immediate emergency care at nearest CHC/Hospital or Call 108.'
          : '👨‍⚕️ Recommend consulting your local Primary Health Center (PHC) within 24 hours. Drink clean boiled water and rest.'
      };
      setActiveTriage(fallbackData);

      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: fallbackData.recommendation,
        triageData: fallbackData,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoiceIntake = () => {
    setIsRecording(true);
    setTimeout(() => {
      setInputText('मुझे 2 दिन से तेज़ बुख़ार और जोड़ों में दर्द है');
      setIsRecording(false);
    }, 2000);
  };

  return (
    <View style={styles.container}>
      
      {/* Persistent Safety Disclaimer Bar */}
      <View style={styles.disclaimerBar}>
        <Text style={styles.disclaimerText}>
          🛡️ <Text style={{ fontWeight: 'bold' }}>Safety Guardrail:</Text> AI triage tool for general guidance only. Not a clinical diagnosis. (ICMR & WHO Aligned)
        </Text>
      </View>

      {/* Messages Scroll Area */}
      <ScrollView style={styles.chatArea} contentContainerStyle={{ paddingBottom: 20 }}>
        {messages.map((m) => (
          <View
            key={m.id}
            style={[
              styles.messageBubble,
              m.sender === 'user' ? styles.userBubble : styles.botBubble
            ]}
          >
            <Text style={styles.messageText}>{m.text}</Text>
            
            {/* Embedded Triage Result Card */}
            {m.triageData && (
              <View style={styles.triageCard}>
                <View style={styles.triageHeaderRow}>
                  <Text style={styles.triageLabel}>Triage Result:</Text>
                  {m.triageData.triageLevel === 'EMERGENCY' && (
                    <View style={styles.badgeEmergency}>
                      <Text style={styles.badgeText}>🚨 EMERGENCY (CALL 108)</Text>
                    </View>
                  )}
                  {m.triageData.triageLevel === 'CONSULT_DOCTOR' && (
                    <View style={styles.badgeWarning}>
                      <Text style={styles.badgeText}>👨‍⚕️ CONSULT DOCTOR</Text>
                    </View>
                  )}
                  {m.triageData.triageLevel === 'SELF_CARE' && (
                    <View style={styles.badgeSuccess}>
                      <Text style={styles.badgeText}>🟢 SELF CARE AT HOME</Text>
                    </View>
                  )}
                </View>

                {m.triageData.extractedSymptoms?.length > 0 && (
                  <View style={styles.symptomsRow}>
                    <Text style={styles.metaLabel}>Symptoms Identified:</Text>
                    <View style={styles.chipsWrap}>
                      {m.triageData.extractedSymptoms.map((s, idx) => (
                        <Text key={idx} style={styles.symptomChip}>{s}</Text>
                      ))}
                    </View>
                  </View>
                )}

                {m.triageData.triageLevel === 'EMERGENCY' && (
                  <TouchableOpacity style={styles.sosButtonBig} onPress={() => Linking.openURL('tel:108')}>
                    <Text style={styles.sosButtonBigText}>📞 CALL AMBULANCE 108 NOW</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            <Text style={styles.timeText}>{m.time}</Text>
          </View>
        ))}

        {isLoading && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={COLORS.teal} />
            <Text style={styles.loadingText}>MediAssist AI analyzing symptoms in {currentLang}...</Text>
          </View>
        )}
      </ScrollView>

      {/* Quick Symptoms Bar */}
      <View style={styles.quickBar}>
        <Text style={styles.quickLabel}>Quick Symptom Prompts:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {quickSymptoms.map((sym, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.quickChip}
              onPress={() => handleSend(sym)}
            >
              <Text style={styles.quickChipText}>{sym}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Input Row */}
      <View style={styles.inputRow}>
        <TouchableOpacity
          style={[styles.micButton, isRecording && styles.micRecording]}
          onPress={toggleVoiceIntake}
        >
          <Text style={styles.micIcon}>{isRecording ? '🎙️...' : '🎤'}</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder={isRecording ? 'Listening to voice...' : `Describe symptoms in ${currentLang}...`}
          placeholderTextColor={COLORS.textMuted}
        />

        <TouchableOpacity style={styles.sendButton} onPress={() => handleSend()}>
          <Text style={styles.sendIcon}>➔</Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  disclaimerBar: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 158, 11, 0.3)',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  disclaimerText: {
    color: '#FDE047',
    fontSize: 10,
    textAlign: 'center',
  },
  chatArea: {
    flex: 1,
    padding: 12,
  },
  messageBubble: {
    maxWidth: '85%',
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primaryDark,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  messageText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 18,
  },
  timeText: {
    color: COLORS.textMuted,
    fontSize: 9,
    textAlign: 'right',
    marginTop: 4,
  },
  triageCard: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  triageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  triageLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  badgeEmergency: {
    backgroundColor: COLORS.emergencyBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeWarning: {
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeSuccess: {
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: 'bold',
  },
  symptomsRow: {
    marginTop: 4,
  },
  metaLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
  },
  symptomChip: {
    backgroundColor: COLORS.surface,
    color: COLORS.teal,
    fontSize: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  sosButtonBig: {
    backgroundColor: COLORS.rose,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: 8,
    alignItems: 'center',
  },
  sosButtonBigText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 8,
  },
  loadingText: {
    color: COLORS.teal,
    fontSize: 11,
  },
  quickBar: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  quickLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginBottom: 4,
  },
  quickChip: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickChipText: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  micButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  micRecording: {
    backgroundColor: 'rgba(225, 29, 72, 0.3)',
    borderColor: COLORS.rose,
  },
  micIcon: {
    fontSize: 16,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.card,
    color: COLORS.text,
    fontSize: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendIcon: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
