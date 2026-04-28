import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';

export default function LoginScreen({ onLogin }) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');

  const entrar = () => {
    if (usuario === 'admin' && senha === '1234') {
      onLogin();
    } else {
      Alert.alert("Erro", "Usuário ou senha incorretos.");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.logo}>BIOFORGE</Text>
        <Text style={styles.subtitle}>Gestão de Rebanho</Text>
        
        <TextInput 
          style={styles.input} 
          placeholder="Usuário" 
          value={usuario} 
          onChangeText={setUsuario} 
          autoCapitalize="none"
        />
        <TextInput 
          style={styles.input} 
          placeholder="Senha" 
          value={senha} 
          onChangeText={setSenha} 
          secureTextEntry 
        />
        
        <TouchableOpacity style={styles.button} onPress={entrar}>
          <Text style={styles.buttonText}>ENTRAR</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1B5E20', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#FFF', padding: 30, borderRadius: 20, alignItems: 'center', elevation: 10 },
  logo: { fontSize: 32, fontWeight: 'bold', color: '#1B5E20', letterSpacing: 2 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 30 },
  input: { backgroundColor: '#F0F2F5', width: '100%', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#DDD' },
  button: { backgroundColor: '#1B5E20', width: '100%', padding: 18, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#FFF', fontWeight: 'bold' }
});