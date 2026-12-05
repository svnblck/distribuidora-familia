# Netlify + Turso — Distribuidora da Família

Projeto Netlify criado na equipe `kaykylima257313`: `distribuidora-familia`.
Painel: https://app.netlify.com/projects/distribuidora-familia
ID: 6efe51f2-0312-4023-9a82-94bdeb3c1133

O Netlify hospeda o site e executa as APIs. O Turso guarda os dados. Não use Netlify Database/Postgres com este pacote sem uma migração adicional: este código usa SQL compatível com SQLite/libSQL.

## 1. Banco no Turso

Entre em https://app.turso.tech com sua conta. Crie um banco novo chamado `distribuidora-familia`, no plano gratuito. Se houver escolha de região, use a mais próxima disponível para o Brasil e a região das funções.

No banco, copie a URL `libsql://...` e gere um token de leitura/escrita restrito a esse banco. Não use token global da conta nem coloque tokens aqui no chat/repositório. Guarde os valores no ambiente privado do projeto.

## 2. Variáveis do Netlify

No projeto, abra Project configuration → Environment variables. No plano Free, use os padrões disponíveis (All deploy contexts/All scopes); a personalização de contexto/escopo pode exigir plano pago. Não habilite previews de código não confiável com o banco de produção. Em planos que permitem separar, use Production com Builds e Functions:

| Variável | Valor |
| --- | --- |
| TURSO_DATABASE_URL | URL do banco Turso |
| TURSO_AUTH_TOKEN | Token de leitura/escrita desse banco |
| APP_ORIGIN | https://distribuidora-familia.netlify.app |
| BACKUP_ENCRYPTION_KEY | Chave do arquivo Chave-Backup-Distribuidora.txt entregue separadamente |
| BOOTSTRAP_TOKEN | Código aleatório de instalação com pelo menos 32 caracteres |

Não use prefixo NEXT_PUBLIC_. Nunca copie secrets para netlify.toml. Uma alteração em variável exige novo build/deploy.

## 3. Preparar e importar os dados

No computador, extraia esta pasta e execute `npm ci`. Copie `.env.example` para `.env.local`, preenchendo as mesmas variáveis. Execute antes de abrir a loja:

```bash
npm run db:migrate
npm run backup:restore -- "CAMINHO/Dados-Distribuidora-2026-12-04.encrypted.json"
```

A chave precisa corresponder ao backup. A restauração exige tabelas comerciais vazias e não sobrescreve dados. A cópia de 04/12 está desatualizada assim que houver novos lançamentos; confira LEIA-PRIMEIRO.md e planeje a cópia final na troca de hospedagem.

## 4. Enviar o código e publicar

Caminho recomendado: suba somente o código em repositório privado GitHub; no Netlify associe-o ao projeto já criado, em configuração de build/deploy. Não crie outro projeto por engano.

- Framework: Next.js
- Node.js: 22
- Build: npm run build
- Publish: .next
- Diretório base: a pasta que contém package.json e netlify.toml
- O adaptador Next.js é instalado automaticamente pelo Netlify.
- Não configure redirect geral para index.html, nem envie apenas a pasta public.

A pasta `.netlify` está ignorada pelo Git: ao vincular via CLI, a identidade local do projeto fica nela e não deve ser versionada. Não envie node_modules, .next, .env.local, backup ou arquivos de chave.

Depois de configurar o banco/variáveis e vincular o código, faça o deploy. Entre em /login e crie o primeiro administrador com o BOOTSTRAP_TOKEN. Você define a senha pessoal nessa tela; ela não é a chave do cofre antigo.

Após criar o administrador, remova BOOTSTRAP_TOKEN do Netlify e faça novo deploy. Cadastre os demais usuários na página Usuários e segurança.

## 5. Conferência antes de usar na loja

Confirme os preços, histórico, entregas Zé/por fora, relatórios e cofre. Faça uma venda no laboratório, verifique o bloqueio de acesso sem login e baixe um backup criptografado.

O projeto novo começa restrito à equipe do Netlify. Antes de liberar o acesso à família pelo login próprio, confirme que as APIs e os dados estão protegidos e ajuste a proteção de visitantes no painel de forma consciente. Não é necessário tornar os dados públicos.

O plano gratuito compartilha limites com outros projetos da mesma equipe, inclusive portfólio. Não ligue recarga automática ou plano pago sem decidir isso antes.

Fontes oficiais: https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/ e https://docs.turso.tech/quickstart
