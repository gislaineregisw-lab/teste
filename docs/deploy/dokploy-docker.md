# Deploy — Dokploy + Docker

## Arquivos de Deploy

### Dockerfile

```dockerfile
FROM nginx:alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/
COPY docker-entrypoint.d/40-generate-app-config.sh /docker-entrypoint.d/40-generate-app-config.sh
COPY index.html benzecao-registrar.html cadastro.html registro.html style.css script.js cadastro.js /usr/share/nginx/html/
COPY images/ /usr/share/nginx/html/images/
COPY video/ /usr/share/nginx/html/video/
RUN mkdir -p /usr/share/nginx/html/benzecao \
    && chmod +x /docker-entrypoint.d/40-generate-app-config.sh \
    && ln -s ../index.html /usr/share/nginx/html/benzecao/index.html \
    && ln -s ../benzecao-registrar.html /usr/share/nginx/html/benzecao/benzecao-registrar.html \
    && ln -s ../cadastro.html /usr/share/nginx/html/benzecao/cadastro.html \
    && ln -s ../registro.html /usr/share/nginx/html/benzecao/registro.html \
    && ln -s ../app-config.js /usr/share/nginx/html/benzecao/app-config.js \
    && ln -s ../style.css /usr/share/nginx/html/benzecao/style.css \
    && ln -s ../script.js /usr/share/nginx/html/benzecao/script.js \
    && ln -s ../cadastro.js /usr/share/nginx/html/benzecao/cadastro.js \
    && ln -s ../images /usr/share/nginx/html/benzecao/images \
    && ln -s ../video /usr/share/nginx/html/benzecao/video
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### nginx.conf

- gzip para HTML, CSS, JS e SVG
- cache de 30 dias para midia
- cache de 7 dias para CSS e JS
- `app-config.js` com `Cache-Control: no-store`
- compatibilidade com `/benzecao/`
- fallback para `/index.html`

### .dockerignore

Exclui `.git`, `.DS_Store`, `.env*`, `app-config.js`, `docs/`, `*.md`, `node_modules` e lixo local.

---

## Configuracao no Dokploy

| Campo | Valor |
|-------|-------|
| **Build Type** | Dockerfile |
| **Dockerfile Path** | `./Dockerfile` |
| **Branch** | `main` |
| **Host** | `mestragi.com` |
| **Path** | `/` |
| **Container Port** | `80` |
| **HTTPS** | Ativado |
| **Environment** | `BENZECAO_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec` |
| **Auto Deploy** | Recomendado |
| **Health Check** | `/` |

### Environment Settings

```env
BENZECAO_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec
```

O container gera `app-config.js` em runtime com essa URL. Se o Apps Script mudar, basta atualizar essa env e redeployar.

### Quando os scripts rodam

- `scripts/render-app-config.sh`: uso local e manual. Rode quando estiver trabalhando fora do Docker, antes de subir com `npx serve .`
- `docker-entrypoint.d/40-generate-app-config.sh`: uso do container. Roda automaticamente no start do container, antes do nginx subir
- no Dokploy isso acontece em todo deploy, redeploy ou restart do container

---

## Fluxo de Deploy

```bash
git add <arquivos>
git commit -m "mensagem"
git push origin main
```

Depois:

1. Dokploy: clicar **Deploy** ou aguardar auto deploy
2. se mudou HTML/JS: purgar cache/CDN
3. validar `https://mestragi.com/` e `https://mestragi.com/benzecao/`

---

## Rotas

- principal: `https://mestragi.com/`
- cadastro canonico: `https://mestragi.com/benzecao-registrar.html`
- legado: `/cadastro.html` -> `/benzecao-registrar.html`
- legado: `/registro.html` -> `/benzecao-registrar.html`
- compatibilidade: `/benzecao/` continua funcional

---

## Se o Deploy Falhar

1. confirmar que o `Dockerfile` e `docker-entrypoint.d/40-generate-app-config.sh` foram para o GitHub
2. confirmar que `BENZECAO_APPS_SCRIPT_URL` esta preenchido no Dokploy
3. verificar logs do container
4. verificar se `app-config.js` responde `200`
5. verificar se a CDN nao esta servindo HTML antigo

---

## Notas Importantes

- O Dokploy clona o GitHub. Arquivo local sem `git push` nao existe no deploy.
- O frontend nao deve mais ter URL hardcoded do Apps Script.
- `app-config.js` e gerado em runtime e nao deve ser versionado.
- Segredos da planilha, Evolution e webhooks ficam no Google Apps Script via Script Properties.
