# Contexto de continuidade — Distribuidora da Família

Código preparado para migração da versão 29 do Sites em 04/12/2026. Produção antiga mantida intacta. Projeto de destino: Vercel/Next.js com banco remoto Turso, sem runtime Cloudflare e sem autenticação ChatGPT.

## Público e fluxo principal

Loja familiar; pai do proprietário tem pouca familiaridade com computadores. Tela inicial: Entregas Zé Delivery, com registro em planilha e edição direta. Navegação original: entregas, venda rápida, entregas próprias, histórico, produtos/preços, pesquisa de mercado, relatórios e laboratório. Cadastros de motoboys, contas Zé e formas de pagamento ficam no módulo de entregas.

## Funcionalidades preservadas

Produtos editáveis, disponibilidade, categorias, pack 6/8/12, cadastro rápido, frete, sugestão Zé +15/20% sem alteração automática de preço. Cerveja/cerveja gelada unificadas; litrinho=300 ml, latão=473 ml, litrão=1 L. Produtos pendentes de preço não devem receber valor inventado.

Carrinho, desconto por valor, venda em aberto, atendimentos simultâneos, finalização/edição/cancelamento/exclusão, impressão imediata ou adiada, relatório diário compacto, histórico por período e laboratório separado.

Entregas: Zé separado de entregas externas e loja, motoboy obrigatório ou retirada, conta padrão vinculada ao motoboy com alteração opcional na seta do pedido, pagamentos cadastráveis, situação recebida/pendente/deu ruim/cancelado, dashboards e fechamento. Somente recebidos/OK entram nos valores recebidos. Cofre AES-GCM separado da autenticação do site.

Relatório geral: Zé acima e loja abaixo, resumos compactos, sem listar todos os pedidos/produtos. PDF e impressão. Preservar centavos inteiros, IDs, revisões e reenvio idempotente.

## Implementação nova

- lib/database.ts adapta prepare/bind/first/all/run/batch do SQL legado para @libsql/client; batch é transacional.
- Migrações 0000–0017 preservadas; 0018 adiciona usuários, sessões e limitação de tentativas. scripts/migrate.mjs guarda checksums para não reaplicar.
- lib/auth.ts protege rotas com withAuth, consulta sessão opaca revogável no banco, sessão de 30 dias/7 dias inativos. Login e bootstrap têm limite de tentativas.
- lib/passwords.ts usa scrypt N=32768/r=8/p=1, sal aleatório e comparação em tempo constante. Não criptografar senhas de entrada de forma reversível.
- /login cria somente o primeiro administrador mediante BOOTSTRAP_TOKEN. /usuarios administra contas e troca a senha pessoal.
- /api/admin/backup exporta somente dados comerciais com AES-256-GCM; scripts/restore.ts valida tabelas/colunas, exige vazio e importa em transação.
- Cofre original permanece lib/ze-vault.ts (PBKDF2 + AES-GCM). Não armazenar chave no servidor ou em localStorage. Não prometer recuperação sem chave.

## Cuidados na continuação

Preservar regras de negócio, preços e registros. Manter reenvios com mesmo ID e controles de revisão para concorrência. Toda API nova deve exigir autenticação, exceto os endpoints mínimos de entrada/configuração inicial. Administrador é distinto da equipe. Mutação precisa validar origem; não confiar em estado de login no navegador.

Secrets só em variáveis de servidor. Nunca versionar arquivos de chave/backup/.env.local. Restaurar a cópia entregue antes de abrir catálogo para evitar inserir seeds sobre banco vazio. Não repetir restauração em produção ocupada. Para corte final será necessária uma cópia atualizada; a cópia entregue é de 04/12/2026 e tem as limitações detalhadas em LEIA-PRIMEIRO.md.

Não há serviço de recuperação por e-mail nem publicação Vercel executada. Próximos passos são configurar contas, banco remoto, variáveis, importar os dados e publicar/verificar no destino.
