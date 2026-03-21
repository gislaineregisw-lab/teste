# Mapa de Arquivos

O que cada arquivo faz e onde estão as partes críticas.

---

## Código Principal

| Arquivo | Função | Linhas críticas |
|---------|--------|----------------|
| `index.html` | Landing page | L19: hero video, L52: video2 scroll, L81: video3 atmosfera, L97-108: galeria, L114-156: formulário/modal |
| `app-config.js` | Configuração pública gerada em runtime | URL do Apps Script carregada antes dos scripts principais |
| `style.css` | Estilos responsivos (567 linhas) | L93-103: `.video-section`, L105-116: `.hero-video`/`.bg-video`, L118-137: scroll container (350vh + sticky), L139-155: overlays |
| `script.js` | Interatividade | Modal OTP, envio/verificação do código, gravação da sessão protegida |
| `benzecao-registrar.html` | Página oficial de cadastro multi-step | Form com categorias (individual/grávida/bebê/família/amigos) |
| `cadastro.html` | Redirect legado | Encaminha para `benzecao-registrar.html` |
| `registro.html` | Redirect legado | Encaminha para `benzecao-registrar.html` |
| `cadastro.js` | Lógica avançada do cadastro | Geolocalização, recorrência, validação do token de acesso e envio final ao Apps Script |

---

## Deploy

| Arquivo | Função |
|---------|--------|
| `Dockerfile` | Build com nginx:alpine + geração de `app-config.js` em runtime |
| `nginx.conf` | Gzip, cache de mídia/código e `no-store` para `app-config.js` |
| `docker-entrypoint.d/40-generate-app-config.sh` | Gera `app-config.js` a partir de `BENZECAO_APPS_SCRIPT_URL` |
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
           ──→ app-config.js (config pública de runtime)
           ──→ script.js (scroll-scrubbing, form)
           ──→ video/video1.webm|mp4, video2.mp4, video3.webm|mp4
           ──→ images/ (galeria + posters + avif/webp/jpg)
           ──→ benzecao-registrar.html (redirect após formulário)

benzecao-registrar.html ──→ style.css (mesmos estilos)
                        ──→ app-config.js (mesma URL pública do Apps Script)
                        ──→ cadastro.js (form logic, geoloc)
                        ──→ sessionStorage: lê token, telefone e expiração da sessão validada

cadastro.html / registro.html ──→ redirecionam para benzecao-registrar.html

Dockerfile ──→ nginx.conf (config do servidor)
           ──→ entrypoint gera app-config.js com env do Dokploy
           ──→ Copia: *.html, *.css, *.js, images/, video/
```

> **IMPORTANTE:** a URL do Apps Script agora sai de `app-config.js`, e a ponte de acesso entre as páginas fica em `sessionStorage` (`benzecaoAccessToken`, `benzecaoAccessPhone`, `benzecaoAccessExpiresAt`).
