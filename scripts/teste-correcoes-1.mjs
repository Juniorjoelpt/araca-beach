// Regressao da 1a rodada de testes (dez/2026). Um bloco por achado.
// Uso: suba a API num banco DE TESTE (nunca o da arena) e rode:
//   node scripts/teste-correcoes-1.mjs http://127.0.0.1:8080/api
// Precisa do admin padrao (admin / admin123). Cria quadras, clientes, usuarios e reservas de teste.
const B = process.argv[2] || 'http://127.0.0.1:8080/api';
const sfx = Date.now().toString().slice(-6);
let T = '', falhas = 0;

async function r(m, p, body, tok = T) {
  const res = await fetch(B + p, {
    method: m,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const txt = await res.text(); let j; try { j = JSON.parse(txt); } catch { j = txt; }
  return { s: res.status, j };
}
function ok(nome, cond, x) {
  if (!cond) falhas++;
  console.log(`${cond ? 'OK  ' : 'FALHA'} ${nome}${cond ? '' : ' -> ' + JSON.stringify(x).slice(0, 200)}`);
}
const dia = (n, h, mi = 0) => {
  const t = new Date(Date.now() + n * 864e5), p = (v) => String(v).padStart(2, '0');
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}T${p(h)}:${p(mi)}:00`;
};
const cpfValido = (base) => { // gera CPF valido a partir de 9 digitos
  let c = base;
  for (const t of [9, 10]) { let s = 0; for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i); c += ((s * 10) % 11) % 10; }
  return c;
};

T = (await r('POST', '/auth/login', { login: 'admin', senha: 'admin123' }, '')).j.token;
if (!T) { console.log('Nao consegui logar como admin/admin123.'); process.exit(1); }
const modal = (await r('GET', '/modalidades')).j?.[0]?.codigo || 'VOLEI';

// --- Achado 6: erros que viravam 500
{
  const x = await r('POST', '/auth/login', { login: 'admin', senha: 'errada' }, '');
  ok('login com senha errada -> 401', x.s === 401, x);
  const y = await r('GET', '/clientes/abc');
  ok('id nao numerico -> 400', y.s === 400, y);
  const z = await r('GET', '/pagamentos/dia?data=2026-02-30');
  ok('data invalida -> 400', z.s === 400, z);
  const w = await r('GET', '/rota-que-nao-existe');
  ok('rota inexistente -> 404', w.s === 404, w);
  const v = await r('POST', '/quadras', { nome: 'A'.repeat(200), tipo: modal, valorHora: 5 });
  ok('nome de quadra longo -> 400', v.s === 400, v);
}

// --- Achado 5: quadra com preco negativo / nome vazio
{
  ok('quadra valor negativo recusada', (await r('POST', '/quadras', { nome: 'Neg' + sfx, tipo: modal, valorHora: -5 })).s === 400);
  ok('quadra nome em branco recusada', (await r('POST', '/quadras', { nome: '  ', tipo: modal, valorHora: 5 })).s === 400);
}

const q = (await r('POST', '/quadras', { nome: 'Teste ' + sfx, tipo: modal, valorHora: 100 })).j;
const cli = (await r('POST', '/clientes', { nome: 'Cliente ' + sfx, telefone: '859' + sfx + '00', cpf: cpfValido('123' + sfx) })).j;

// --- Achado 8: PUT/DELETE de quadra inexistente
{
  ok('PUT quadra inexistente -> 404', (await r('PUT', '/quadras/99999999', { nome: 'X', tipo: modal, valorHora: 1 })).s === 404);
  ok('DELETE quadra inexistente -> 404', (await r('DELETE', '/quadras/99999999')).s === 404);
}

// --- Achado 1: pagamento acima do devido / reserva cancelada / 3 casas
{
  const res = (await r('POST', '/reservas', { quadraId: q.id, clienteId: cli.id, inicio: dia(3, 9), fim: dia(3, 10) })).j;
  const devido = Number(res.valorTotal);
  ok('3 casas decimais recusado', (await r('POST', '/pagamentos', { reservaId: res.id, valor: 10.005, formaPagamento: 'PIX', ehSinal: true })).s === 400);
  ok('sinal de 10 aceito', (await r('POST', '/pagamentos', { reservaId: res.id, valor: 10, formaPagamento: 'PIX', ehSinal: true })).s === 201);
  const acima = await r('POST', '/pagamentos', { reservaId: res.id, valor: devido, formaPagamento: 'PIX', ehSinal: false });
  ok('pagar acima do que falta recusado', acima.s === 400, acima);
  ok('pagar exatamente o que falta aceito', (await r('POST', '/pagamentos', { reservaId: res.id, valor: devido - 10, formaPagamento: 'PIX', ehSinal: false })).s === 201);
  ok('reserva ja paga recusa novo pagamento', (await r('POST', '/pagamentos', { reservaId: res.id, valor: 1, formaPagamento: 'PIX', ehSinal: false })).s === 400);

  const res2 = (await r('POST', '/reservas', { quadraId: q.id, clienteId: cli.id, inicio: dia(3, 11), fim: dia(3, 12) })).j;
  await r('PATCH', `/reservas/${res2.id}/cancelar`);
  const pc = await r('POST', '/pagamentos', { reservaId: res2.id, valor: 10, formaPagamento: 'PIX', ehSinal: false });
  ok('pagar reserva cancelada sem multa recusado', pc.s === 400, pc);
}

// --- Achado 4: limites de reserva (duracao e antecedencia)
{
  const longa = await r('POST', '/reservas', { quadraId: q.id, clienteId: cli.id, inicio: dia(5, 8), fim: dia(35, 8) });
  ok('reserva de 30 dias recusada', longa.s === 400, longa);
  const longe = await r('POST', '/reservas', { quadraId: q.id, clienteId: cli.id, inicio: dia(1800, 8), fim: dia(1800, 9) });
  ok('reserva daqui a 5 anos recusada', longe.s === 400, longe);
}

// --- Achado 4 (portal): madrugada
{
  const email = `portal${sfx}@teste.local`;
  await r('POST', '/portal/auth/registro', { nome: 'Portal ' + sfx, email, telefone: '858' + sfx + '00', senha: 'senha123' }, '');
  const c = (await r('GET', '/clientes')).j.find((x) => x.email === email);
  await r('PATCH', `/clientes/${c.id}/confirmar-email`);
  const TP = (await r('POST', '/portal/auth/login', { email, senha: 'senha123' }, '')).j.token;
  const mad = await r('POST', '/portal/reservas', { quadraId: q.id, inicio: dia(4, 3), fim: dia(4, 4) }, TP);
  ok('portal: reserva as 3h recusada', mad.s === 400, mad);
  const boa = await r('POST', '/portal/reservas', { quadraId: q.id, inicio: dia(4, 18), fim: dia(4, 19) }, TP);
  ok('portal: reserva normal aceita', boa.s === 201, boa);
}

// --- Achado 3: permissoes da recepcao
{
  await r('POST', '/usuarios', { nome: 'Rec', login: 'rec' + sfx, senha: 'rec123', perfil: 'RECEPCAO' });
  const TR = (await r('POST', '/auth/login', { login: 'rec' + sfx, senha: 'rec123' }, '')).j.token;
  ok('recepcao le quadras', (await r('GET', '/quadras', undefined, TR)).s === 200);
  ok('recepcao NAO altera quadra', (await r('PUT', `/quadras/${q.id}`, { nome: 'X', tipo: modal, valorHora: 1 }, TR)).s === 403);
  ok('recepcao NAO cria produto', (await r('POST', '/produtos', { nome: 'P' + sfx, categoria: 'BEBIDA', preco: 1, ehAluguel: false }, TR)).s === 403);
  ok('recepcao NAO estorna pagamento', (await r('DELETE', '/pagamentos/1', undefined, TR)).s === 403);
  ok('recepcao le produtos', (await r('GET', '/produtos', undefined, TR)).s === 200);
}

// --- Achado 2: desativar a si mesmo / ultimo admin
{
  const eu = (await r('GET', '/usuarios')).j.find((u) => u.login === 'admin');
  const x = await r('PATCH', `/usuarios/${eu.id}/status`, { ativo: false });
  ok('admin nao desativa a si mesmo', x.s === 400, x);
  ok('admin continua conseguindo logar', (await r('POST', '/auth/login', { login: 'admin', senha: 'admin123' }, '')).s === 200);
}

// --- Achados 7 e 10: produto
{
  const p = (await r('POST', '/produtos', { nome: 'Agua ' + sfx, categoria: 'BEBIDA', preco: 4, estoque: 5, ehAluguel: false })).j;
  ok('produto nome repetido (maiusc/espacos) recusado', (await r('POST', '/produtos', { nome: ' AGUA ' + sfx + ' ', categoria: 'BEBIDA', preco: 4, ehAluguel: false })).s === 400);
  ok('produto estoque negativo recusado', (await r('POST', '/produtos', { nome: 'Neg ' + sfx, categoria: 'BEBIDA', preco: 4, estoque: -5, ehAluguel: false })).s === 400);
  const cm = (await r('POST', '/comandas', { clienteId: cli.id })).j;
  await r('POST', `/comandas/${cm.id}/itens`, { produtoId: p.id, quantidade: 1 });
  const del = await r('DELETE', '/produtos/' + p.id);
  ok('excluir produto ja vendido -> 400 com mensagem', del.s === 400 && /comandas/.test(del.j?.mensagem), del);
  const dq = await r('DELETE', '/quadras/' + q.id);
  ok('excluir quadra com reservas -> 400 com mensagem', dq.s === 400 && /Inativa/.test(dq.j?.mensagem), dq);
}

// --- Achado 9: cliente
{
  ok('cliente nome em branco recusado', (await r('POST', '/clientes', { nome: ' ', telefone: '857' + sfx + '01' })).s === 400);
  ok('cliente e-mail invalido recusado', (await r('POST', '/clientes', { nome: 'E', telefone: '857' + sfx + '02', email: 'nao-e-email' })).s === 400);
  ok('cliente CPF invalido recusado', (await r('POST', '/clientes', { nome: 'C', telefone: '857' + sfx + '03', cpf: '11111111111' })).s === 400);
  const dup = await r('POST', '/clientes', { nome: 'D', telefone: '857' + sfx + '04', cpf: cli.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') });
  ok('cliente CPF duplicado (com mascara) recusado', dup.s === 400, dup);
  const ed = await r('PUT', '/clientes/' + cli.id, { nome: 'Cliente ' + sfx + ' editado', telefone: cli.telefone, cpf: cli.cpf });
  ok('editar cliente mantendo o proprio CPF aceito', ed.s === 200, ed);
}

// --- Mensagens de validacao em portugues
{
  const x = await r('POST', '/reservas', { quadraId: q.id });
  ok('mensagem de validacao em portugues', x.s === 400 && !/must not/.test(x.j?.mensagem), x);
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
process.exit(falhas ? 1 : 0);
