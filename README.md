# Prumo — Vida em eixo

Web App e PWA de organização pessoal em **HTML, CSS e JavaScript puro**, com sincronização opcional na nuvem via **Supabase** e funcionamento offline.

**Acesso online:** https://prumo-app-rose.vercel.app/

## Funcionalidades

- **Início:** resumo da semana, check-in diário rápido, saldo do mês e progresso das metas.
- **Vida & Metas:** áreas da vida, metas trimestrais (por passos ou metas numéricas) e check-in diário com intenção, prioridades e gratidão.
- **Estudos:** matérias, metas de horas semanais, registro de sessões e gráficos semanais.
- **Finanças:** receitas, despesas, gráficos por categoria/fluxo mensal, metas financeiras e importação semi-automatizada de extratos bancários (`CSV` / `OFX`).
- **Saúde & Bem-estar:** sono, água, humor, alimentação, sintomas e links/referências de exames e documentos.
- **Treinos & Corpo:** modalidades, registro de sessões, medidas corporais, metas e gráfico de evolução.
- **Conta, Nuvem & PWA:** autenticação via Supabase (ou uso em modo local sem conta), suporte offline via Service Worker (`sw.js`), fila de sincronização e tratamento de conflito entre dispositivos.

## Estrutura do projeto

- `index.html` — estrutura da tela de login, shell responsivo e modais
- `styles.css` — temas claro/escuro e layout responsivo (desktop + PWA mobile)
- `app.js`, `app-events.js`, `app-auth.js` — estado, roteamento, eventos, autenticação e sincronização
- `storage.js` — persistência local (`localStorage`), metadados de revisão e cliente Supabase
- `views-main.js`, `views-extra.js`, `modals.js` — renderização das visões e formulários
- `charts.js` — gráficos em SVG puro (barras, rosca e linha)
- `bank-import.js` — parser e pré-categorização de extratos bancários (`CSV`/`OFX`)
- `manifest.webmanifest`, `sw.js`, `icons/` — configuração e ícones do PWA

## Como rodar localmente

Por ser 100% estático (sem etapa de build), basta servir a pasta com qualquer servidor HTTP local:

```bash
npx serve .
```

ou com Python:

```bash
python -m http.server 8080
```

Depois acesse `http://localhost:8080` no navegador.
