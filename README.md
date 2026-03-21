# Benzeção Sagrada do Cantuá

**Landing page da Benzeção Sagrada do Cantuá com a Mestra Gislaine Wahbe** — para famílias, bebês, grávidas e pessoas de todas as idades que desejam florescer para um caminho de bem-estar e purificação da alma.

---

## Sobre o Projeto

Site estático desenvolvido como landing page para o serviço de benzeção espiritual conduzido pela Mestra Gislaine Wahbe. O site combina vídeos imersivos, textos inspiracionais e um formulário de captura para conectar pessoas que buscam equilíbrio energético, autoconhecimento e renovação espiritual.

## Funcionalidades

- **Hero com vídeo fullscreen** — Vídeo autoplay em tela cheia com overlay gradiente e título centralizado
- **Scroll-scrubbing interativo** — O segundo vídeo avança conforme o usuário rola a página, com interpolação suave (lerp)
- **Galeria de fotos** — Grid responsivo com efeito de zoom no hover
- **Formulário de captura** — Campos de nome e telefone (WhatsApp) com formatação automática BR `(00) 00000-0000`
- **Botão fixo "Quero Benzer"** — CTA sempre visível no topo da página com backdrop blur
- **Design responsivo** — Adaptado para desktop, tablet (768px) e mobile (480px)
- **Seções de vídeo atmosférico** — Terceiro vídeo como background com CTA de próxima data

## Tecnologias

| Tecnologia | Uso |
|---|---|
| **HTML5** | Estrutura semântica da página |
| **CSS3** | Estilos, grid layout, animações, variáveis CSS |
| **JavaScript** | Scroll-scrubbing, formatação de telefone, formulário |
| **Google Fonts** | Cinzel (títulos) + Inter (corpo) |

Sem frameworks ou dependências externas — 100% vanilla.

## Paleta de Cores

| Cor | Hex | Uso |
|---|---|---|
| Verde Escuro | `#1A3025` | Cor principal — natureza e espiritualidade |
| Dourado | `#CFA65B` | Cor de destaque — divino e premium |
| Texto | `#333333` | Texto do corpo |
| Background | `#F9F9F7` | Fundo claro das seções |

## Estrutura do Projeto

```
benzecao-rafael/
├── index.html          → Landing page (página principal)
├── benzecao-registrar.html → Página oficial de cadastro/inscrição
├── cadastro.html       → Redirect legado para a página oficial
├── registro.html       → Redirect legado para a página oficial
├── style.css           → Estilos com design responsivo
├── app-config.js       → Configuração pública gerada em runtime (não versionada)
├── script.js           → Interatividade e scroll-scrubbing
├── cadastro.js         → Lógica do cadastro (geoloc, formulário)
├── scripts/render-app-config.sh → Gera app-config.js a partir do .env
├── images/             → Galeria (10 fotos) + posters dos vídeos
├── video/              → 3 vídeos otimizados (mp4 + webm)
├── docs/               → Documentação técnica e estratégia
├── Dockerfile          → Build Docker nginx:alpine
├── nginx.conf          → Config do servidor (gzip, cache)
└── CLAUDE.md           → Instruções para IA
```

## Como Rodar

Antes de subir localmente, gere a configuração pública do frontend:

```bash
cp .env.example .env
./scripts/render-app-config.sh
```

Depois sirva os arquivos com qualquer servidor HTTP:

```bash
# Opção 1: Node.js
npx serve .

# Opção 2: Python
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000` (ou a porta indicada) no navegador.

Para a página oficial de cadastro, use `http://localhost:8000/benzecao-registrar.html`.

> **Nota:** `app-config.js` é gerado a partir do `.env`. Se o Apps Script mudar, atualize `BENZECAO_APPS_SCRIPT_URL` no `.env` e rode `./scripts/render-app-config.sh` de novo.
>
> **Quando cada script roda:**
> - `scripts/render-app-config.sh`: roda manualmente no ambiente local, quando voce executa o comando para gerar ou atualizar `app-config.js`
> - `docker-entrypoint.d/40-generate-app-config.sh`: roda automaticamente sempre que o container inicia no Docker/Dokploy

## Responsividade

O site se adapta a três faixas de tela:

- **Desktop** (> 768px) — Layout completo com galeria em grid de múltiplas colunas
- **Tablet** (≤ 768px) — Galeria em 2 colunas, tipografia reduzida
- **Mobile** (≤ 480px) — Galeria em 1 coluna, layout vertical otimizado

## Sobre a Mestra Gislaine Wahbe

Ainda criança, a Mestra Gislaine Wahbe foi consagrada na cachoeira por sua sábia Avó Sinhá. Desde então, muitas pessoas a buscam para receber a sua benção.

Com mais de **15 anos de atividade espiritual** no espaço UCCAI Goiânia, seu trabalho como benzedeira é consagrado em Goiânia e em todo o Brasil. Ela é responsável pela formação e consagração de outros benzedeiros através do **Curso Benzeção do Cantuá**.

Autora de mais de 500 páginas de mensagens espirituais, incluindo o livro **"Sou Diamante de Luz"**, **"Os 30 Portais Xamânicos"** e ferramentas exclusivas como o **"Mapa Ascensional: Diagnóstico da Alma"**.

> *"Seja luz para o mundo e não espere que o mundo seja luz para você."*
> — Gislaine Regis Wahbe

---

&copy; 2026 Benzeção Sagrada do Cantuá. Todos os direitos reservados.
