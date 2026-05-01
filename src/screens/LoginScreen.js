import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  Alert, KeyboardAvoidingView, Platform 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function LoginScreen({ onLoginSuccess }) {
  const [telaAtual, setTelaAtual] = useState('CARREGANDO'); 
  const [contaSalva, setContaSalva] = useState(null);

  // Campos de Texto
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [dica, setDica] = useState(''); 
  const [palavraSecreta, setPalavraSecreta] = useState('');
  const [novaSenha, setNovaSenha] = useState('');

  // Controle do Olhinho (Visibilidade da Senha)
  const [ocultarSenha, setOcultarSenha] = useState(true);

  useEffect(() => {
    verificarContaExistente();
  }, []);

  const verificarContaExistente = async () => {
    try {
      const dados = await AsyncStorage.getItem('@bioforge_conta');
      if (dados) {
        setContaSalva(JSON.parse(dados));
        setTelaAtual('LOGIN');
      } else {
        setTelaAtual('CRIAR_CONTA');
      }
    } catch (e) {
      Alert.alert('Erro', 'Falha ao carregar dados locais.');
    }
  };

  const criarConta = async () => {
    if (!usuario || !senha || !palavraSecreta) {
      return Alert.alert('Erro', 'Preencha o usuário, senha e palavra secreta para proteger sua conta.');
    }
    
    const novaConta = { 
      usuario: usuario.trim(), 
      senha: senha.trim(), 
      dica: dica.trim(), 
      palavraSecreta: palavraSecreta.trim().toLowerCase() 
    };

    await AsyncStorage.setItem('@bioforge_conta', JSON.stringify(novaConta));
    setContaSalva(novaConta);
    Alert.alert('Sucesso', 'Conta criada! Bem-vindo ao BioForge.');
    onLoginSuccess(); 
  };

  const fazerLogin = () => {
    const userDigitado = usuario.trim().toLowerCase();
    const userSalvo = contaSalva.usuario.toLowerCase();

    if (userDigitado === userSalvo && senha.trim() === contaSalva.senha) {
      onLoginSuccess();
    } else {
      Alert.alert('Acesso Negado', 'Usuário ou senha incorretos.');
    }
  };

  const recuperarSenha = async () => {
    if (!palavraSecreta || !novaSenha) {
      return Alert.alert('Erro', 'Preencha a palavra secreta e a nova senha.');
    }

    const palavraDigitada = palavraSecreta.trim().toLowerCase();
    const chaveMestra = "bioforgeadmin"; 

    if (palavraDigitada === contaSalva.palavraSecreta || palavraDigitada === chaveMestra) {
      const contaAtualizada = { ...contaSalva, senha: novaSenha.trim() };
      await AsyncStorage.setItem('@bioforge_conta', JSON.stringify(contaAtualizada));
      setContaSalva(contaAtualizada);
      setTelaAtual('LOGIN');
      setPalavraSecreta('');
      setNovaSenha('');
      setSenha('');
      setOcultarSenha(true);
      
      if (palavraDigitada === chaveMestra) {
        Alert.alert('Acesso de Administrador', 'Senha redefinida usando a Chave Mestra!');
      } else {
        Alert.alert('Sucesso', 'Sua senha foi redefinida! Faça o login.');
      }
    } else {
      Alert.alert('Erro', 'A Palavra Secreta está incorreta.');
    }
  };

  const mostrarDica = () => {
    if (contaSalva && contaSalva.dica) {
      Alert.alert('💡 Dica de Acesso', contaSalva.dica);
    } else {
      Alert.alert('💡 Dica de Acesso', 'Nenhuma dica foi cadastrada para esta conta.');
    }
  };

  const limparTudo = async () => {
    Alert.alert(
      "Atenção!",
      "Isso vai apagar TUDO (conta e animais). Quer mesmo zerar o app?",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Sim, Zerar", style: "destructive", onPress: async () => {
          await AsyncStorage.clear(); 
          setContaSalva(null);
          setUsuario('');
          setSenha('');
          setDica('');
          setPalavraSecreta('');
          setNovaSenha('');
          setTelaAtual('CRIAR_CONTA');
          Alert.alert("Pronto", "Aplicativo zerado como se fosse a primeira vez!");
        }}
      ]
    );
  };

  if (telaAtual === 'CARREGANDO') {
    return <View style={styles.container}><Text style={styles.title}>Carregando...</Text></View>;
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.cardBox}>
        <Text style={styles.title}>BIOFORGE</Text>
        <Text style={styles.subtitle}>Gestão de Rebanho</Text>

        {/* --- TELA: CRIAR CONTA --- */}
        {telaAtual === 'CRIAR_CONTA' && (
          <>
            <Text style={styles.instrucao}>Bem-vindo! Crie seu acesso local:</Text>
            <TextInput style={styles.input} placeholder="Nome de Usuário" value={usuario} onChangeText={setUsuario} autoCapitalize="none" />
            
            <View style={styles.inputArea}>
              <TextInput style={styles.inputSenha} placeholder="Crie uma Senha" value={senha} onChangeText={setSenha} secureTextEntry={ocultarSenha} />
              <TouchableOpacity style={styles.iconeOlho} onPress={() => setOcultarSenha(!ocultarSenha)}>
                <Text style={{fontSize: 22}}>{ocultarSenha ? '👁️' : '🙈'}</Text>
              </TouchableOpacity>
            </View>

            <TextInput style={styles.input} placeholder="Dica da senha (Opcional)" value={dica} onChangeText={setDica} />
            <TextInput style={styles.input} placeholder="Palavra Secreta (Recuperação)" value={palavraSecreta} onChangeText={setPalavraSecreta} autoCapitalize="none" />
            
            <TouchableOpacity style={styles.btn} onPress={criarConta}>
              <Text style={styles.btnText}>CADASTRAR E ENTRAR</Text>
            </TouchableOpacity>
          </>
        )}

        {/* --- TELA: LOGIN NORMAL --- */}
        {telaAtual === 'LOGIN' && (
          <>
            <TextInput style={styles.input} placeholder="Usuário" value={usuario} onChangeText={setUsuario} autoCapitalize="none" />
            
            <View style={styles.inputArea}>
              <TextInput style={styles.inputSenha} placeholder="Senha" value={senha} onChangeText={setSenha} secureTextEntry={ocultarSenha} />
              <TouchableOpacity style={styles.iconeOlho} onPress={() => setOcultarSenha(!ocultarSenha)}>
                <Text style={{fontSize: 22}}>{ocultarSenha ? '👁️' : '🙈'}</Text>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity style={styles.btn} onPress={fazerLogin}>
              <Text style={styles.btnText}>ENTRAR</Text>
            </TouchableOpacity>

            <View style={styles.linhaLinks}>
              <TouchableOpacity onPress={mostrarDica}>
                <Text style={styles.linkText}>💡 Ver dica</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => { setTelaAtual('RECUPERAR'); setOcultarSenha(true); }}>
                <Text style={styles.linkText}>Esqueceu a senha?</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* --- TELA: RECUPERAR SENHA --- */}
        {telaAtual === 'RECUPERAR' && (
          <>
            <Text style={styles.instrucao}>Redefinir acesso de: {contaSalva.usuario}</Text>
            <TextInput style={styles.input} placeholder="Qual a sua Palavra Secreta?" value={palavraSecreta} onChangeText={setPalavraSecreta} autoCapitalize="none" />
            
            <View style={styles.inputArea}>
              <TextInput style={styles.inputSenha} placeholder="Digite a Nova Senha" value={novaSenha} onChangeText={setNovaSenha} secureTextEntry={ocultarSenha} />
              <TouchableOpacity style={styles.iconeOlho} onPress={() => setOcultarSenha(!ocultarSenha)}>
                <Text style={{fontSize: 22}}>{ocultarSenha ? '👁️' : '🙈'}</Text>
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity style={styles.btn} onPress={recuperarSenha}>
              <Text style={styles.btnText}>SALVAR NOVA SENHA</Text>
            </TouchableOpacity>

            <TouchableOpacity style={{marginTop: 20}} onPress={() => { setTelaAtual('LOGIN'); setPalavraSecreta(''); }}>
              <Text style={styles.linkText}>Voltar para o Login</Text>
            </TouchableOpacity>
          </>
        )}

      </View>
      <Text style={styles.assinatura}>Desenvolvido por Wandrey Rodrigues Ferreira</Text>

      {/* BOTÃO PARA ZERAR O APP */}
      <TouchableOpacity onPress={limparTudo} style={{marginTop: 20}}>
        <Text style={{color: '#ff6666', fontWeight: 'bold', fontSize: 16}}>⚠️ Zerar Aplicativo</Text>
      </TouchableOpacity>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1B5E20', justifyContent: 'center', alignItems: 'center', padding: 20 },
  cardBox: { backgroundColor: '#FFF', width: '100%', padding: 30, borderRadius: 20, alignItems: 'center', elevation: 5 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#1B5E20', letterSpacing: 2 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30 },
  instrucao: { fontSize: 16, color: '#333', marginBottom: 20, textAlign: 'center', fontWeight: 'bold' },
  
  input: { width: '100%', backgroundColor: '#F0F2F5', padding: 18, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#DDD', fontSize: 18 },
  
  inputArea: { flexDirection: 'row', width: '100%', backgroundColor: '#F0F2F5', borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#DDD', alignItems: 'center' },
  inputSenha: { flex: 1, padding: 18, fontSize: 18 },
  iconeOlho: { padding: 15, justifyContent: 'center', alignItems: 'center' },

  btn: { width: '100%', backgroundColor: '#1B5E20', padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 18, letterSpacing: 1 },
  
  linhaLinks: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 20, paddingHorizontal: 5 },
  linkText: { color: '#1B5E20', fontSize: 16, fontWeight: 'bold', textDecorationLine: 'underline' },
  
  assinatura: { color: '#E8F5E9', fontSize: 14, marginTop: 40, opacity: 0.8 }
});