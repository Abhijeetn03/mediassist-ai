import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { COLORS } from '../constants/theme';

export default function WhatsAppBridgeModal({ visible, onClose, currentLang }) {
  const [messages, setMessages] = useState([
    { id: 1, sender: 'bot', text: 'Namaste! Welcome to MediAssist WhatsApp Health Helpline 🏥. Type your symptom or VAX for vaccine schedules.', time: '10:00 AM' }
  ]);
  const [input, setInput] = useState('');

  const handleSend = async () => {
    if (!input.trim()) return;
    const txt = input;
    const userMsg = { id: Date.now(), sender: 'user', text: txt, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    setMessages(prev => [...prev, userMsg]);
    setInput('');

    try {
      const r = await fetch('http://localhost:3001/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: txt, language: currentLang })
      });
      const d = await r.json();

      let reply = `[MediAssist Triage] Level: ${d.triageLevel}\n\n${d.recommendation}`;
      if (d.triageLevel === 'EMERGENCY') {
        reply = `🚨 URGENT EMERGENCY!\n\n${d.recommendation}\n\nCall Ambulance: 108 Immediately.`;
      }
      setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'bot', text: reply, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    } catch (e) {
      setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'bot', text: '👨‍⚕️ Please visit your nearest Primary Health Center (PHC). Boil water and rest.', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalBg}>
        <View style={styles.phoneContainer}>
          {/* WA Header */}
          <View style={styles.waHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.waTitle}>💬 MediAssist WhatsApp Bot</Text>
              <Text style={styles.waSub}>Official Govt Health Channel • Online</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Messages */}
          <ScrollView style={styles.chatArea}>
            {messages.map(m => (
              <View key={m.id} style={[styles.bubble, m.sender === 'user' ? styles.userBubble : styles.botBubble]}>
                <Text style={styles.msgTxt}>{m.text}</Text>
                <Text style={styles.timeTxt}>{m.time}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Input Bar */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.waInput}
              value={input}
              onChangeText={setInput}
              placeholder="Type WhatsApp message..."
              placeholderTextColor="#94A3B8"
            />
            <TouchableOpacity style={styles.sendBtn} onPress={handleSend}>
              <Text style={styles.sendTxt}>➔</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  phoneContainer: {
    width: '100%',
    maxHeight: 580,
    height: '85%',
    backgroundColor: '#0B141A',
    borderRadius: 20,
    overflow: 'hidden',
  },
  waHeader: {
    backgroundColor: '#005C4B',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  waTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  waSub: {
    color: '#8696A0',
    fontSize: 10,
  },
  closeBtn: {
    padding: 6,
  },
  closeTxt: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  chatArea: {
    flex: 1,
    padding: 10,
  },
  bubble: {
    maxWidth: '85%',
    padding: 10,
    borderRadius: 10,
    marginBottom: 8,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#005C4B',
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#202C33',
  },
  msgTxt: {
    color: '#E9EDEF',
    fontSize: 12,
    lineHeight: 16,
  },
  timeTxt: {
    color: '#8696A0',
    fontSize: 8,
    textAlign: 'right',
    marginTop: 4,
  },
  inputRow: {
    flexDirection: 'row',
    padding: 8,
    backgroundColor: '#202C33',
    gap: 6,
  },
  waInput: {
    flex: 1,
    backgroundColor: '#2A3942',
    color: '#FFF',
    fontSize: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#00A884',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendTxt: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
