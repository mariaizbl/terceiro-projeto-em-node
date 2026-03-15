import express from 'express'
import session from 'express-session'

const host = '0.0.0.0';
const port = 4000;

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'segredo-do-sistema',
  resave: false,
  saveUninitialized: false,
}));

const listaEmpresas = [];

function autenticado(req, res, next) {
  if (req.session.empresaLogada) {
    next();
  } else {
    res.redirect('/login?erro=acesso');
  }
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────

app.get('/login', (req, res) => {
  const erro = req.query.erro;

  const mensagens = {
    acesso: 'Faça login para acessar o sistema.',
    invalido: 'Email ou senha incorretos.',
  };

  const mensagemErro = erro && mensagens[erro]
    ? `<div class="alert alert-danger mb-4" role="alert">${mensagens[erro]}</div>`
    : '';

  res.send(`
    <html lang="pt-br">
    <head>
      <meta charset="UTF-8">
      <title>Login</title>
      <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous">
      <style>
        .divider:after, .divider:before {
          content: "";
          flex: 1;
          height: 1px;
          background: #eee;
        }
      </style>
    </head>
    <body>
      <section class="vh-100">
        <div class="container py-5 h-100">
          <div class="row d-flex align-items-center justify-content-center h-100">
            <div class="col-md-8 col-lg-7 col-xl-6">
              <img src="https://mdbcdn.b-cdn.net/img/Photos/new-templates/bootstrap-login-form/draw2.svg"
                class="img-fluid" alt="Phone image">
            </div>
            <div class="col-md-7 col-lg-5 col-xl-5 offset-xl-1">

              ${mensagemErro}

              <form method="POST" action="/login">
                <div class="form-outline mb-4">
                  <label class="form-label" for="email">Email</label>
                  <input type="email" id="email" name="email" class="form-control form-control-lg" />
                </div>
                <div class="form-outline mb-4">
                  <label class="form-label" for="senha">Senha</label>
                  <input type="password" id="senha" name="senha" class="form-control form-control-lg" />
                </div>
                <button type="submit" class="btn btn-primary btn-lg btn-block w-100">Entrar</button>
                <div class="divider d-flex align-items-center my-4">
                  <p class="text-center fw-bold mx-3 mb-0 text-muted">OU</p>
                </div>
                <p class="text-center mt-2">Não tem cadastro? <a href="/clientes">Cadastre-se</a></p>
              </form>

            </div>
          </div>
        </div>
      </section>
    </body>
    </html>
  `);
});

app.post('/login', (req, res) => {
  const { email, senha } = req.body;

  const empresa = listaEmpresas.find(e => e.email === email && e.senha === senha);

  if (!empresa) {
    res.redirect('/login?erro=invalido');
    return;
  }

  req.session.empresaLogada = { razaoSocial: empresa.razaoSocial, email: empresa.email };
  res.redirect('/lista');
});

// ─── LOGOUT ───────────────────────────────────────────────────────────────────

app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

// ─── LISTA DE EMPRESAS (protegida) ───────────────────────────────────────────

app.get('/lista', autenticado, (req, res) => {
  const { razaoSocial } = req.session.empresaLogada;

  let empresasHTML = '';
  if (listaEmpresas.length === 0) {
    empresasHTML = '<p class="text-muted">Nenhuma empresa cadastrada ainda.</p>';
  } else {
    empresasHTML = `
      <div class="table-responsive">
        <table class="table table-bordered table-striped">
          <thead class="table-dark">
            <tr>
              <th>Razão Social</th>
              <th>Nome Fantasia</th>
              <th>CNPJ</th>
              <th>Endereço</th>
              <th>Cidade</th>
              <th>UF</th>
              <th>CEP</th>
              <th>Email</th>
              <th>Telefone</th>
            </tr>
          </thead>
          <tbody>
            ${listaEmpresas.map(e => `
              <tr>
                <td>${e.razaoSocial}</td>
                <td>${e.nomeFantasia}</td>
                <td>${e.cnpj}</td>
                <td>${e.endereco}</td>
                <td>${e.cidade}</td>
                <td>${e.uf}</td>
                <td>${e.cep}</td>
                <td>${e.email}</td>
                <td>${e.telefone}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  res.send(`
    <html lang="pt-br">
    <head>
      <meta charset="UTF-8">
      <title>Lista de Empresas</title>
      <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous">
    </head>
    <body class="container mt-4">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h2>Lista de Empresas</h2>
        <div>
          <span class="me-3 text-muted">Olá, <strong>${razaoSocial}</strong></span>
          <a href="/logout" class="btn btn-outline-danger btn-sm">Sair</a>
        </div>
      </div>
      ${empresasHTML}
      <a href="/clientes" class="btn btn-primary mt-3">Cadastrar nova empresa</a>
    </body>
    </html>
  `);
});

// ─── CADASTRO ─────────────────────────────────────────────────────────────────

app.get('/clientes', (req, res) => {
  const erros = req.query.erros ? req.query.erros.split(',') : [];

  const mensagens = {
    razaoSocial:  'Razão Social / Nome do Fornecedor é obrigatório.',
    nomeFantasia: 'Nome Fantasia é obrigatório.',
    cnpj:         'CNPJ deve ter exatamente 14 dígitos numéricos.',
    endereco:     'Endereço é obrigatório.',
    cidade:       'Cidade é obrigatória.',
    uf:           'UF é obrigatória.',
    cep:          'CEP deve ter exatamente 8 dígitos numéricos.',
    email:        'Email inválido.',
    telefone:     'Telefone é obrigatório.',
    senha:        'Senha é obrigatória.',
  };

  const alertasHTML = erros
    .filter(e => mensagens[e])
    .map(e => `<li>${mensagens[e]}</li>`)
    .join('');

  const blocoErros = alertasHTML
    ? `<div class="alert alert-danger" role="alert"><ul class="mb-0">${alertasHTML}</ul></div>`
    : '';

  res.send(`
    <html lang="pt-br">
    <head>
        <meta charset="UTF-8">
        <title>Cadastro de Empresa</title>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous">
    </head>
    <body>
        <div class="container mt-4">
        <h1>Cadastro de Empresa</h1>
        <nav>
          <div class="alert alert-success" role="alert">
            <h4 class="alert-heading">Olá!! Seja bem-vindo ao nosso sistema.</h4>
            <p>Para adicionar uma nova empresa, cadastre os dados abaixo.</p>
            <hr>
            <p class="mb-0 text-danger">Aviso: preencha todos os campos corretamente para salvar na base de dados.</p>
          </div>
        </nav>

        ${blocoErros}

        <form class="row g-3" method="POST" action="/cliente">

          <div class="col-md-6">
            <label for="inputRazaoSocial" class="form-label">Razão Social / Nome do Fornecedor</label>
            <input type="text" class="form-control" id="inputRazaoSocial" name="razaoSocial" placeholder="Ex: Moraes & Irmãos Ltda">
          </div>

          <div class="col-md-6">
            <label for="inputNomeFantasia" class="form-label">Nome Fantasia</label>
            <input type="text" class="form-control" id="inputNomeFantasia" name="nomeFantasia" placeholder="Ex: Loja do 1,99">
          </div>

          <div class="col-md-6">
            <label for="inputCNPJ" class="form-label">CNPJ</label>
            <input type="text" class="form-control" id="inputCNPJ" name="cnpj" maxlength="14" placeholder="Somente 14 dígitos">
          </div>

          <div class="col-md-6">
            <label for="inputTelefone" class="form-label">Telefone</label>
            <input type="text" class="form-control" id="inputTelefone" name="telefone" placeholder="Ex: 11999998888">
          </div>

          <div class="col-12">
            <label for="inputEndereco" class="form-label">Endereço</label>
            <input type="text" class="form-control" id="inputEndereco" name="endereco">
          </div>

          <div class="col-md-6">
            <label for="inputCidade" class="form-label">Cidade</label>
            <input type="text" class="form-control" id="inputCidade" name="cidade">
          </div>

          <div class="col-md-2">
            <label for="inputUF" class="form-label">UF</label>
            <select id="inputUF" class="form-select" name="uf">
              <option value="">Selecione...</option>
              <option>AC</option><option>AL</option><option>AP</option><option>AM</option>
              <option>BA</option><option>CE</option><option>DF</option><option>ES</option>
              <option>GO</option><option>MA</option><option>MT</option><option>MS</option>
              <option>MG</option><option>PA</option><option>PB</option><option>PR</option>
              <option>PE</option><option>PI</option><option>RJ</option><option>RN</option>
              <option>RS</option><option>RO</option><option>RR</option><option>SC</option>
              <option>SP</option><option>SE</option><option>TO</option>
            </select>
          </div>

          <div class="col-md-4">
            <label for="inputCEP" class="form-label">CEP</label>
            <input type="text" class="form-control" id="inputCEP" name="cep" maxlength="8" placeholder="8 dígitos">
          </div>

          <div class="col-md-6">
            <label for="inputEmail" class="form-label">Email</label>
            <input type="email" class="form-control" id="inputEmail" name="email" placeholder="contato@empresa.com">
          </div>

          <div class="col-md-6">
            <label for="inputSenha" class="form-label">Senha</label>
            <input type="password" class="form-control" id="inputSenha" name="senha">
          </div>

          <div class="col-12">
            <button class="btn btn-primary" type="submit">Cadastrar</button>
          </div>

        </form>
        </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js" crossorigin="anonymous"></script>
    </body>
    </html>
  `);
});

app.post('/cliente', (req, res) => {
  const { razaoSocial, nomeFantasia, cnpj, endereco, cidade, uf, cep, email, telefone, senha } = req.body;

  const erros = [];

  if (!razaoSocial?.trim())                                erros.push('razaoSocial');
  if (!nomeFantasia?.trim())                               erros.push('nomeFantasia');
  if (!/^\d{14}$/.test(cnpj?.trim()))                     erros.push('cnpj');
  if (!endereco?.trim())                                   erros.push('endereco');
  if (!cidade?.trim())                                     erros.push('cidade');
  if (!uf || uf === '')                                    erros.push('uf');
  if (!/^\d{8}$/.test(cep?.trim()))                       erros.push('cep');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email?.trim()))  erros.push('email');
  if (!telefone?.trim())                                   erros.push('telefone');
  if (!senha?.trim())                                      erros.push('senha');

  if (erros.length > 0) {
    res.redirect('/clientes?erros=' + erros.join(','));
    return;
  }

  listaEmpresas.push({ razaoSocial, nomeFantasia, cnpj, endereco, cidade, uf, cep, email, telefone, senha });

  res.send(`
    <html lang="pt-br">
      <head>
        <meta charset="UTF-8">
        <title>Cadastro concluído</title>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet" crossorigin="anonymous">
      </head>
      <body class="container mt-4">
        <div class="alert alert-success">
          <h4>Cadastro realizado com sucesso!</h4>
          <p>Agora você pode fazer login com seu email e senha.</p>
        </div>
        <a href="/login" class="btn btn-primary">Ir para o Login</a>
        <a href="/clientes" class="btn btn-outline-secondary ms-2">Cadastrar outra empresa</a>
      </body>
    </html>
  `);
});

app.get('/', (req, res) => res.redirect('/login'));

app.listen(port, host, () => {
  console.log(`Servidor rodando 😎 http://${host}:${port}`);
});
