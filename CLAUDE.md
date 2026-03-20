# Benzeção Sagrada do Cantuá - Site

## Sobre o Projeto
Site estático da "Benzeção Sagrada do Cantuá" com a Mestra Gislaine Wahbe. Landing page + página de cadastro para serviço espiritual de benzeção.

**IMPORTANTE: Leia `docs/README.md` para o índice completo da documentação.** Antes de alterar código, leia `docs/historico/licoes-aprendidas.md` — contém erros já cometidos e como evitar.

## Stack
- HTML5 + CSS3 + JavaScript vanilla (sem frameworks)
- Google Fonts: Cinzel (títulos) + Inter (corpo)
- Paleta: verde escuro (#1A3025) e dourado (#CFA65B)
- Deploy: Docker (nginx:alpine) no Dokploy → mestragi.com

## Estrutura (arquitetura multi-seção)
```
index.html              → Redireciona para /benzecao/
pagina-principal/       → Redirect alternativo para /benzecao/
Dockerfile              → Build Docker com nginx:alpine (multi-seção)
nginx.conf              → Gzip, cache, redirects /benzecao/ → /benzecao/
.dockerignore           → Exclui .git, docs, *.md, node_modules

benzecao/               → SEÇÃO PRINCIPAL (landing page + cadastro)
  index.html            → Landing page da benzeção
  cadastro.html         → Página de cadastro/inscrição
  style.css             → Estilos responsivos (breakpoints: 768px, 480px)
  script.js             → Scroll-scrubbing, phone mask, formulário
  cadastro.js           → Lógica do cadastro (geolocalização, companions)
  images/               → Galeria (10 fotos, formatos jpg/webp/avif) + posters
  video/                → 3 vídeos otimizados (mp4 + webm)
  doc/                  → Docs de estratégia de lançamento

acesso-adm/             → SEÇÃO ADMIN (painel administrativo)
  index.html            → Página de login/admin
  script.js             → Lógica do painel
  style.css             → Estilos do painel
  assets/               → Imagens do painel

docs/README.md          → ÍNDICE DA DOCUMENTAÇÃO (comece por aqui!)
docs/arquitetura/       → Como vídeos, imagens e arquivos funcionam
docs/deploy/            → Docker, Dokploy, nginx
docs/historico/         → Changelog + lições aprendidas (LEIA ANTES DE ALTERAR)
docs/design/            → Cores, fontes, breakpoints
docs/agente-ia/         → System prompt, base de conhecimento, arquitetura RAG
```

## Vídeos (como funcionam)
- **video1.mp4** (8 MB) + **video1.webm**: Hero — autoplay nativo, poster, preload="metadata"
- **video2.mp4** (2.8 MB): Scroll-scrubbing — controlado por JS com sistema de fases (off/preload/active), quantização de seeks e bounds pré-calculados. PRECISA de keyframes frequentes (-g 15)
- **video3.mp4** (2 MB) + **video3.webm**: Atmosfera — carregamento lazy via IntersectionObserver (data-deferred-video). NÃO usar autoplay direto (carrega sob demanda)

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
- Chave localStorage `currentBenzecaoPhone` é usada entre benzecao/index.html e benzecao/cadastro.html

## Tags (versionamento)
- Formato obrigatório: `vX.Y - Descrição da mudança` (ex: `v1.7 - Adicionar formulário de contato`)
- Só criar tags quando o usuário pedir explicitamente
- Última tag: v2.1

## Repositório
https://github.com/gislaineregisw-lab/benzecao-rafael
