# Material escolar

PWA que lê a lista de material (foto, imagem ou PDF), cria uma checklist por criança e compara preços por loja.

- **App:** HTML, CSS e JavaScript puros, sem etapa de build. Os dados ficam no `localStorage` do aparelho.
- **Leitura:** função `ler-lista` no Supabase, que chama a API do Claude. Exige código de acesso e aceita 20 leituras por dia.

## Segredos (Supabase, Edge Functions, Secrets)

- `ANTHROPIC_API_KEY`: obrigatório. Nunca coloque a chave neste repositório.
- `MODELO_CLAUDE`: opcional. O padrão é `claude-haiku-5-5`.

## Atualizar

O app Android busca as telas novas neste site. Ele só aceita `versao.txt` assinado (`versao.sig`) com a chave do APK, e confere o SHA-256 de cada arquivo. Por isso, a lista precisa ser gerada e assinada de novo a cada mudança. A chave de assinatura nunca entra neste repositório.
