# Benzeção Sagrada do Cantuá - Site

## Sobre o Projeto
Site estático da "Benzeção Sagrada do Cantuá" com a Mestra Gislaine Wahbe. Landing page + página de cadastro para serviço espiritual de benzeção.

**IMPORTANTE: Leia `docs/changelog-tecnico.md` antes de fazer qualquer alteração.** Contém lições aprendidas, arquitetura dos vídeos e decisões técnicas críticas.

## Stack
- HTML5 + CSS3 + JavaScript vanilla (sem frameworks)
- Google Fonts: Cinzel (títulos) + Inter (corpo)
- Paleta: verde escuro (#1A3025) e dourado (#CFA65B)
- Deploy: Docker (nginx:alpine) no Dokploy → mestragi.com

## Estrutura
```
index.html              → Landing page principal
cadastro.html           → Página de cadastro/inscrição
style.css               → Estilos responsivos (breakpoints: 768px, 480px)
script.js               → Scroll-scrubbing, phone mask, formulário
cadastro.js             → Lógica do cadastro (geolocalização, companions)
Dockerfile              → Build Docker com nginx:alpine
nginx.conf              → Gzip, cache 30d mídia, 7d CSS/JS
.dockerignore           → Exclui .git, docs, vídeos não usados
images/                 → Galeria (10 fotos, max 800px) + posters dos vídeos
video/                  → 3 vídeos otimizados (video1/2/3.mp4)
docs/changelog-tecnico.md → REFERÊNCIA TÉCNICA CENTRAL (leia primeiro!)
docs/produto.md         → Descrição do serviço
```

## Vídeos (como funcionam)
- **video1.mp4** (19 MB): Hero — autoplay nativo, poster, preload="metadata"
- **video2.mp4** (1.8 MB): Scroll-scrubbing — controlado por JS (Intersection Observer + requestAnimationFrame). PRECISA de keyframes frequentes (-g 15)
- **video3.mp4** (1.0 MB): Atmosfera — autoplay nativo simples. NÃO adicionar JS para este vídeo (causa bugs)

## Deploy (Dokploy)
```bash
git add . && git commit -m "mensagem" && git push origin main
# Depois: Redeploy no painel do Dokploy
# Build Type: Dockerfile | Port: 80 | Path: /
```

## Avisos Críticos
- NÃO remover `autoplay` do video3 (causa race condition, vídeo congela)
- Video2 PRECISA de keyframes frequentes ao comprimir (`-g 15`)
- Imagens da galeria: max 800px largura (`sips --resampleWidth 800`)
- Comprimir vídeos ANTES de comitar (deploy lento com vídeos grandes)
- Chave localStorage `currentBenzecaoPhone` é usada entre index.html e cadastro.html

## Repositório
https://github.com/gislaineregisw-lab/benzecao-rafael
