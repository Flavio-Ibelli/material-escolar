const API = 'https://akvqflmeoxqodaoqxkib.supabase.co/functions/v1/ler-lista';
const GUARDA = 'material-escolar-v1';
const CATEGORIAS = ['Uso diário', 'Arte', 'Livros', 'Higiene', 'Uniforme', 'Outros'];
const CORES = [['Azul escuro', '#1F4E79', '#fff'], ['Azul médio', '#2F6C9F', '#fff'], ['Azul claro', '#A9C8E2', '#1B2B3A'], ['Bege', '#DCC79F', '#1B2B3A'], ['Marrom', '#7A5F3A', '#fff']];

/* ---------- dados ---------- */
const vazio = () => ({ criancas: [], itens: [], precos: {}, avisos: {}, codigo: '', rascunho: null });
let D = vazio();
try { D = { ...D, ...JSON.parse(localStorage.getItem(GUARDA) || '{}') }; } catch { /* começa do zero */ }
function salva() {
  try { localStorage.setItem(GUARDA, JSON.stringify(D)); }
  catch { avisa('Não consegui salvar: o armazenamento do aparelho está cheio ou bloqueado.'); }
}
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const chave = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const reais = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const paraCampo = (n) => n == null ? '' : n.toFixed(2).replace('.', ',');
function numero(t) {
  t = String(t).replace(/[^0-9.,]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(t);
  return n > 0 && n < 100000 ? Math.round(n * 100) / 100 : null;
}
const inteiro = (t) => Math.min(999, Math.max(1, parseInt(t, 10) || 1));
const hoje = () => new Date().toISOString();
const doFilho = (c) => D.itens.filter((i) => i.crianca === c);

function guardaPreco(nome, loja, valor) {
  const k = chave(nome); if (!k || !valor) return;
  loja = loja.trim() || 'Sem loja';
  const igual = lojas().find((l) => chave(l) === chave(loja));
  (D.precos[k] ||= []).push({ id: id(), loja: igual || loja, valor, data: hoje() });
}
// Para cada loja vale o preço mais recente.
function atuais(nome) {
  const m = new Map();
  for (const p of [...(D.precos[chave(nome)] || [])].sort((a, b) => a.data < b.data ? -1 : 1)) m.set(p.loja, p);
  return [...m.values()].sort((a, b) => a.valor - b.valor);
}
const lojas = () => [...new Set(Object.values(D.precos).flat().map((p) => p.loja))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

/* ---------- tela ---------- */
const $ = (s) => document.querySelector(s);
function h(tag, attrs, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'estilo') Object.assign(e.style, v);
    else if (k in e && ['value', 'checked', 'disabled', 'selected'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.flat(Infinity).filter((f) => f != null && f !== false).map((f) => f instanceof Node ? f : String(f)));
  return e;
}
const DES = {
  volta: 'M15 5l-7 7 7 7', segue: 'M9 5l7 7-7 7', fecha: 'M6 6l12 12M18 6L6 18',
  lupa: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5L20 20',
  ajuste: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5', edita: 'M4 20l4-1L19 8l-3-3L5 16z',
};
function icone(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', DES[n]); s.append(p); return s;
}
function desenhoFolha() {
  const t = document.createElement('template');
  t.innerHTML = '<svg aria-hidden="true" width="84" height="95" viewBox="0 0 92 104" fill="none"><rect x="18" y="12" width="56" height="80" rx="4" fill="#FBF7EF"/><path d="M34 26h30M34 40h30M34 54h30M34 68h22" stroke="#8FB3D1" stroke-width="4" stroke-linecap="round"/><path d="M25 26l2 2 3-4M25 40l2 2 3-4" stroke="#1F4E79" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20V6a4 4 0 0 1 4-4h14M70 2h14a4 4 0 0 1 4 4v14M88 84v14a4 4 0 0 1-4 4H70M22 102H8a4 4 0 0 1-4-4V84" stroke="#E3D3B8" stroke-width="4" stroke-linecap="round"/></svg>';
  return t.content;
}
let tempo;
function avisa(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('vis'); clearTimeout(tempo); tempo = setTimeout(() => a.classList.remove('vis'), 4500); }
const vai = (r) => { if (location.hash === r) mostra(); else location.hash = r; };
const topo = (titulo, volta = '#/') => h('div', { class: 'topo' }, h('a', { class: 'icone volta', href: volta, 'aria-label': 'Voltar' }, icone('volta')), h('h1', { class: 'cresce' }, titulo));
const bola = (c, extra = {}) => { const k = CORES[c.cor] || CORES[0]; return h(extra.onclick ? 'button' : 'span', { class: 'bola', estilo: { background: k[1], color: k[2] }, 'aria-hidden': extra.onclick ? null : 'true', ...extra }, (c.nome[0] || '?').toUpperCase()); };
const barra = (p) => h('div', { class: 'barra', 'aria-hidden': 'true' }, h('i', { estilo: { width: p + '%' } }));
const progresso = (c) => { const t = doFilho(c.id), f = t.filter((i) => i.ok).length; return { t: t.length, f, p: t.length ? 100 * f / t.length : 0, texto: t.length ? `${f} de ${t.length} comprados` : 'Ainda sem lista' }; };

let aberto = null;      // item com painel de preços aberto
let filtro = 'todos', soFalta = true;
let busca = '', buscaDe = null; // texto da busca e a criança a que ele pertence
let verFalta = true, verComprados = true;

function mostra() {
  const [, nome = '', arg] = location.hash.split('/');
  const foco = document.activeElement?.id;
  const app = $('#app');
  app.replaceChildren(...[(TELAS[nome] || TELAS[''])(arg)].flat(Infinity).filter(Boolean));
  filtraLista();
  if (foco) document.getElementById(foco)?.focus({ preventScroll: true });
}
const muda = () => { salva(); mostra(); };

const TELAS = {
  '': () => [
    h('div', { class: 'topo' }, h('h1', { class: 'cresce' }, 'Material escolar'), h('a', { class: 'icone', href: '#/ajustes', 'aria-label': 'Ajustes' }, icone('ajuste'))),
    h('section', { class: 'ler' },
      h('div', { class: 'linha' }, desenhoFolha(), h('div', { class: 'cresce' }, h('h2', {}, 'Ler uma lista nova'), h('p', {}, 'Foto, imagem ou PDF da escola vira checklist.'))),
      h('div', { class: 'dois' }, h('button', { class: 'btn', onclick: () => escolhe('#arq-foto') }, 'Tirar foto'), h('button', { class: 'btn vazado', onclick: () => escolhe('#arq-doc') }, 'Imagem ou PDF'))),
    D.rascunho && h('a', { class: 'atalho', href: '#/conferir' }, h('div', { class: 'cresce' }, h('h2', {}, 'Continuar conferindo'), h('p', { class: 'suave' }, 'Há uma lista lida que ainda não foi salva.')), icone('segue')),
    h('section', { class: 'pilha' }, h('h2', {}, 'Crianças'),
      D.criancas.map((c) => { const p = progresso(c); return h('a', { class: 'cartao crianca', href: '#/lista/' + c.id }, bola(c), h('div', { class: 'cresce pilha', estilo: { gap: '5px' } }, h('strong', {}, c.nome), h('span', { class: 'suave' }, [c.escola, p.texto].filter(Boolean).join(', ')), barra(p.p))); }),
      !D.criancas.length && h('p', { class: 'suave' }, 'Cadastre uma criança para guardar a lista dela.'),
      h('a', { class: 'nova', href: '#/crianca' }, 'Adicionar criança')),
    D.itens.length > 0 && h('a', { class: 'atalho', href: '#/comparar' }, h('div', { class: 'cresce' }, h('h2', {}, 'Comparar preços'), h('p', { class: 'suave' }, 'Uma criança ou todas juntas')), icone('segue')),
  ],

  crianca: (cid) => {
    const c = D.criancas.find((x) => x.id === cid);
    const f = { nome: c?.nome || '', escola: c?.escola || '', serie: c?.serie || '', cor: c?.cor ?? D.criancas.length % CORES.length };
    const campo = (k, rotulo, dica) => h('label', { class: 'campo' }, rotulo, h('input', { class: 'ent', id: 'c-' + k, value: f[k], maxlength: 60, placeholder: dica, autocomplete: 'off', oninput: (e) => { f[k] = e.target.value; } }));
    const cores = h('div', { class: 'cores' });
    const pinta = () => cores.replaceChildren(...CORES.map((k, i) => h('button', { class: 'cor', type: 'button', id: 'cor-' + i, 'aria-label': k[0], 'aria-pressed': String(i === f.cor), estilo: { background: k[1] }, onclick: () => { f.cor = i; pinta(); document.getElementById('cor-' + i).focus(); } })));
    pinta();
    return [topo(c ? 'Editar criança' : 'Nova criança', c ? '#/lista/' + c.id : D.rascunho ? '#/conferir' : '#/'),
      campo('nome', 'Nome ou apelido', 'Como você chama'), campo('escola', 'Escola (opcional)'), campo('serie', 'Série (opcional)'),
      h('div', { class: 'pilha' }, h('span', { class: 'campo' }, 'Cor na lista'), cores),
      h('p', { class: 'suave' }, 'O cadastro fica só neste aparelho e não é enviado na leitura da lista.'),
      h('button', { class: 'btn', onclick: () => {
        f.nome = f.nome.trim(); if (!f.nome) { avisa('Escreva o nome ou apelido.'); $('#c-nome').focus(); return; }
        if (c) Object.assign(c, f); else { const n = { id: id(), ...f }; D.criancas.push(n); if (D.rascunho) D.rascunho.crianca = n.id; }
        salva(); vai(c ? '#/lista/' + c.id : D.rascunho ? '#/conferir' : '#/');
      } }, 'Salvar'),
      c && h('button', { class: 'btn perigo', onclick: () => confirma(`Apagar ${c.nome} e a lista?`, 'Os preços salvos continuam guardados.', 'Apagar', () => {
        D.criancas = D.criancas.filter((x) => x !== c); D.itens = D.itens.filter((i) => i.crianca !== c.id); delete D.avisos[c.id]; salva(); vai('#/');
      }) }, 'Apagar criança')];
  },

  conferir: () => {
    const r = D.rascunho; if (!r) return TELAS['']();
    if (!D.criancas.some((c) => c.id === r.crianca)) r.crianca = D.criancas.length === 1 ? D.criancas[0].id : null;
    const linha = (i, comValor) => {
      const el = h('div', { class: 'revisa' + (comValor ? ' valor' : '') + (i.fora ? ' fora' : '') },
        h('input', { type: 'checkbox', class: 'inclui', checked: !i.fora, 'aria-label': 'Incluir ' + i.nome, onchange: (e) => { i.fora = !e.target.checked; el.classList.toggle('fora', i.fora); conta(); salva(); } }),
        h('input', { class: 'ent curta', value: i.nome, 'aria-label': 'Nome do item', onchange: (e) => { i.nome = e.target.value; salva(); } }),
        h('input', { class: 'ent curta num', type: 'number', min: 1, max: 999, inputmode: 'numeric', value: i.quantidade, 'aria-label': 'Quantidade', onchange: (e) => { i.quantidade = e.target.value = inteiro(e.target.value); salva(); } }),
        comValor && h('input', { class: 'ent curta num', inputmode: 'decimal', placeholder: 'R$', value: paraCampo(i.preco), 'aria-label': 'Preço em reais', onchange: (e) => { i.preco = numero(e.target.value); e.target.value = paraCampo(i.preco); salva(); } }));
      return el;
    };
    const mao = r.itens.filter((i) => i.manuscrito || i.preco != null), resto = r.itens.filter((i) => !mao.includes(i));
    const botao = h('button', { class: 'btn', onclick: () => criaLista(r) });
    const conta = () => { const n = r.itens.filter((i) => !i.fora).length; botao.textContent = `Salvar ${n} ${n === 1 ? 'item' : 'itens'}`; botao.disabled = !n; };
    conta();
    return [topo(`${r.itens.length} ${r.itens.length === 1 ? 'item encontrado' : 'itens encontrados'}`),
      h('section', { class: 'pilha' }, h('h2', {}, 'De quem é esta lista?'), h('div', { class: 'fichas' },
        D.criancas.map((c) => h('button', { class: 'ficha', id: 'f-' + c.id, 'aria-pressed': String(c.id === r.crianca), onclick: () => { r.crianca = c.id; muda(); } }, c.nome)),
        h('a', { class: 'ficha tracejada', href: '#/crianca' }, 'Nova criança')),
        r.crianca && doFilho(r.crianca).length > 0 && h('p', { class: 'suave' }, 'Esta criança já tem lista. Só os itens novos serão acrescentados.')),
      !r.itens.length && h('p', {}, 'Não encontrei itens de material. Tente outra foto, com a folha inteira e boa luz.'),
      mao.length > 0 && h('section', { class: 'pilha' }, h('h2', {}, 'Escrito à mão ou com preço'), h('p', { class: 'suave' }, 'Confira com mais atenção.'), h('div', { class: 'bloco azulado' }, mao.map((i) => linha(i, true)))),
      CATEGORIAS.map((cat) => { const l = resto.filter((i) => i.categoria === cat); return l.length > 0 && h('section', { class: 'pilha' }, h('h2', {}, cat), h('div', { class: 'bloco' }, l.map((i) => linha(i)))); }),
      r.orientacoes.length > 0 && h('section', { class: 'areia pilha' }, h('h2', {}, 'Orientações, fora das compras'), r.orientacoes.map((o, n) => h('div', { class: 'linha' }, h('span', { class: 'cresce', estilo: { fontSize: '14px' } }, o),
        h('button', { class: 'btn vazado menor', 'aria-label': 'Transformar em item: ' + o, onclick: () => { r.orientacoes.splice(n, 1); r.itens.push({ nome: o, quantidade: 1, categoria: 'Outros', manuscrito: false, preco: null }); muda(); } }, 'Virar item')))),
      botao,
      h('button', { class: 'btn perigo', onclick: () => confirma('Descartar esta leitura?', 'Será preciso ler o arquivo de novo.', 'Descartar', () => { D.rascunho = null; salva(); vai('#/'); }) }, 'Descartar')];
  },

  lista: (cid) => {
    const c = D.criancas.find((x) => x.id === cid); if (!c) return TELAS['']();
    if (buscaDe !== cid) { busca = ''; buscaDe = cid; }
    const itens = doFilho(cid), p = progresso(c);
    const total = itens.reduce((t, i) => t + (atuais(i.nome)[0]?.valor || 0) * i.quantidade, 0);
    return [
      h('div', { class: 'faixa' }, h('div', { class: 'topo' }, h('a', { class: 'icone volta', href: '#/', 'aria-label': 'Voltar' }, icone('volta')), h('h1', { class: 'cresce' }, 'Lista de ' + c.nome), h('a', { class: 'icone', href: '#/crianca/' + cid, 'aria-label': 'Editar criança' }, icone('edita'))),
        D.criancas.length > 1 && h('div', { class: 'linha', estilo: { flexWrap: 'wrap' } }, D.criancas.map((x) => bola(x, { onclick: () => { aberto = null; vai('#/lista/' + x.id); }, 'aria-label': 'Ver lista de ' + x.nome, 'aria-pressed': String(x === c) }))),
        h('span', { class: 'suave' }, p.texto), barra(p.p)),
      itens.length > 0 && campoBusca(p),
      CATEGORIAS.map((cat) => { const l = itens.filter((i) => i.categoria === cat); return l.length > 0 && h('section', { class: 'pilha grupo' }, h('h2', {}, cat), h('div', { class: 'bloco' }, l.map(linhaItem))); }),
      h('p', { id: 'busca-vazia', hidden: true }),
      formNovo(cid),
      (D.avisos[cid] || []).length > 0 && h('section', { class: 'areia pilha' }, h('h2', {}, 'Orientações da escola'), D.avisos[cid].map((a) => h('p', { estilo: { fontSize: '14px' } }, a))),
      h('datalist', { id: 'lojas' }, lojas().map((l) => h('option', { value: l }))),
      h('div', { class: 'rodape' }, h('div', { class: 'cresce' }, h('span', { class: 'suave' }, 'Menores preços até agora'), h('strong', {}, reais(total))), h('button', { class: 'btn', onclick: () => { filtro = cid; vai('#/comparar'); } }, 'Comparar')),
    ];
  },

  comparar: () => {
    if (filtro !== 'todos' && !D.criancas.some((c) => c.id === filtro)) filtro = 'todos';
    const grupo = new Map();
    for (const i of D.itens) {
      if (filtro !== 'todos' && i.crianca !== filtro) continue;
      if (soFalta && i.ok) continue;
      const k = chave(i.nome), g = grupo.get(k) || { nome: i.nome, q: 0, quem: new Set() };
      g.q += i.quantidade; g.quem.add(D.criancas.find((c) => c.id === i.crianca)?.nome); grupo.set(k, g);
    }
    const todos = [...grupo.values()].map((g) => ({ ...g, precos: atuais(g.nome) }));
    const com = todos.filter((g) => g.precos.length), sem = todos.length - com.length;
    const melhor = com.reduce((t, g) => t + g.precos[0].valor * g.q, 0);
    const porLoja = lojas().map((l) => { const x = com.filter((g) => g.precos.some((p) => p.loja === l)); return { l, n: x.length, total: x.reduce((t, g) => t + g.precos.find((p) => p.loja === l).valor * g.q, 0) }; })
      .filter((x) => x.n).sort((a, b) => b.n - a.n || a.total - b.total);
    // Só lojas com todos os itens podem ser comparadas entre si de forma justa.
    const completas = porLoja.filter((x) => x.n === com.length), max = Math.max(...porLoja.map((x) => x.total), 1);
    const eco = completas[0] && porLoja.length > 1 ? completas[0].total - melhor : null;
    return [topo('Melhor valor'),
      h('div', { class: 'fichas' }, [{ id: 'todos', nome: 'Todos' }, ...D.criancas].map((c) => h('button', { class: 'ficha', id: 'f-' + c.id, 'aria-pressed': String(filtro === c.id), onclick: () => { filtro = c.id; mostra(); } }, c.nome))),
      h('label', { class: 'linha' }, h('input', { type: 'checkbox', class: 'inclui', id: 'so-falta', checked: soFalta, onchange: (e) => { soFalta = e.target.checked; mostra(); } }), 'Só o que falta comprar'),
      !com.length ? h('p', {}, 'Nenhum preço salvo para estes itens. Abra uma lista e toque em "Pôr preço".') : [
        h('section', { class: 'melhor' }, h('span', { class: 'suave' }, 'Cada item na loja mais barata'), h('strong', {}, reais(melhor)),
          h('span', { class: 'suave' }, eco > 0.004 ? `${reais(eco)} a menos que tudo na ${completas[0].l}` : `${com.length} ${com.length === 1 ? 'item' : 'itens'} com preço`)),
        h('section', { class: 'pilha' }, h('h2', {}, 'Total por loja'), porLoja.map((x) => h('div', { class: 'loja' + (x === completas[0] ? ' top' : '') }, h('span', { class: 'cresce' }, x.l, h('span', { class: 'suave' }, x.n < com.length ? ` (${x.n} de ${com.length} itens)` : ' (todos)')), h('b', {}, reais(x.total)), barra(100 * x.total / max)))),
        h('section', { class: 'pilha' }, h('h2', {}, 'Onde comprar cada item'), h('div', { class: 'bloco' }, com.map((g) => h('div', { class: 'onde' }, h('span', { class: 'cresce' }, g.nome, h('small', {}, [...g.quem].join(' e ') + (g.q > 1 ? `, ${g.q} unidades` : ''))), h('span', { class: 'dir' }, h('b', {}, reais(g.precos[0].valor * g.q)), h('small', {}, g.precos[0].loja)))))),
      ],
      sem > 0 && com.length > 0 && h('p', { class: 'suave' }, `${sem} ${sem === 1 ? 'item sem preço ficou' : 'itens sem preço ficaram'} fora da conta.`)];
  },

  ajustes: () => [topo('Ajustes'),
    h('section', { class: 'cartao pilha' }, h('h2', {}, 'Código de acesso'), h('p', { class: 'suave' }, 'Libera a leitura por foto e PDF. Sem ele, você ainda pode montar a lista à mão.'), formCodigo()),
    h('section', { class: 'cartao pilha' }, h('h2', {}, 'Cópia de segurança'), h('p', { class: 'suave' }, 'Os dados ficam só neste aparelho. Salve uma cópia para não perder ou para levar a outro aparelho.'),
      h('div', { class: 'dois' }, h('button', { class: 'btn', onclick: exporta }, 'Salvar cópia'), h('button', { class: 'btn vazado', onclick: () => $('#arq-copia').click() }, 'Restaurar'))),
    h('section', { class: 'cartao pilha' }, h('h2', {}, 'Privacidade'), h('p', { class: 'suave' }, 'Ao ler uma lista, a foto ou o PDF e os nomes de itens já salvos vão para a API do Claude. Nomes das crianças, escolas cadastradas e preços não são enviados. Se a folha tiver o nome da criança escrito, cubra antes de fotografar.')),
    window.AppAndroid?.versao && h('p', { class: 'suave' }, `Versão ${AppAndroid.versao()}. O app se atualiza sozinho pela internet.`)],
};

/* ---------- busca ---------- */
function campoBusca(p) {
  const c = h('input', { class: 'ent', id: 'busca', type: 'search', value: busca, placeholder: 'Buscar item', 'aria-label': 'Buscar item na lista', autocomplete: 'off', enterkeyhint: 'search', maxlength: 60,
    oninput: (e) => { busca = e.target.value; filtraLista(); sobe(); },
    onkeydown: (e) => { if (e.key === 'Enter') c.blur(); } });
  // Com a tela rolada, volta ao começo dos resultados.
  const sobe = () => { const y = $('.faixa').offsetHeight; if (scrollY > y) scrollTo(0, y); };
  const caixa = (idc, rotulo, n, ligado, troca) => h('label', { class: 'linha' }, h('input', { type: 'checkbox', class: 'inclui', id: idc, checked: ligado, onchange: (e) => { troca(e.target.checked); filtraLista(); sobe(); } }), `${rotulo} (${n})`);
  return h('div', { class: 'busca' }, h('div', { class: 'busca-campo' }, icone('lupa'), c,
    h('button', { class: 'icone', id: 'busca-limpa', 'aria-label': 'Limpar busca', onclick: () => { busca = c.value = ''; filtraLista(); c.focus(); } }, icone('fecha'))),
    h('div', { class: 'mostrar', role: 'group', 'aria-label': 'Mostrar' },
      caixa('ver-falta', 'Falta comprar', p.t - p.f, verFalta, (v) => { verFalta = v; }),
      caixa('ver-comprados', 'Comprados', p.f, verComprados, (v) => { verComprados = v; })));
}
// Esconde o que não combina, sem redesenhar a tela, para o teclado não fechar.
function filtraLista() {
  if (!$('#busca')) return;
  const termos = chave(busca).split(' ').filter(Boolean);
  let achou = 0;
  for (const g of document.querySelectorAll('.grupo')) {
    let n = 0;
    for (const i of g.querySelectorAll('.item')) { const ok = (i.dataset.ok === '1' ? verComprados : verFalta) && termos.every((t) => i.dataset.busca.includes(t)); i.hidden = !ok; if (ok) n++; }
    g.hidden = !n; achou += n;
  }
  $('#busca-limpa').hidden = !busca;
  $('#busca-vazia').hidden = achou > 0;
  $('#busca-vazia').textContent = !verFalta && !verComprados ? 'Marque "Falta comprar" ou "Comprados" para ver os itens.'
    : termos.length ? `Nenhum item com "${busca.trim()}"${verFalta && verComprados ? '' : verFalta ? ' entre os que faltam' : ' entre os comprados'}.`
    : verFalta ? 'Tudo comprado!' : 'Nenhum item comprado ainda.';
}

/* ---------- itens ---------- */
function linhaItem(i) {
  const ps = atuais(i.nome), ab = aberto === i.id;
  return h('div', { class: 'item', 'data-busca': chave(i.nome), 'data-ok': i.ok ? '1' : '0' },
    h('div', { class: 'linha' },
      h('label', { class: 'marca' }, h('input', { type: 'checkbox', id: 'm-' + i.id, checked: i.ok, onchange: (e) => { i.ok = e.target.checked; muda(); } }), h('span', { class: 'cresce' + (i.ok ? ' feito' : '') }, (i.quantidade > 1 ? i.quantidade + ' × ' : '') + i.nome)),
      h('button', { class: 'preco', id: 'p-' + i.id, 'aria-expanded': String(ab), 'aria-label': `Preços de ${i.nome}`, onclick: () => { aberto = ab ? null : i.id; mostra(); } }, ps.length ? reais(ps[0].valor) : 'Pôr preço')),
    ab && painel(i, ps));
}
function painel(i, ps) {
  const loja = h('input', { class: 'ent curta', id: 'loja-' + i.id, list: 'lojas', placeholder: 'Loja', 'aria-label': 'Loja', maxlength: 60 });
  const valor = h('input', { class: 'ent curta', id: 'valor-' + i.id, inputmode: 'decimal', placeholder: 'R$ 0,00', 'aria-label': 'Preço da unidade em reais' });
  const grava = () => { const v = numero(valor.value); if (!v) { avisa('Digite um preço, como 12,90.'); valor.focus(); return; } guardaPreco(i.nome, loja.value, v); muda(); };
  valor.addEventListener('keydown', (e) => { if (e.key === 'Enter') grava(); });
  return h('div', { class: 'painel' },
    ps.map((p, n) => h('div', { class: 'linha' }, h('span', { class: 'cresce' }, p.loja, h('span', { class: 'suave' }, ' ' + new Date(p.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))),
      n === 0 && ps.length > 1 && h('span', { class: 'selo' }, 'Menor preço'), h('b', {}, reais(p.valor)),
      h('button', { class: 'icone', 'aria-label': `Apagar preço da ${p.loja}`, onclick: () => { const k = chave(i.nome); D.precos[k] = D.precos[k].filter((x) => x.loja !== p.loja); if (!D.precos[k].length) delete D.precos[k]; muda(); } }, icone('fecha')))),
    h('div', { class: 'guardar' }, loja, valor, h('button', { class: 'btn menor', onclick: grava }, 'Salvar')),
    i.quantidade > 1 && h('p', { class: 'suave' }, `Preço de uma unidade. São ${i.quantidade} no total.`),
    h('div', { class: 'linha' }, h('button', { class: 'btn vazado menor', onclick: () => editaItem(i) }, 'Editar item'), h('button', { class: 'btn perigo menor', onclick: () => { D.itens = D.itens.filter((x) => x !== i); aberto = null; muda(); avisa('Item removido.'); } }, 'Remover')));
}
function camposItem(i) {
  const nome = h('input', { class: 'ent', value: i.nome, maxlength: 160 });
  const q = h('input', { class: 'ent', type: 'number', min: 1, max: 999, inputmode: 'numeric', value: i.quantidade });
  const cat = h('select', { class: 'ent' }, CATEGORIAS.map((c) => h('option', { value: c, selected: c === i.categoria }, c)));
  return { nome, q, cat, els: [h('label', { class: 'campo' }, 'Item', nome), h('div', { class: 'dois' }, h('label', { class: 'campo' }, 'Quantidade', q), h('label', { class: 'campo' }, 'Categoria', cat))] };
}
function editaItem(i) {
  const c = camposItem(i);
  dialogo('Editar item', c.els, 'Salvar', () => {
    const n = c.nome.value.trim(); if (!n) { avisa('Escreva o nome do item.'); return false; }
    const de = chave(i.nome), para = chave(n);
    // Leva os preços para o nome novo quando mais ninguém usa o antigo.
    if (de !== para && D.precos[de] && !D.itens.some((x) => x !== i && chave(x.nome) === de)) { D.precos[para] = [...(D.precos[para] || []), ...D.precos[de]]; delete D.precos[de]; }
    Object.assign(i, { nome: n, quantidade: inteiro(c.q.value), categoria: c.cat.value }); muda();
  });
}
const formNovo = (cid) => h('button', { class: 'nova', onclick: () => {
  const c = camposItem({ nome: '', quantidade: 1, categoria: 'Uso diário' });
  dialogo('Novo item', c.els, 'Adicionar', () => {
    const n = c.nome.value.trim(); if (!n) { avisa('Escreva o nome do item.'); return false; }
    D.itens.push({ id: id(), crianca: cid, nome: n, quantidade: inteiro(c.q.value), categoria: c.cat.value, ok: false }); busca = ''; verFalta = true; muda();
  });
} }, 'Adicionar item');

function criaLista(r) {
  if (!r.crianca) { avisa('Escolha de quem é a lista.'); scrollTo(0, 0); return; }
  const tem = new Set(doFilho(r.crianca).map((i) => chave(i.nome)));
  let novos = 0;
  for (const i of r.itens) {
    const nome = i.nome.trim(); if (i.fora || !nome) continue;
    if (i.preco) guardaPreco(nome, 'Anotado na lista', i.preco);
    if (tem.has(chave(nome))) continue;
    tem.add(chave(nome)); novos++;
    D.itens.push({ id: id(), crianca: r.crianca, nome, quantidade: i.quantidade, categoria: i.categoria, ok: false });
  }
  D.avisos[r.crianca] = [...new Set([...(D.avisos[r.crianca] || []), ...r.orientacoes])];
  D.rascunho = null; aberto = null; salva(); navigator.storage?.persist?.();
  vai('#/lista/' + r.crianca); avisa(novos === 1 ? '1 item adicionado.' : `${novos} itens adicionados.`);
}

/* ---------- diálogos ---------- */
function dialogo(titulo, corpo, ok, acao, classe = '') {
  const d = $('#dialogo'); d.oncancel = null;
  d.replaceChildren(h('div', { class: 'pilha', estilo: { gap: '16px' } }, h('h2', { estilo: { fontSize: '20px' } }, titulo), corpo,
    h('div', { class: 'dois' }, h('button', { class: 'btn vazado', onclick: () => d.close() }, 'Cancelar'), h('button', { class: 'btn ' + classe, onclick: async () => { if (await acao() !== false) d.close(); } }, ok))));
  if (!d.open) d.showModal();
}
const confirma = (t, texto, ok, acao) => dialogo(t, h('p', {}, texto), ok, () => { acao(); }, 'perigo');

/* ---------- leitura ---------- */
async function chama(corpo, sinal) {
  let r;
  try { r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', 'x-codigo': D.codigo }, body: JSON.stringify(corpo), signal: sinal }); }
  catch (e) { if (e.name === 'AbortError') throw e; throw new Error(navigator.onLine ? 'Não consegui falar com o servidor. Tente de novo.' : 'Sem internet. A leitura precisa de conexão.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.erro || 'A leitura falhou. Tente de novo.'); e.status = r.status; throw e; }
  return j;
}
function formCodigo(depois) {
  const c = h('input', { class: 'ent', id: 'codigo', value: D.codigo, placeholder: 'XXXX-XXXX-XXXX', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Código de acesso' });
  const b = h('button', { class: 'btn', onclick: async () => {
    const antes = D.codigo; D.codigo = c.value.trim().toUpperCase(); b.disabled = true;
    try { await chama({ testar: true }); salva(); avisa('Código confirmado.'); depois?.(); }
    catch (e) { D.codigo = antes; avisa(e.message); }
    b.disabled = false;
  } }, 'Confirmar código');
  return [c, b];
}
let alvo;
function escolhe(sel) {
  alvo = sel;
  if (D.codigo) return $(sel).click();
  const d = $('#dialogo');
  d.replaceChildren(h('div', { class: 'pilha', estilo: { gap: '14px' } }, h('h2', { estilo: { fontSize: '20px' } }, 'Código de acesso'), h('p', { class: 'suave' }, 'Só é pedido uma vez neste aparelho.'), formCodigo(() => { d.close(); avisa('Código confirmado. Escolha a lista.'); }), h('button', { class: 'btn vazado', onclick: () => d.close() }, 'Cancelar')));
  d.showModal();
}
const base64 = (b) => new Promise((ok, erro) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.onerror = () => erro(new Error('Não consegui abrir o arquivo.')); f.readAsDataURL(b); });
async function prepara(a) {
  if (a.type === 'application/pdf' || /\.pdf$/i.test(a.name)) return { tipo: 'application/pdf', dados: await base64(a) };
  let m; try { m = await createImageBitmap(a, { imageOrientation: 'from-image' }); } catch { throw new Error('Não consegui abrir esta imagem. Tente JPG ou PNG.'); }
  const e = Math.min(1, 2000 / Math.max(m.width, m.height)), t = document.createElement('canvas');
  t.width = Math.round(m.width * e); t.height = Math.round(m.height * e);
  const g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, t.width, t.height); g.drawImage(m, 0, 0, t.width, t.height); m.close();
  return { tipo: 'image/jpeg', dados: await base64(await new Promise((r) => t.toBlob(r, 'image/jpeg', 0.85))) };
}
async function le(arqs) {
  if (!arqs.length) return;
  if (arqs.length > 5) return avisa('Envie até 5 arquivos por vez.');
  if (arqs.some((a) => a.type === 'application/pdf' && a.size > 10e6)) return avisa('O PDF passa de 10 MB.');
  const d = $('#dialogo'), corta = new AbortController();
  d.oncancel = () => corta.abort();
  d.replaceChildren(h('div', { class: 'pilha', estilo: { alignItems: 'center', gap: '16px', textAlign: 'center' } }, h('div', { class: 'giro' }), h('h2', {}, 'Lendo a lista'), h('p', { class: 'suave' }, 'Separando os itens das orientações.'), h('button', { class: 'btn vazado', onclick: () => { corta.abort(); d.close(); } }, 'Cancelar')));
  d.showModal();
  try {
    const arquivos = []; for (const a of arqs) arquivos.push(await prepara(a));
    const conhecidos = [...new Set(D.itens.map((i) => i.nome))].slice(0, 200);
    const j = await chama({ arquivos, conhecidos }, corta.signal);
    if (corta.signal.aborted) return;
    D.rascunho = {
      crianca: null, orientacoes: (j.orientacoes || []).map(String),
      itens: (j.itens || []).map((i) => ({ nome: String(i.nome), quantidade: inteiro(i.quantidade), manuscrito: !!i.manuscrito, preco: i.preco > 0 ? i.preco : null, categoria: CATEGORIAS.find((c) => chave(c) === chave(i.categoria)) || 'Outros' })),
    };
    salva(); d.close(); vai('#/conferir');
  } catch (e) {
    if (d.open) d.close();
    if (e.name === 'AbortError') return;
    if (e.status === 401) { D.codigo = ''; salva(); }
    avisa(e.message);
  }
}
for (const s of ['#arq-foto', '#arq-doc']) $(s).addEventListener('change', (e) => { const a = [...e.target.files]; e.target.value = ''; le(a); });

/* ---------- cópia ---------- */
function exporta() {
  const { codigo, rascunho, ...dados } = D;
  const texto = JSON.stringify({ app: GUARDA, ...dados });
  if (window.AppAndroid) return AppAndroid.salvar('material-escolar-copia.json', texto);
  const u = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  h('a', { href: u, download: 'material-escolar-copia.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
$('#arq-copia').addEventListener('change', async (e) => {
  const a = e.target.files[0]; e.target.value = ''; if (!a) return;
  try {
    const j = JSON.parse(await a.text());
    if (j.app !== GUARDA || !Array.isArray(j.criancas) || !Array.isArray(j.itens) || typeof j.precos !== 'object') throw 0;
    confirma('Restaurar esta cópia?', 'Ela substitui o que está neste aparelho.', 'Restaurar', () => { D = { ...vazio(), criancas: j.criancas, itens: j.itens, precos: j.precos || {}, avisos: j.avisos || {}, codigo: D.codigo }; salva(); vai('#/'); });
  } catch { avisa('Este arquivo não é uma cópia do app.'); }
});

addEventListener('hashchange', () => { mostra(); scrollTo(0, 0); });
mostra();
// Botão Voltar do Android: fecha o diálogo, sobe uma tela ou deixa o app sair.
window.voltaApp = () => {
  const d = $('#dialogo');
  if (d.open) { d.dispatchEvent(new Event('cancel')); d.close(); return true; }
  const v = $('.volta'); if (!v) return false;
  location.hash = v.getAttribute('href'); return true;
};
// Chamada pelo app Android quando as telas novas já foram baixadas.
window.novaVersao = () => {
  if ($('#novidade')) return;
  document.body.append(h('div', { id: 'novidade', role: 'status' }, h('span', { class: 'cresce' }, 'Nova versão pronta'),
    h('button', { class: 'btn menor', onclick: () => AppAndroid.atualizar() }, 'Atualizar'),
    h('button', { class: 'icone', 'aria-label': 'Deixar para a próxima abertura', onclick: () => $('#novidade').remove() }, icone('fecha'))));
};
window.AppAndroid?.pronto?.();
if ('serviceWorker' in navigator && !window.AppAndroid) navigator.serviceWorker.register('sw.js');
