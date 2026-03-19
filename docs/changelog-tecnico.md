# Changelog Técnico — Benzeção Sagrada do Cantuá

> Este documento é a referência central do projeto. Se você é uma IA ou dev começando a trabalhar aqui, leia este arquivo inteiro antes de fazer qualquer alteração.

**Última atualização:** 2026-03-18
**Versão atual:** v1.4
**Repositório:** https://github.com/gislaineregisw-lab/benzecao-rafael
**Deploy:** Dokploy (Docker + nginx:alpine) → mestragi.com

---

## 1. Histórico de Alterações

| Tag | Commit | O que foi feito | Por quê |
|-----|--------|-----------------|---------|
| — | `e2e3baa` | Commit inicial do site | Primeira versão |
| — | `5a5ead6` | CLAUDE.md e README | Documentação |
| — | `23cd25d` | URL do repositório | Correção |
| — | `4296601` | README completo | Documentação |
| — | `f1c8150` | Galeria com 10 fotos reais | Conteúdo visual |
| v1.0 | `e0e876a` | Dockerfile, nginx.conf, .dockerignore, cadastro.html/js | Deploy no Dokploy |
| v1.1 | `978d4d7` | Comprimir imagens + lazy-load vídeos + poster hero | Performance: 68MB→2MB carga inicial |
| v1.2 | `0094399` | Poster video3, comprimir video3, rootMargin 600px | Seção video3 carregava lenta |
| v1.3 | `cd52293` | Comprimir video2 com keyframes, poster, rootMargin 800px | Scroll-scrubbing não funcionava |
| v1.4 | `4bc3dc8` | Restaurar autoplay video3, remover Observer bugado | Video3 congelado como foto |

---

## 2. Arquitetura dos Vídeos

### Video1 — Hero (autoplay)
- **Arquivo:** `video/video1.mp4`
- **Tamanho:** 19 MB (NÃO foi comprimido — é o primeiro elemento visual)
- **Specs:** 1920x1080, H.264, 30fps, 8 segundos, com áudio (muted no HTML)
- **Como carrega:**
  ```html
  <video autoplay loop muted playsinline preload="metadata" poster="images/hero-poster.jpg">
  ```
- **Comportamento:** Autoplay nativo. Poster (196 KB) aparece enquanto o vídeo baixa.
- **Localização no HTML:** `index.html` linhas 18-22

### Video2 — Scroll-Scrubbing
- **Arquivo:** `video/video2.mp4`
- **Tamanho:** 1.8 MB (comprimido de 10 MB original em `video2_original.mp4`)
- **Specs:** 1280x720, H.264, 30fps, 8 segundos, SEM áudio, **keyframe a cada 15 frames (0.5s)**
- **Como carrega:**
  ```html
  <video id="video2" muted playsinline preload="none" poster="images/video2-poster.jpg">
  ```
- **Comportamento:** NÃO tem autoplay. Carregado via Intersection Observer (rootMargin 800px). O `currentTime` do vídeo é controlado pela posição do scroll do usuário, com lerp (suavização).
- **Localização no HTML:** `index.html` linhas 52-54
- **Lógica JS:** `script.js` linhas 23-84
- **CSS crítico:** Container tem `height: 350vh` e vídeo tem `position: sticky` (`style.css` linhas 118-137)

#### Como funciona o scroll-scrubbing:
1. Container `#scroll-video-container-1` tem 350vh de altura
2. Vídeo fica `sticky` no topo enquanto o container rola
3. JS calcula a fração do scroll (0 a 1) dentro do container
4. `targetTime = fração * video.duration`
5. `renderScrub()` usa requestAnimationFrame + lerp para suavizar

### Video3 — Atmosfera (autoplay)
- **Arquivo:** `video/video3.mp4`
- **Tamanho:** 1.0 MB (comprimido de 9.7 MB original em `video3_original.mp4`)
- **Specs:** 1280x720, H.264, 30fps, 8 segundos, SEM áudio
- **Como carrega:**
  ```html
  <video autoplay loop muted playsinline poster="images/video3-poster.jpg">
  ```
- **Comportamento:** Autoplay nativo simples. SEM preload="none", SEM Intersection Observer, SEM JS.
- **Localização no HTML:** `index.html` linhas 80-83

### Comando para comprimir vídeos futuros:
```bash
# Para vídeos de fundo (autoplay, com overlay por cima):
ffmpeg -i input.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset slow -an output.mp4

# Para vídeos com scroll-scrubbing (PRECISA de keyframes frequentes):
ffmpeg -i input.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset slow -g 15 -an output.mp4

# Para extrair poster (frame como imagem):
ffmpeg -i input.mp4 -ss 00:00:02 -frames:v 1 -q:v 3 -update 1 poster.jpg -y
```

---

## 3. Arquitetura das Imagens

### Galeria (10 imagens)
Todas foram redimensionadas para **800px de largura** (exibidas em ~250px na galeria).

| Imagem | Tamanho atual | Tamanho original | Caminho |
|--------|--------------|-----------------|---------|
| 1.jpg | 161 KB | 6.3 MB | `images/escolhidas-por-rafael/` |
| 2.png | 83 KB | 83 KB | `images/` (não foi alterada) |
| 3.JPG | 139 KB | 139 KB | `images/escolhidas-por-rafael/` |
| 4.jpg | 98 KB | 8.4 MB | `images/escolhidas-por-rafael/` |
| 5.JPEG | 210 KB | 763 KB | `images/escolhidas-por-rafael/` |
| 6.jpg | 140 KB | 5.2 MB | `images/escolhidas-por-rafael/` |
| 7.JPEG | 211 KB | 692 KB | `images/escolhidas-por-rafael/` |
| 8.JPEG | 188 KB | 481 KB | `images/escolhidas-por-rafael/` |
| 9.jpg | 82 KB | 7.6 MB | `images/escolhidas-por-rafael/` |
| 10.jpg | 187 KB | 187 KB | `images/escolhidas-por-rafael/` |

### Posters (extraídos dos vídeos)
| Poster | Tamanho | Usado em |
|--------|---------|----------|
| `images/hero-poster.jpg` | 196 KB | video1 (hero) |
| `images/video2-poster.jpg` | 257 KB | video2 (scroll) |
| `images/video3-poster.jpg` | 167 KB | video3 (atmosfera) |

### Comando para redimensionar imagens futuras:
```bash
# macOS (sips nativo):
sips --resampleWidth 800 -s formatOptions 80 imagem.jpg
```

---

## 4. Deploy no Dokploy

### Arquivos de deploy
- **`Dockerfile`** — nginx:alpine, copia apenas arquivos do site
- **`nginx.conf`** — Gzip para HTML/CSS/JS, cache 30 dias para mídia, 7 dias para CSS/JS
- **`.dockerignore`** — Ignora .git, docs/, vídeos não usados, .md

### Configuração no Dokploy
| Campo | Valor |
|-------|-------|
| Build Type | **Dockerfile** |
| Dockerfile Path | `./Dockerfile` |
| Branch | `main` |
| Host | mestragi.com (ou Generate Domain) |
| Path | `/` |
| Container Port | `80` |
| HTTPS | Ativado |
| Environment | Nenhuma variável (site 100% estático) |

### Como fazer deploy
1. Fazer as alterações no código
2. `git add` + `git commit` + `git push origin main`
3. No Dokploy, clicar **Deploy** (ou ativar Auto Deploy)

### Como criar nova tag
```bash
git tag v1.X main
git push origin refs/tags/v1.X
```

---

## 5. Lições Aprendidas (LEIA ANTES DE ALTERAR)

### NÃO remover autoplay do video3
O video3 é um vídeo de fundo atmosférico. Tentamos substituir `autoplay` por Intersection Observer para lazy-load, mas isso causou um bug de race condition: o evento `canplay` disparava quando a flag de visibilidade ainda era `false`, e o vídeo nunca dava play. Com apenas 1 MB, autoplay nativo é a solução correta. **NÃO adicionar JS de controle para este vídeo.**

### Video2 (scroll-scrubbing) PRECISA de keyframes frequentes
Scroll-scrubbing exige que o browser pule para qualquer ponto do vídeo instantaneamente. Sem keyframes frequentes, o browser precisa decodificar muitos frames e o seeking falha silenciosamente. **Sempre usar `-g 15` ao comprimir o video2.**

### Imagens da galeria devem ser max 800px
As imagens são exibidas em ~250px na galeria (CSS grid com minmax 250px). Imagens de 4000px+ são desperdício. **800px é o sweet spot** (cobre 2x o tamanho de exibição para telas retina).

### Sempre comprimir vídeos ANTES de comitar
Vídeos grandes (>5 MB) tornam o deploy no Dokploy lento (clone do repo demora). **Comprima com os comandos da seção 2 antes de fazer git add.**

### O .dockerignore é importante
Sem ele, o Docker copia o `.git/` (~120 MB) pro container. O `.dockerignore` evita isso. **Não deletar este arquivo.**

### NÃO usar `preload="none"` em vídeos pequenos (<2 MB)
Para vídeos pequenos, `preload="none"` adiciona complexidade (precisa de Observer JS) sem benefício real. Use `autoplay` nativo para vídeos muted pequenos.

### Formulário salva telefone no localStorage
O `index.html` salva o telefone como `currentBenzecaoPhone` no localStorage. O `cadastro.html` lê essa chave para identificar visitantes recorrentes. **Não mudar essa chave sem atualizar ambos os arquivos.**

---

## 6. Mapa de Arquivos

### Arquivos principais
| Arquivo | Função | Linhas críticas |
|---------|--------|----------------|
| `index.html` | Landing page | L19: hero video, L52: video2 scroll, L81: video3 atmosfera, L97-108: galeria, L114-156: formulário/modal |
| `style.css` | Estilos responsivos | L93-137: vídeos (sticky, overlay), L118-137: scroll container 350vh |
| `script.js` | Interatividade | L23-84: scroll-scrubbing video2, L85+: form logic |
| `cadastro.html` | Página de cadastro | Form multi-step com categorias |
| `cadastro.js` | Lógica do cadastro | Geolocalização (ipapi.co), companions dinâmicos |

### Arquivos de deploy
| Arquivo | Função |
|---------|--------|
| `Dockerfile` | Build com nginx:alpine |
| `nginx.conf` | Gzip, cache, fallback |
| `.dockerignore` | Exclui .git, docs, vídeos não usados |

### Mídia
| Diretório | Conteúdo |
|-----------|----------|
| `video/` | 3 vídeos ativos + 2 originais (_original.mp4) |
| `images/` | Posters dos vídeos + 2.png |
| `images/escolhidas-por-rafael/` | 9 fotos da galeria |

### Documentação
| Arquivo | Conteúdo |
|---------|----------|
| `CLAUDE.md` | Instruções do projeto para IAs |
| `README.md` | Documentação geral |
| `docs/produto.md` | Descrição do serviço/produto |
| `docs/changelog-tecnico.md` | **ESTE ARQUIVO** — referência técnica central |
| `docs/anotacao-do-rafael.md` | Notas de estratégia do Rafael |
| `docs/plano_pos_inscricao_fl.md` | Plano pós-inscrição |

---

## 7. Paleta de Cores e Fontes

| Variável CSS | Valor | Uso |
|-------------|-------|-----|
| `--color-primary` | `#1A3025` | Verde escuro (backgrounds, textos) |
| `--color-primary-light` | `#2c4f3e` | Verde claro (hover) |
| `--color-accent` | `#CFA65B` | Dourado (CTAs, destaques) |
| `--color-accent-hover` | `#b38b42` | Dourado hover |
| `--color-text` | `#333333` | Texto corpo |
| `--color-bg-white` | `#FFFFFF` | Fundo branco |
| `--color-bg-light` | `#F9F9F7` | Fundo off-white |

| Fonte | Variável | Uso |
|-------|----------|-----|
| Cinzel | `--font-serif` | Títulos, headlines |
| Inter | `--font-sans` | Corpo, botões, labels |

---

## 8. APIs Externas

| API | Usado em | Finalidade | Fallback |
|-----|----------|-----------|----------|
| Google Fonts CDN | index.html, cadastro.html | Fontes Cinzel + Inter | Sistema (serif/sans) |
| ipapi.co | cadastro.js | Geolocalização por IP (distância de Goiânia) | Default: presencial |

---

## 9. Breakpoints Responsivos

| Dispositivo | Breakpoint | Galeria | Tipografia |
|-------------|-----------|---------|------------|
| Desktop | > 768px | Grid auto-fill 250px | Tamanho padrão |
| Tablet | ≤ 768px | 2 colunas | Reduzida |
| Mobile | ≤ 480px | 1 coluna | Compacta |
