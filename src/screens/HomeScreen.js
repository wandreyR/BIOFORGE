import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, FlatList, TextInput, TouchableOpacity, 
  Alert, Modal, ScrollView, Keyboard 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format, differenceInDays, parseISO, isValid, addDays } from 'date-fns';

export default function HomeScreen({ onLogout }) {
  const [animais, setAnimais] = useState([]);
  const [busca, setBusca] = useState('');
  
  const [telaAtual, setTelaAtual] = useState('HOME'); 
  const [especieSelecionada, setEspecieSelecionada] = useState('');

  const [modalCadastro, setModalCadastro] = useState(false);
  const [modalDetalhes, setModalDetalhes] = useState(false);
  const [modalEdicaoData, setModalEdicaoData] = useState(false);
  const [modalVacinaMassa, setModalVacinaMassa] = useState(false);
  
  const [animalSelecionado, setAnimalSelecionado] = useState(null);
  const [vacinaParaEditar, setVacinaParaEditar] = useState(null);
  const [idAnimalEditando, setIdAnimalEditando] = useState(null);
  const [selecionados, setSelecionados] = useState([]);

  const [nome, setNome] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [especie, setEspecie] = useState('Bovino');
  const [nomeVacina, setNomeVacina] = useState('');
  const [validadeDias, setValidadeDias] = useState('');
  const [novaDataEditada, setNovaDataEditada] = useState('');

  const LISTA_ESPECIES = ['Bovino', 'Equino', 'Suíno', 'Ave'];

  useEffect(() => { carregarDados(); }, []);
  useEffect(() => { salvarDados(); }, [animais]);

  const salvarDados = async () => {
    try { await AsyncStorage.setItem('@bioforge_animais', JSON.stringify(animais)); } catch (e) {}
  };

  const carregarDados = async () => {
    const res = await AsyncStorage.getItem('@bioforge_animais');
    if (res) setAnimais(JSON.parse(res));
  };

  const mascaraData = (texto) => {
    let v = texto.replace(/\D/g, '');
    if (v.length > 2) v = v.replace(/^(\d{2})(\d)/, '$1/$2');
    if (v.length > 5) v = v.replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3');
    setNascimento(v.slice(0, 10));
  };

  const calcularStatusGeral = (historico) => {
    if (!historico || historico.length === 0) return { msg: "Sem dados", cor: "#757575", detalhe: "-" };

    const vacinasUnicas = {};
    historico.forEach(h => {
      if (h.vacina === 'Nascimento' || h.vacina.includes('Cadastro')) return; 
      const nomeNormalizado = h.vacina.trim().toUpperCase();
      if (!vacinasUnicas[nomeNormalizado]) vacinasUnicas[nomeNormalizado] = h;
    });

    const vacinasValidas = Object.values(vacinasUnicas);
    if (vacinasValidas.length === 0) return { msg: "Sem vacinas", cor: "#9E9E9E", detalhe: "Apenas nascimento" };

    let menorDiasRestantes = Infinity;
    let vacinaMaisProxima = "";

    vacinasValidas.forEach(v => {
      const dataAplicacao = parseISO(v.data);
      const diasDeValidade = parseInt(v.validadeDias) || 180;
      const dataVencimento = addDays(dataAplicacao, diasDeValidade);
      const diasRestantes = differenceInDays(dataVencimento, new Date());

      if (diasRestantes < menorDiasRestantes) {
        menorDiasRestantes = diasRestantes;
        vacinaMaisProxima = v.vacina;
      }
    });

    if (menorDiasRestantes === Infinity) return { msg: "Sem dados", cor: "#757575", detalhe: "" };
    if (menorDiasRestantes < 0) return { msg: "Atrasado", cor: "#D32F2F", detalhe: `${vacinaMaisProxima} vencida!` };
    if (menorDiasRestantes <= 15) return { msg: "Urgente", cor: "#FBC02D", detalhe: `${vacinaMaisProxima} em ${menorDiasRestantes}d` };
    
    return { msg: "Em dia", cor: "#388E3C", detalhe: `Próx: ${vacinaMaisProxima} (${menorDiasRestantes}d)` };
  };

  const getIconeEspecie = (tipo) => {
    if (tipo === 'Equino') return '🐎';
    if (tipo === 'Suíno') return '🐖';
    if (tipo === 'Ave') return '🐔';
    return '🐄'; 
  };

  const abrirGrupo = (tipo) => { setEspecieSelecionada(tipo); setBusca(''); setTelaAtual('GRUPO'); };
  const voltarHome = () => { setTelaAtual('HOME'); setBusca(''); setSelecionados([]); };
  const iniciarVacinaMassa = () => { setBusca(''); setSelecionados([]); setTelaAtual('MASSA'); };

  const abrirModalNovo = () => {
    setIdAnimalEditando(null); setNome(''); setNascimento(''); 
    setEspecie(telaAtual === 'GRUPO' ? especieSelecionada : 'Bovino');
    setModalCadastro(true);
  };

  const abrirModalEdicao = (animal) => {
    setIdAnimalEditando(animal.id); setNome(animal.nome); setNascimento(animal.nascimento); setEspecie(animal.especie || 'Bovino');
    setModalCadastro(true);
  };

  const salvarAnimal = () => {
    if (!nome || nascimento.length < 10) return Alert.alert("Erro", "Preencha o nome e a data completa.");
    const partesNasc = nascimento.split('/');
    const dataNascObjeto = new Date(partesNasc[2], partesNasc[1] - 1, partesNasc[0]);
    if (!isValid(dataNascObjeto)) return Alert.alert("Erro", "Data inválida.");

    if (idAnimalEditando) {
      const listaAtualizada = animais.map(a => a.id === idAnimalEditando ? { ...a, nome, nascimento, especie } : a);
      setAnimais(listaAtualizada);
    } else {
      const novo = { 
        id: Math.random().toString(), nome, nascimento, especie,
        historico: [{ id: Math.random().toString(), vacina: 'Nascimento', data: dataNascObjeto.toISOString(), validadeDias: 9999 }] 
      };
      setAnimais([novo, ...animais]);
    }
    setModalCadastro(false);
  };

  const deletarAnimal = (id) => {
    Alert.alert("Excluir", "Apagar animal e histórico?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: () => setAnimais(animais.filter(a => a.id !== id)) }
    ]);
  };

  const deletarDoseIndividual = (idAnimal, idDose) => {
    Alert.alert("Excluir Dose", "Deseja apagar este registro?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Excluir", style: "destructive", onPress: () => {
        const novaLista = animais.map(a => {
          if (a.id === idAnimal) return { ...a, historico: a.historico.filter(h => h.id !== idDose) };
          return a;
        });
        setAnimais(novaLista);
        setAnimalSelecionado(novaLista.find(x => x.id === idAnimal));
      }}
    ]);
  };

  const animaisMassaVisiveis = animais.filter(a => a.nome.toLowerCase().includes(busca.toLowerCase()));
  const selecionarTodos = () => {
    if (selecionados.length === animaisMassaVisiveis.length) setSelecionados([]); 
    else setSelecionados(animaisMassaVisiveis.map(a => a.id));
  };

  const aplicarVacinaMassa = () => {
    if (!nomeVacina || !validadeDias) return Alert.alert("Erro", "Preencha a vacina e a validade.");
    const dataAtual = new Date().toISOString();
    const dias = parseInt(validadeDias);
    const vacinaLimpa = nomeVacina.trim();

    const novaLista = animais.map(a => {
      if (selecionados.includes(a.id)) {
        const novaDose = { id: Math.random().toString(), vacina: vacinaLimpa, data: dataAtual, validadeDias: dias };
        return { ...a, historico: [novaDose, ...a.historico] };
      }
      return a;
    });

    setAnimais(novaLista); setModalVacinaMassa(false); voltarHome();
    setNomeVacina(''); setValidadeDias('');
    Alert.alert("Sucesso", "Animais vacinados!");
  };

  const salvarNovaData = () => {
    const partes = novaDataEditada.split('/');
    const dataObjeto = new Date(partes[2], partes[1] - 1, partes[0]);
    if (!isValid(dataObjeto)) return Alert.alert("Erro", "Data inválida.");
    const novaLista = animais.map(a => {
      if (a.id === animalSelecionado.id) {
        const novoHist = a.historico.map(h => h.id === vacinaParaEditar.id ? { ...h, data: dataObjeto.toISOString() } : h);
        novoHist.sort((a, b) => new Date(b.data) - new Date(a.data));
        return { ...a, historico: novoHist };
      }
      return a;
    });
    setAnimais(novaLista);
    setAnimalSelecionado(novaLista.find(a => a.id === animalSelecionado.id));
    setModalEdicaoData(false);
  };

  const renderHome = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>BioForge</Text>
          <TouchableOpacity onPress={onLogout}><Text style={{color: 'red', fontSize: 16, marginTop: 5}}>Sair do Sistema</Text></TouchableOpacity>
        </View>
      </View>
      <View style={styles.botoesAcaoHome}>
        <TouchableOpacity style={styles.btnAcaoPrincipal} onPress={abrirModalNovo}><Text style={styles.btnAcaoTxt}>+ Novo Animal</Text></TouchableOpacity>
        <TouchableOpacity style={styles.btnAcaoSecundario} onPress={iniciarVacinaMassa}><Text style={styles.btnAcaoSecundarioTxt}>💉 Vacinação Múltipla</Text></TouchableOpacity>
      </View>
      <Text style={styles.sectionTitle}>Tipos de Criação</Text>
      <View style={styles.gridCategorias}>
        {LISTA_ESPECIES.map(tipo => {
          const qtd = animais.filter(a => a.especie === tipo).length;
          return (
            <TouchableOpacity key={tipo} style={styles.cardCategoria} onPress={() => abrirGrupo(tipo)}>
              <Text style={styles.iconeCategoria}>{getIconeEspecie(tipo)}</Text>
              <Text style={styles.nomeCategoria}>{tipo}s</Text>
              <View style={styles.badgeQtd}><Text style={styles.badgeQtdTxt}>{qtd} cabeças</Text></View>
            </TouchableOpacity>
          );
        })}
      </View>
      
      {/* ASSINATURA DO DESENVOLVEDOR */}
      <Text style={styles.assinatura}>Desenvolvido por Wandrey Rodrigues Ferreira 62-992480640</Text>
      
    </ScrollView>
  );

  const renderGrupo = () => {
    const animaisGrupo = animais.filter(a => a.especie === especieSelecionada && a.nome.toLowerCase().includes(busca.toLowerCase()));
    return (
      <View style={{flex: 1}}>
        <View style={styles.headerSimples}>
          <TouchableOpacity onPress={voltarHome} style={styles.btnVoltar}>
            <Text style={styles.btnVoltarTxt}>⬅ Voltar</Text>
          </TouchableOpacity>
          <Text style={styles.titleGrupo}>{getIconeEspecie(especieSelecionada)} {especieSelecionada}s</Text>
          <View style={{width: 80}} />
        </View>
        <TextInput style={styles.searchBar} placeholder="🔍 Buscar no grupo..." value={busca} onChangeText={setBusca} />
        <FlatList
          data={animaisGrupo}
          keyExtractor={item => item.id}
          renderItem={({ item }) => {
            const status = calcularStatusGeral(item.historico);
            return (
              <View style={styles.cardContainer}>
                <TouchableOpacity style={styles.card} onPress={() => { setAnimalSelecionado(item); setModalDetalhes(true); }}>
                  <View style={{flex: 1}}>
                    <Text style={styles.animalNome}>{item.nome}</Text>
                    <View style={{flexDirection: 'row', gap: 8, marginTop: 8}}>
                      <View style={[styles.badge, {backgroundColor: status.cor}]}><Text style={styles.badgeText}>{status.msg}</Text></View>
                      <Text style={{fontSize: 14, color: '#666', marginTop: 2}}>{status.detalhe}</Text>
                    </View>
                  </View>
                  <Text style={{color: '#CCC', fontSize: 24}}>➔</Text>
                </TouchableOpacity>
                <View style={styles.acoesCard}>
                  <TouchableOpacity onPress={() => abrirModalEdicao(item)} style={{marginBottom: 20}}><Text style={{fontSize: 22}}>✏️</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => deletarAnimal(item.id)}><Text style={{fontSize: 22}}>🗑️</Text></TouchableOpacity>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 20, color: '#999', fontSize: 18}}>Nenhum animal cadastrado.</Text>}
        />
        <TouchableOpacity style={[styles.btnAcaoPrincipal, {marginTop: 10, marginBottom: 60}]} onPress={abrirModalNovo}>
          <Text style={styles.btnAcaoTxt}>+ Adicionar {especieSelecionada}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderMassa = () => (
    <View style={{flex: 1}}>
      <View style={styles.headerSimples}>
        <TouchableOpacity onPress={voltarHome} style={styles.btnVoltar}>
          <Text style={styles.btnVoltarTxt}>⬅ Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.titleGrupo}>Selecionar Animais</Text>
        <View style={{width: 80}} />
      </View>
      <View style={styles.linhaBotoesSelecao}>
        <TouchableOpacity style={styles.btnPequeno} onPress={selecionarTodos}>
          <Text style={{fontWeight: 'bold', color: '#333', fontSize: 16}}>{selecionados.length === animaisMassaVisiveis.length && animaisMassaVisiveis.length > 0 ? "Desmarcar" : "☑️ Todos"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btnPequeno, { backgroundColor: '#1B5E20', flex: 2, marginLeft: 10 }]} onPress={() => {
            if(selecionados.length === 0) return Alert.alert("Ops", "Selecione ao menos um animal.");
            setModalVacinaMassa(true);
        }}><Text style={{color: '#FFF', fontWeight: 'bold', fontSize: 16}}>💉 Vacinar ({selecionados.length})</Text></TouchableOpacity>
      </View>
      <TextInput style={[styles.searchBar, {marginTop: 15}]} placeholder="🔍 Filtrar lista..." value={busca} onChangeText={setBusca} />
      <FlatList
        data={animaisMassaVisiveis}
        keyExtractor={item => item.id}
        renderItem={({ item }) => {
          const estaSelecionado = selecionados.includes(item.id);
          return (
            <TouchableOpacity style={[styles.card, estaSelecionado && { borderColor: '#1B5E20', borderWidth: 2, backgroundColor: '#E8F5E9' }]} onPress={() => {
                if (estaSelecionado) setSelecionados(selecionados.filter(id => id !== item.id));
                else setSelecionados([...selecionados, item.id]);
              }}>
              <Text style={{fontSize: 30, marginRight: 15}}>{getIconeEspecie(item.especie)}</Text>
              <View style={{flex: 1}}><Text style={styles.animalNome}>{item.nome}</Text></View>
              <Text style={{fontSize: 26}}>{estaSelecionado ? '✅' : '⭕'}</Text>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {telaAtual === 'HOME' && renderHome()}
      {telaAtual === 'GRUPO' && renderGrupo()}
      {telaAtual === 'MASSA' && renderMassa()}

      <Modal visible={modalDetalhes} animationType="slide">
        <View style={styles.modalContent}>
          {animalSelecionado && (
            <>
              <Modal visible={modalEdicaoData} transparent animationType="fade">
                  <View style={styles.centeredView}>
                      <View style={styles.modalAlerta}>
                          <Text style={styles.sectionTitle}>Editar Data</Text>
                          <TextInput style={styles.input} value={novaDataEditada} onChangeText={setNovaDataEditada} keyboardType="numeric" />
                          <View style={{flexDirection: 'row', gap: 10}}>
                              <TouchableOpacity style={[styles.btnSecundario, {flex: 1}]} onPress={() => setModalEdicaoData(false)}>
                                <Text style={styles.btnSecundarioTxt}>Sair</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={[styles.btn, {backgroundColor: '#1B5E20', flex: 1}]} onPress={salvarNovaData}>
                                <Text style={styles.btnText}>Salvar</Text>
                              </TouchableOpacity>
                          </View>
                      </View>
                  </View>
              </Modal>

              <Text style={styles.modalTitle}>{getIconeEspecie(animalSelecionado.especie)} {animalSelecionado.nome}</Text>
              
              <View style={{backgroundColor: '#F5F5F5', padding: 15, borderRadius: 10, marginBottom: 20}}>
                <Text style={styles.sectionTitle}>Registrar Dose Individual</Text>
                <TextInput style={styles.input} placeholder="Ex: Vermífugo..." value={nomeVacina} onChangeText={setNomeVacina} />
                <TextInput style={styles.input} placeholder="Validade (em dias)" value={validadeDias} onChangeText={setValidadeDias} keyboardType="numeric" />
                <TouchableOpacity style={[styles.btn, {backgroundColor: '#1B5E20'}]} onPress={() => {
                    if (!nomeVacina || !validadeDias) return Alert.alert("Erro", "Preencha o nome e os dias.");
                    const novaDose = { id: Math.random().toString(), vacina: nomeVacina.trim(), data: new Date().toISOString(), validadeDias: parseInt(validadeDias) };
                    const novaLista = animais.map(a => a.id === animalSelecionado.id ? { ...a, historico: [novaDose, ...a.historico] } : a);
                    setAnimais(novaLista);
                    setAnimalSelecionado(novaLista.find(x => x.id === animalSelecionado.id));
                    setNomeVacina(''); setValidadeDias(''); Keyboard.dismiss();
                }}><Text style={styles.btnText}>Confirmar Dose</Text></TouchableOpacity>
              </View>

              <Text style={styles.sectionTitle}>Histórico do Animal</Text>
              <ScrollView>
                {animalSelecionado.historico.map(h => (
                  <View key={h.id} style={styles.histItem}>
                    <TouchableOpacity style={{flex: 1}} onPress={() => { setVacinaParaEditar(h); setNovaDataEditada(format(parseISO(h.data), 'dd/MM/yyyy')); setModalEdicaoData(true); }}>
                      <Text style={{fontWeight: 'bold', color: '#333', fontSize: 18}}>
                        {h.vacina} 
                        {h.vacina !== 'Nascimento' && !h.vacina.includes('Cadastro') && <Text style={{fontSize: 14, color: '#666', fontWeight: 'normal'}}> ({h.validadeDias} d)</Text>}
                      </Text>
                      <Text style={{fontSize: 16, color: '#1B5E20', marginTop: 4}}>{format(parseISO(h.data), 'dd/MM/yyyy')} ✏️</Text>
                    </TouchableOpacity>
                    {h.vacina !== 'Nascimento' && (
                      <TouchableOpacity onPress={() => deletarDoseIndividual(animalSelecionado.id, h.id)} style={{justifyContent: 'center', paddingLeft: 15}}>
                        <Text style={{fontSize: 24}}>🗑️</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </ScrollView>
              <TouchableOpacity style={[styles.btnSecundario, {marginTop: 10, marginBottom: 20}]} onPress={() => setModalDetalhes(false)}>
                <Text style={styles.btnSecundarioTxt}>Voltar</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </Modal>

      <Modal visible={modalVacinaMassa} transparent animationType="slide">
        <View style={styles.centeredView}>
          <View style={styles.modalAlerta}>
            <Text style={styles.sectionTitle}>Vacinar {selecionados.length} Animais</Text>
            <TextInput style={styles.input} placeholder="Ex: Aftosa..." value={nomeVacina} onChangeText={setNomeVacina} />
            <TextInput style={styles.input} placeholder="Validade (em dias)" value={validadeDias} onChangeText={setValidadeDias} keyboardType="numeric" />
            <View style={{flexDirection: 'row', gap: 10, marginTop: 10}}>
              <TouchableOpacity style={[styles.btnSecundario, {flex: 1}]} onPress={() => setModalVacinaMassa(false)}>
                <Text style={styles.btnSecundarioTxt}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, {backgroundColor: '#1B5E20', flex: 1}]} onPress={aplicarVacinaMassa}>
                <Text style={styles.btnText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={modalCadastro} animationType="fade">
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{idAnimalEditando ? "Editar Cadastro" : "Novo Cadastro"}</Text>
          <Text style={{fontWeight: 'bold', marginBottom: 8, color: '#444', fontSize: 18}}>Espécie:</Text>
          <View style={styles.especieGrid}>
            {LISTA_ESPECIES.map(tipo => (
              <TouchableOpacity key={tipo} style={[styles.especieBtn, especie === tipo && styles.especieBtnAtivo]} onPress={() => setEspecie(tipo)}>
                <Text style={[styles.especieText, especie === tipo && {color: '#FFF'}]}>{getIconeEspecie(tipo)} {tipo}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput style={styles.input} placeholder="Nome / Identificação" value={nome} onChangeText={setNome} />
          <TextInput style={styles.input} placeholder="Nasc. (DD/MM/AAAA)" value={nascimento} onChangeText={mascaraData} keyboardType="numeric" maxLength={10} />
          <TouchableOpacity style={[styles.btn, {backgroundColor: '#1B5E20'}]} onPress={salvarAnimal}>
            <Text style={styles.btnText}>Salvar Dados</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnSecundario, {marginTop: 10, marginBottom: 20}]} onPress={() => setModalCadastro(false)}>
            <Text style={styles.btnSecundarioTxt}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F2F5', paddingTop: 60, paddingHorizontal: 20, paddingBottom: 25 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  title: { fontSize: 34, fontWeight: 'bold', color: '#1B5E20' },
  botoesAcaoHome: { flexDirection: 'column', gap: 12, marginBottom: 30 },
  btnAcaoPrincipal: { backgroundColor: '#1B5E20', padding: 18, borderRadius: 12, alignItems: 'center', elevation: 2 },
  btnAcaoSecundario: { backgroundColor: '#E8F5E9', padding: 18, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#1B5E20', borderStyle: 'dashed' },
  btnAcaoTxt: { color: '#FFF', fontWeight: 'bold', fontSize: 20 },
  btnAcaoSecundarioTxt: { color: '#1B5E20', fontWeight: 'bold', fontSize: 20 },
  gridCategorias: { flexDirection: 'column', gap: 15 },
  cardCategoria: { backgroundColor: '#FFF', padding: 22, borderRadius: 15, flexDirection: 'row', alignItems: 'center', elevation: 2 },
  iconeCategoria: { fontSize: 40, marginRight: 18 },
  nomeCategoria: { fontSize: 24, fontWeight: 'bold', color: '#333', flex: 1 },
  badgeQtd: { backgroundColor: '#F0F2F5', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  badgeQtdTxt: { color: '#555', fontWeight: 'bold', fontSize: 14 },
  
  // ESTILO DA ASSINATURA
  assinatura: { textAlign: 'center', color: '#999', fontSize: 14, marginTop: 40, marginBottom: 10 },

  headerSimples: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  btnVoltar: { padding: 12, backgroundColor: '#E8F5E9', borderRadius: 8, elevation: 1, borderWidth: 1, borderColor: '#1B5E20', borderStyle: 'dashed' },
  btnVoltarTxt: { color: '#1B5E20', fontWeight: 'bold', fontSize: 16 },
  titleGrupo: { fontSize: 26, fontWeight: 'bold', color: '#1B5E20' },
  searchBar: { backgroundColor: '#FFF', padding: 16, borderRadius: 10, marginBottom: 15, elevation: 2, fontSize: 18 },
  linhaBotoesSelecao: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  btnPequeno: { backgroundColor: '#FFF', padding: 16, borderRadius: 10, alignItems: 'center', justifyContent: 'center', elevation: 1 },
  cardContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  card: { flex: 1, backgroundColor: '#FFF', padding: 18, borderRadius: 15, flexDirection: 'row', alignItems: 'center', elevation: 1, marginBottom: 10 },
  acoesCard: { paddingLeft: 18, justifyContent: 'center', paddingBottom: 10 },
  animalNome: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  badge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 6 },
  badgeText: { color: '#FFF', fontSize: 12, fontWeight: 'bold', textTransform: 'uppercase' },
  modalContent: { flex: 1, padding: 25, backgroundColor: '#FFF', paddingTop: 50, paddingBottom: 30 },
  modalTitle: { fontSize: 28, fontWeight: 'bold', color: '#1B5E20', marginBottom: 25, textAlign: 'center' },
  input: { backgroundColor: '#F0F2F5', padding: 18, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#DDD', fontSize: 18 },
  btn: { padding: 18, borderRadius: 10, alignItems: 'center' },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 18 },
  btnSecundario: { padding: 18, borderRadius: 10, alignItems: 'center', backgroundColor: '#E8F5E9', borderWidth: 1, borderColor: '#1B5E20', borderStyle: 'dashed' },
  btnSecundarioTxt: { color: '#1B5E20', fontWeight: 'bold', fontSize: 18 },
  histItem: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#EEE', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  centeredView: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' },
  modalAlerta: { width: '90%', backgroundColor: 'white', borderRadius: 20, padding: 25 },
  sectionTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 18, color: '#444' },
  especieGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
  especieBtn: { width: '48%', backgroundColor: '#E0E0E0', padding: 16, borderRadius: 10, marginBottom: 12, alignItems: 'center' },
  especieBtnAtivo: { backgroundColor: '#1B5E20' },
  especieText: { fontWeight: 'bold', color: '#555', fontSize: 18 }
});