import React, { useState, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Importando nossas Telas (Componentes)
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';

export default function App() {
  const [autenticado, setAutenticado] = useState(false);

  // Verifica se o usuário já logou antes (Opcional para o futuro)
  useEffect(() => {
    const verificarLogin = async () => {
      const logado = await AsyncStorage.getItem('@logado');
      if (logado === 'true') setAutenticado(true);
    };
    verificarLogin();
  }, []);

  const handleLogin = async () => {
    await AsyncStorage.setItem('@logado', 'true');
    setAutenticado(true);
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('@logado');
    setAutenticado(false);
  };

  return (
    <View style={styles.container}>
      {autenticado ? (
        <HomeScreen onLogout={handleLogout} />
      ) : (
        // AQUI ESTAVA O ERRO! Trocado de onLogin para onLoginSuccess
        <LoginScreen onLoginSuccess={handleLogin} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5' },
});