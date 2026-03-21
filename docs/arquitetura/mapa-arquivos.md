# Mapa de Arquivos

O que cada arquivo faz e onde estão as partes críticas.

---

## Código Principal

| Arquivo | Função | Linhas críticas |
|---------|--------|----------------|
| `index.html` | Landing page | L19: hero video, L52: video2 scroll, L81: video3 atmosfera, L97-108: galeria, L114-156: formulário/modal |
| `style.css` | Estilos responsivos (567 linhas) | L93-103: `.video-section`, L105-116: `.hero-video`/`.bg-video`, L118-137: scroll container (350vh + sticky), L139-155: overlays |
| `script.js` | Interatividade | L7-13: phone mask, L23-84: scroll-scrubbing video2, L85+: form logic (send code, verify, localStorage) |
| `benzecao-registrar.html` | Página oficial de cadastro multi-step | Form com categorias (individual/grávida/bebê/família/amigos) |
| `cadastro.html` | Redirect legado | Encaminha para `benzecao-registrar.html` |
| `registro.html` | Redirect legado | Encaminha para `benzecao-registrar.html` |
| `cadastro.js` | Lógica avançada do cadastro | Geolocalização (ipapi.co → distância de Goiânia), companions dinâmicos, recurrence detection via localStorage |

---

## Deploy

| Arquivo | Função |
|---------|--------|
| `Dockerfile` | Build com nginx:alpine. Copia os arquivos do site da raiz |
| `nginx.conf` | Gzip para HTML/CSS/JS. Cache 30 dias para mídia, 7 dias para CSS/JS. Fallback para `/index.html` |
| `.dockerignore` | Exclui `.git/`, `docs/`, `video/nao-vou-usar/`, `*.md`, `node_modules` |

---

## Mídia

| Diretório | Conteúdo |
|-----------|----------|
| `video/video1.mp4` | Hero autoplay fallback (7.2 MB, 900p) |
| `video/video1.webm` | Hero autoplay preferencial (3.4 MB) |
| `video/video2.mp4` | Scroll-scrubbing (1.8 MB, 720p, keyframes frequentes) |
| `video/video3.mp4` | Atmosfera autoplay fallback (1.0 MB, 720p) |
| `video/video3.webm` | Atmosfera autoplay preferencial (796 KB) |
| `images/hero-poster.jpg` | Poster do hero video |
| `images/video2-poster.jpg` | Poster do video2 |
| `images/video3-poster.jpg` | Poster do video3 |
| `images/2.jpg` | Imagem 2 da galeria (raiz) |
| `images/escolhidas-por-rafael/` | 9 fotos da galeria (1-10, exceto 2) |

---

## Documentação

| Diretório | Conteúdo |
|-----------|----------|
| `docs/README.md` | Índice mestre de toda a documentação |
| `docs/arquitetura/` | Como vídeos, imagens e arquivos funcionam |
| `docs/deploy/` | Docker, Dokploy, nginx |
| `docs/historico/` | Changelog e lições aprendidas |
| `docs/design/` | Cores, fontes, breakpoints |
| `docs/estrategia-lancamento/` | Produto, estratégia, plano pós-inscrição |

---

## APIs Externas

| API | Usado em | Finalidade | Fallback se falhar |
|-----|----------|-----------|-------------------|
| Google Fonts CDN | `index.html`, `benzecao-registrar.html` | Fontes Cinzel + Inter | Fonte do sistema |
| ipapi.co | `cadastro.js` | Geolocalização por IP (calcula distância de Goiânia pra oferecer formato online) | Default: presencial |

---

## Conexão entre Arquivos

```
index.html ──→ style.css (estilos)
           ──→ script.js (scroll-scrubbing, form)
           ──→ video/video1.webm|mp4, video2.mp4, video3.webm|mp4
           ──→ images/ (galeria + posters + avif/webp/jpg)
           ──→ benzecao-registrar.html (redirect após formulário)

benzecao-registrar.html ──→ style.css (mesmos estilos)
                        ──→ cadastro.js (form logic, geoloc)
                        ──→ localStorage: lê 'currentBenzecaoPhone' (salvo no index.html)

cadastro.html / registro.html ──→ redirecionam para benzecao-registrar.html

Dockerfile ──→ nginx.conf (config do servidor)
           ──→ Copia: *.html, *.css, *.js, favicon, images/, video/
```

> **IMPORTANTE:** `currentBenzecaoPhone` no localStorage é a ponte entre `index.html` e `benzecao-registrar.html`. Se mudar essa chave, atualize os dois arquivos.
