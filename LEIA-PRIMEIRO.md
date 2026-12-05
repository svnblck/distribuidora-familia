# Versão Netlify

Comece pelo GUIA-NETLIFY.md. O GUIA-VERCEL.md é referência da preparação anterior.

# Distribuidora da Família — versão para Vercel

Preparação feita em 04/12/2026, baseada na versão 29 do site atual. O site antigo não foi alterado nem desligado.

Esta pasta é o código para um NOVO projeto na Vercel. Leia **GUIA-VERCEL.md** antes de publicar. Não é um site estático: precisa de banco persistente e de configuração de acesso.

## Entrega

- Next.js 16 / React, rotas de servidor Node.js, configuração Vercel e package-lock.
- Banco SQLite compatível com Turso/libSQL; os dados não ficam no disco temporário da Vercel.
- Login próprio, sem depender da sessão de acesso do ChatGPT.
- Senhas com scrypt + sal aleatório, sessões revogáveis, cookies HttpOnly/Secure em produção, proteção de origem e limite de tentativas.
- Primeiro administrador criado por você usando um código temporário de instalação. Sem senha padrão.
- Administrador pode cadastrar contas da equipe; cada pessoa pode trocar a própria senha.
- Cofre existente continua usando AES-GCM com a chave do cofre, separada do login do site.
- Backup AES-256-GCM, com chave fornecida somente no servidor.
- Mesmas telas e regras de produtos, vendas, entregas, laboratório e relatórios.

## Arquivos de dados entregues à parte

1. **Dados-Distribuidora-2026-12-04.encrypted.json** — cópia criptografada da exportação acessível pelas APIs do site antigo.
2. **Chave-Backup-Distribuidora.txt** — chave desse arquivo. Guarde separadamente. Nunca publique a chave no repositório.

Cópia obtida em 04/12/2026: 198 produtos, 761 vendas não excluídas, 952 registros de entregas em operação e 4 no laboratório, 6 contas protegidas, 4 motoboys, 10 formas de pagamento. Nenhum rascunho ativo/fechamento/caixa foi retornado pelas APIs nesse recorte.

**Não é um dump integral do banco D1.** As APIs não expõem vendas excluídas, rascunhos descartados ou timestamps técnicos originais das entregas. O recorte de entregas é de 01/01/2026 a 04/12/2026. Datas comerciais, IDs, vínculos, valores e revisões foram preservados; timestamps técnicos das entregas foram reconstruídos na exportação mantendo a ordem recebida. Registros posteriores ao horário da cópia não estão incluídos.

Para migrar absolutamente todos os dados, inclusive excluídos e metadados técnicos, será necessário um export SQL integral do D1 original. Não exclua o banco/site antigo. Para a troca definitiva, pare novos registros por um curto período, gere uma cópia atualizada e confira os totais antes de mudar o uso da loja.

## Validação realizada

- `npm run build` — compilação Next.js de produção.
- `npm run typecheck` — TypeScript.
- `npm test` — hash/sal, backup e adulteração, sessão/expiração/revogação, configuração inicial, acesso anônimo bloqueado, perfis, CSRF, limitação de tentativas, cadastro de produto e relatório geral.
- `npm run test:legacy` — regras anteriores de vendas, descontos, pagamentos, motoboys, cofre e relatórios.
- Backup real restaurado em SQLite local isolado: preços/revisões, quantidades, soma das vendas e cofre conferidos; segunda importação recusada para evitar sobrescrita.

A publicação em conta Vercel e a conexão com um banco Turso remoto ainda precisam ser configuradas e verificadas. A validação local não substitui a conferência após a publicação.
