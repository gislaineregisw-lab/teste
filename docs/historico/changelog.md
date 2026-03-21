# Changelog — Histórico de Versões

---

## Tags e Commits

| Tag | Commit | Data | O que foi feito | Por quê |
|-----|--------|------|-----------------|---------|
| — | `e2e3baa` | 2026-03-18 | Commit inicial do site | Primeira versão |
| — | `5a5ead6` | 2026-03-18 | CLAUDE.md | Documentação do projeto |
| — | `23cd25d` | 2026-03-18 | URL do repositório | Correção no CLAUDE.md |
| — | `4296601` | 2026-03-18 | README completo | Documentação geral |
| — | `f1c8150` | 2026-03-18 | Galeria com 10 fotos reais | Conteúdo visual escolhido por Rafael |
| v1.0 | `e0e876a` | 2026-03-18 | Dockerfile, nginx.conf, .dockerignore, cadastro.html/js | Deploy no Dokploy |
| v1.1 | `978d4d7` | 2026-03-18 | Comprimir imagens + lazy-load vídeos + poster hero | Performance: 68 MB → 2 MB carga inicial |
| v1.2 | `0094399` | 2026-03-18 | Poster video3, comprimir video3 (9.7→1 MB), rootMargin 600px | Seção video3 carregava lenta |
| v1.3 | `cd52293` | 2026-03-18 | Comprimir video2 (10→1.8 MB) com keyframes, poster, rootMargin 800px | Scroll-scrubbing não funcionava |
| v1.4 | `4bc3dc8` | 2026-03-18 | Restaurar autoplay video3, remover Observer com bug | Video3 congelado como foto |
| v1.5 | `dc9180d` | 2026-03-18 | Documentação técnica completa | Facilitar trabalho futuro |
| v2.1 | `c419b12` | 2026-03-20 | Arquitetura multi-seção v2.1, painel adm, scroll-scrubbing melhorado | Evolução do site |
| v3.0 | — | 2026-03-20 | Simplificar estrutura: benzecao/ → raiz, remover acesso-adm/, pagina-principal/, docs/agente-ia/ | Estrutura flat mais simples e direta |
| v3.3 | — | 2026-03-21 | URL canônica `benzecao-registrar.html`, redirects legados, OTP bloqueado sem fallback permissivo | Corrigir 404 em produção e impedir avanço com código inválido |
| — | — | 2026-03-21 | Compatibilidade extra para deploy em `/benzecao/` com assets, cadastro e OTP funcionando tambem em subpasta | Blindar a producao enquanto o Dokploy/Cloudflare ainda podem servir a app no path antigo |
| — | — | 2026-03-21 | `app-config.js` em runtime, env no Dokploy e Script Properties no Apps Script | Centralizar configuracao e tirar chaves do codigo do frontend |

---

## Resumo das Otimizações de Performance

| Item | Antes | Depois | Redução |
|------|-------|--------|---------|
| Imagens da galeria | 29.5 MB | 1.5 MB | 95% |
| Video2 (scroll) | 10 MB | 1.8 MB | 82% |
| Video3 (atmosfera) | 9.7 MB | 1.0 MB | 90% |
| Carga inicial total | ~68 MB | ~2 MB | **97%** |

---

## Como Adicionar Novas Entradas

Ao fazer alterações significativas, adicione uma linha na tabela acima com:
- Tag (se criou uma)
- Hash do commit
- Data
- O que foi feito
- Por quê (motivação)
