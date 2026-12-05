# Hospedagem e migração

## 1. Escolha da hospedagem

O código está preparado para **Vercel + Turso/libSQL**. Next.js é suportado pela Vercel e o banco remoto mantém a compatibilidade do SQL usado pelo sistema.

O plano Hobby da Vercel é restrito a uso pessoal não comercial. Para o uso operacional da distribuidora, considere um plano comercial compatível; confira as regras e preços antes de contratar. Não contratei nem configurei serviços pagos.

Fontes oficiais consultadas em 04/12/2026:
- https://vercel.com/docs/frameworks/full-stack/nextjs
- https://vercel.com/docs/environment-variables
- https://vercel.com/docs/git
- https://vercel.com/docs/limits/fair-use-guidelines
- https://tursodatabase.github.io/libsql-client-ts/

## 2. Preparar no computador

Instale Node.js 22.13 ou mais recente da série 22. Extraia a pasta do código e abra um terminal nela.

```bash
npm ci
```

Copie `.env.example` para `.env.local` no editor. Não compartilhe `.env.local`.

Para experimentar com banco local: `TURSO_DATABASE_URL=file:local.db`. Para migrar de verdade, crie um banco **Turso remoto** e copie a URL e o token para as variáveis abaixo. Esse token fica apenas no servidor.

## 3. Variáveis

| Nome | Conteúdo |
| --- | --- |
| TURSO_DATABASE_URL | URL do banco, como `libsql://SEU-BANCO.turso.io` |
| TURSO_AUTH_TOKEN | Token do banco remoto; vazio só para banco local |
| APP_ORIGIN | URL EXATA do site, sem barra final. Local: `http://localhost:3000` |
| BOOTSTRAP_TOKEN | Código temporário aleatório para criar o primeiro administrador; no mínimo 32 caracteres |
| BACKUP_ENCRYPTION_KEY | Chave AES de 32 bytes em base64; para importar a cópia entregue, use o arquivo de chave fornecido à parte |

Nenhuma dessas variáveis usa prefixo `NEXT_PUBLIC_`.

Para gerar um código de instalação (rode localmente e guarde o resultado):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Se começar com banco novo sem usar a cópia entregue, gere sua própria chave de backup:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Não troque a chave entregue antes de importar a cópia, ou ela não poderá ser aberta. Guarde a chave fora da Vercel também; sem ela, backups criptografados não podem ser recuperados.

## 4. Criar as tabelas e importar ANTES de abrir a loja

Execute no terminal com `.env.local` apontando para o banco escolhido:

```bash
npm run db:migrate
npm run backup:restore -- "CAMINHO/Dados-Distribuidora-2026-12-04.encrypted.json"
```

No Windows, use o caminho real do arquivo e mantenha as aspas. A chave deve estar em `BACKUP_ENCRYPTION_KEY` no `.env.local`.

A restauração exige tabelas comerciais vazias e roda em uma transação: não apaga nem substitui registros existentes. Não abra a tela da loja antes de importar, porque a primeira consulta cria o catálogo inicial quando não há marcador de migração. Se você já testou vendas ou preços no banco, use outro banco vazio para a importação real.

Para conferir localmente:

```bash
npm run dev
```

Abra http://localhost:3000. Crie o primeiro administrador na tela de primeiro acesso usando o código `BOOTSTRAP_TOKEN`, seu nome, seu e-mail e uma senha de pelo menos 12 caracteres. A escolha da senha é feita por você; não existe senha padrão neste pacote.

Use **Usuários e segurança** para cadastrar a conta do Márcio e da loja, se desejar. As contas de entrada no sistema são independentes dos logins do Zé guardados no cofre. O banco é compartilhado entre os usuários autorizados da loja.

## 5. Publicar na Vercel

1. Crie um repositório **privado** no GitHub e envie somente esta pasta de código. Não envie o backup, a chave ou `.env.local`.
2. Na Vercel, escolha **Add New → Project**, importe o repositório e selecione **Next.js**.
3. Use Node.js **22.x**. O projeto já contém `vercel.json`, `npm ci` e `npm run build`.
4. Configure as cinco variáveis acima em **Settings → Environment Variables**, ambiente Production. O banco deve ser REMOTO. `file:local.db` é recusado na Vercel.
5. Em `APP_ORIGIN`, use a URL final exata da produção, por exemplo `https://sua-loja.vercel.app`. Se a URL só ficar definida no primeiro deploy, ajuste depois e faça Redeploy antes de usar login/salvamento.
6. Mantenha Preview com banco e credenciais próprios para testes. Não conecte previews públicos ao banco real da loja.
7. Publique e confira a tela de login, os preços, as quantidades, os relatórios e o salvamento de uma venda no laboratório.
8. Após criar o primeiro administrador, REMOVA `BOOTSTRAP_TOKEN` da Vercel e faça Redeploy. A instalação já se fecha quando existe qualquer usuário, mas remover o código reduz a exposição.
9. Só passe a operação da loja para o novo link depois de conferir os dados. Mantenha o site antigo como referência durante a conferência.

O pacote não foi publicado na sua conta Vercel. Não alterei domínios, cobrança, visibilidade ou banco do site atual.

## 6. Acesso e sessões

- Sessão com validade absoluta de 30 dias e limite de 7 dias sem atividade. Atividade autenticada atualiza o último acesso.
- Sair revoga a sessão no servidor; alterar a senha revoga todas as sessões daquele usuário.
- Cookies são HttpOnly e SameSite=Lax; em produção também Secure com prefixo `__Host-`. HTTPS é obrigatório para uso real e cofre.
- Tentativas são limitadas a 8 por e-mail em 15 minutos, com um limite adicional por IP na Vercel.
- APIs comerciais exigem sessão no servidor. Administrar usuários e exportar backups exigem perfil administrador.
- O login não depende do acesso ao ChatGPT. Isso não garante ausência de expiração: o prazo passa a ser explícito no sistema.
- O cofre continua pedindo sua chave própria. As chaves antigas não foram recuperadas nem removidas. Sem a chave original, recadastre os acessos pelo fluxo **Esqueci a chave**.

## 7. Backups e recuperação

Na área de usuários, o administrador pode baixar um backup AES-256-GCM de todas as tabelas comerciais, incluindo registros excluídos que ainda existam no banco novo. Usuários e sessões de entrada não entram no backup comercial. A chave é a variável `BACKUP_ENCRYPTION_KEY` configurada no servidor.

Restaure somente em banco comercial vazio depois de rodar as migrações. Crie novos usuários ou recupere-os por um backup do provedor do banco. Este pacote não implementa envio de e-mail de recuperação de senha.

Para converter outra cópia no mesmo formato da exportação legada:

```bash
npm run legacy:convert -- "snapshot.json" "novo-backup.encrypted.json"
```

O conversor não consulta nem autentica no site antigo. Uma exportação nova precisa ser obtida com acesso autorizado. Não coloque tokens do site antigo no front-end.

## 8. Custos e limites

Vercel e Turso são serviços separados, com planos e limites próprios. Consulte as páginas oficiais antes da contratação. Um banco SQLite no disco da função Vercel não serve para armazenamento persistente; não remova a validação de banco remoto.
