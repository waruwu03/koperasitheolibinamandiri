import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useAppStore } from '../store/useStore';
import { useOfflineStore } from '../store/offlineStore';
import axios from 'axios';
import { Wallet } from 'lucide-react-native';
import * as Network from 'expo-network';

const API_URL = 'http://localhost:3000';

export default function KasScreen() {
  const { user } = useAppStore();
  const { addTransaction } = useOfflineStore();
  const [amount, setAmount] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [txType, setTxType] = useState<'kasbon' | 'tabungan'>('kasbon');
  const [mutasiType, setMutasiType] = useState<'setor' | 'tarik'>('setor');

  const handleSave = async () => {
    if (!amount) {
      Alert.alert('Error', 'Jumlah nominal wajib diisi.');
      return;
    }
    if (txType === 'tabungan' && !customerId) {
      Alert.alert('Error', 'ID Nasabah wajib diisi untuk transaksi Tabungan.');
      return;
    }

    const isTarik = txType === 'tabungan' && mutasiType === 'tarik';
    const finalAmount = isTarik ? -Math.abs(Number(amount)) : Math.abs(Number(amount));

    const payload = {
      id: `local-${Date.now()}`,
      customerId: txType === 'kasbon' ? 'KARYAWAN' : customerId,
      karyawanId: user?.id || '',
      tipe: txType,
      jumlah: finalAmount,
      metode: 'Tunai',
      tanggal: new Date().toISOString().split('T')[0],
    };

    const network = await Network.getNetworkStateAsync();

    if (!network.isConnected) {
      addTransaction({ type: txType.toUpperCase() as any, customerId: txType === 'kasbon' ? 'KARYAWAN' : customerId, amount: finalAmount });
      Alert.alert('Disimpan Lokal', `Transaksi ${txType} disimpan di HP.`);
      setAmount('');
      setCustomerId('');
      return;
    }

    try {
      const { id, ...apiPayload } = payload;
      const response = await axios.post(`${API_URL}/api/transactions`, apiPayload);
      if (response.data.success) {
        Alert.alert('Berhasil', `Transaksi ${txType} berhasil.`);
        setAmount('');
        setCustomerId('');
      } else {
        Alert.alert('Gagal', response.data.message || 'Terjadi kesalahan.');
      }
    } catch (e) {
      Alert.alert('Server Error', 'Disimpan secara offline.');
      addTransaction({ type: txType.toUpperCase() as any, customerId: txType === 'kasbon' ? 'KARYAWAN' : customerId, amount: finalAmount });
      setAmount('');
      setCustomerId('');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Wallet size={28} color="#f43f5e" />
        <Text style={styles.title}>Kas & Tabungan</Text>
      </View>
      <Text style={styles.subtitle}>Input pencairan kasbon petugas atau tabungan nasabah</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Jenis Transaksi</Text>
        <View style={styles.row}>
          <TouchableOpacity style={[styles.radioBtn, txType === 'kasbon' && styles.radioBtnActiveKasbon]} onPress={() => setTxType('kasbon')}>
            <Text style={[styles.radioText, txType === 'kasbon' && styles.radioTextActive]}>Kasbon Karyawan</Text>
          </TouchableOpacity>
          <View style={{ width: 12 }} />
          <TouchableOpacity style={[styles.radioBtn, txType === 'tabungan' && styles.radioBtnActiveTabungan]} onPress={() => setTxType('tabungan')}>
            <Text style={[styles.radioText, txType === 'tabungan' && styles.radioTextActive]}>Tabungan Nasabah</Text>
          </TouchableOpacity>
        </View>

        {txType === 'tabungan' && (
          <>
            <View style={{ height: 16 }} />
            <Text style={styles.label}>Mutasi Tabungan</Text>
            <View style={styles.row}>
              <TouchableOpacity style={[styles.radioBtn, mutasiType === 'setor' && styles.radioBtnActiveTabungan]} onPress={() => setMutasiType('setor')}>
                <Text style={[styles.radioText, mutasiType === 'setor' && styles.radioTextActive]}>Setor Tabungan</Text>
              </TouchableOpacity>
              <View style={{ width: 12 }} />
              <TouchableOpacity style={[styles.radioBtn, mutasiType === 'tarik' && styles.radioBtnActiveTarik]} onPress={() => setMutasiType('tarik')}>
                <Text style={[styles.radioText, mutasiType === 'tarik' && styles.radioTextActive]}>Tarik Tabungan</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>ID Nasabah</Text>
            <TextInput style={styles.input} placeholder="NSB-XXX" placeholderTextColor="#475569" value={customerId} onChangeText={setCustomerId} />
          </>
        )}

        <Text style={styles.label}>Jumlah (Rp)</Text>
        <TextInput style={styles.input} keyboardType="numeric" placeholderTextColor="#475569" value={amount} onChangeText={setAmount} />
        
        <TouchableOpacity 
          style={[styles.saveBtn, txType === 'tabungan' ? (mutasiType === 'tarik' ? { backgroundColor: '#eab308' } : { backgroundColor: '#10b981' }) : {}]} 
          onPress={handleSave}
        >
          <Text style={styles.saveBtnText}>
            Proses {txType === 'kasbon' ? 'Kasbon' : (mutasiType === 'tarik' ? 'Tarik Tunai' : 'Setor Tabungan')}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#020617',
    padding: 20,
    paddingBottom: 40
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginLeft: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#0f172a',
    borderColor: '#1e293b',
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
  },
  label: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#1e293b',
    borderRadius: 8,
    padding: 14,
    color: '#ffffff',
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
  },
  radioBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  radioBtnActiveKasbon: {
    backgroundColor: '#f43f5e',
    borderColor: '#f43f5e',
  },
  radioBtnActiveTabungan: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  radioBtnActiveTarik: {
    backgroundColor: '#eab308',
    borderColor: '#eab308',
  },
  radioText: {
    color: '#94a3b8',
    fontWeight: '600',
  },
  radioTextActive: {
    color: '#020617',
  },
  saveBtn: {
    backgroundColor: '#f43f5e',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 32,
  },
  saveBtnText: {
    color: '#020617',
    fontWeight: 'bold',
    fontSize: 16,
  }
});
