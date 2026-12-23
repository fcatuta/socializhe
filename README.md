# Controle Financeiro

Aplicação interna compartilhada para registrar receitas, despesas e anexar extratos em PNG.

## Infraestrutura
- Cloudflare Workers: aplicação e API.
- Cloudflare D1: dados financeiros e histórico.
- Repositório de código: GitHub.

## Banco
O banco `controle-financeiro-db` já possui as tabelas `transactions`, `statement_uploads` e `audit_log`.

## Acesso
A aplicação será acessada por um único link compartilhado, sem cadastro individual. Qualquer pessoa que receber o endereço poderá consultar e alterar os dados. Não armazenar credenciais ou informações de cartão neste sistema.

## Estado
Estrutura inicial do banco criada. Aplicação e publicação ainda pendentes.
