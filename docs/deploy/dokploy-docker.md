# Deploy — Dokploy + Docker

---

## Arquivos de Deploy

### Dockerfile
```dockerfile
FROM nginx:alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/
COPY index.html benzecao-registrar.html cadastro.html registro.html style.css script.js cadastro.js /usr/share/nginx/html/
COPY images/ /usr/share/nginx/html/images/
COPY video/ /usr/share/nginx/html/video/
RUN mkdir -p /usr/share/nginx/html/benzecao \
    && ln -s ../index.html /usr/share/nginx/html/benzecao/index.html \
    && ln -s ../benzecao-registrar.html /usr/share/nginx/html/benzecao/benzecao-registrar.html \
    && ln -s ../cadastro.html /usr/share/nginx/html/benzecao/cadastro.html \
    && ln -s ../registro.html /usr/share/nginx/html/benzecao/registro.html \
    && ln -s ../style.css /usr/share/nginx/html/benzecao/style.css \
    && ln -s ../script.js /usr/share/nginx/html/benzecao/script.js \
    && ln -s ../cadastro.js /usr/share/nginx/html/benzecao/cadastro.js \
    && ln -s ../images /usr/share/nginx/html/benzecao/images \
    && ln -s ../video /usr/share/nginx/html/benzecao/video
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### nginx.conf
- **Gzip:** HTML, CSS, JS, SVG (comprime ~70%)
- **Cache mídia:** 30 dias (`immutable`) para mp4, jpg, png, gif, webp, svg
- **Cache código:** 7 dias para CSS, JS
- **Compatibilidade:** a app roda na raiz `/`, mas tambem fica espelhada em `/benzecao/` para sobreviver a proxies antigos. `/cadastro.html` e `/registro.html` continuam redirecionando para `/benzecao-registrar.html`
- **Fallback:** `try_files $uri $uri/ /index.html`

### .dockerignore
Exclui: `.git`, `.DS_Store`, `docs/`, `video/nao-vou-usar/`, `*.md`, `node_modules`

---

## Configuração no Dokploy

| Campo | Valor |
|-------|-------|
| **Build Type** | Dockerfile |
| **Dockerfile Path** | `./Dockerfile` |
| **Branch** | `main` |
| **Host** | mestragi.com (ou Generate Domain) |
| **Path** | `/` |
| **Container Port** | `80` |
| **HTTPS** | Ativado (Let's Encrypt automático) |
| **Environment** | Nenhuma variável (site 100% estático) |
| **Auto Deploy** | Recomendado ativar |
| **Resources** | 256 MB RAM, 0.5 CPU (mínimo suficiente) |
| **Health Check** | Path `/` — HTTP 200 |

---

## Fluxo de Deploy

```
1. Alterar código localmente
2. git add <arquivos>
3. git commit -m "mensagem"
4. git push origin main
5. Dokploy: clicar "Deploy" (ou automático se Auto Deploy ativo)
```

## Rotas Oficiais e Legadas

- URL principal do site: `https://mestragi.com/`
- URL canônica do cadastro: `https://mestragi.com/benzecao-registrar.html`
- URL legada: `https://mestragi.com/cadastro.html` → redireciona para a canônica
- URL legada: `https://mestragi.com/registro.html` → redireciona para a canônica
- URL legada de deploy: `https://mestragi.com/benzecao` → deve idealmente redirecionar para `/`, mas o build agora tambem funciona em `https://mestragi.com/benzecao/` se o proxy antigo ainda estiver ativo

## Criar Nova Tag
```bash
git tag v1.X main
git push origin refs/tags/v1.X
```

## Se o Deploy Falhar
1. Verificar se o `Dockerfile` está no repositório (`git status`)
2. Verificar se o `.dockerignore` não está excluindo arquivos necessários
3. Verificar logs no painel do Dokploy
4. Erro "no such file or directory" = arquivo não foi pushado pro GitHub

---

## Notas Importantes

- O deploy clona o repo do GitHub. Alterações locais que não foram pushadas **não existem** no Dokploy.
- Vídeos grandes tornam o clone lento. Sempre comprimir antes de comitar (ver [videos.md](../arquitetura/videos.md)).
- O `.dockerignore` evita que `.git/` (~120 MB) entre no container. **Não deletar.**
- Não precisa de variáveis de ambiente — o site é 100% estático.
- Para banco de dados futuro: criar serviço separado no Dokploy e conectar via env var.
- Depois de publicar HTML/JS, faça purge do cache no Cloudflare ou CDN equivalente para evitar servir versão antiga do modal.
