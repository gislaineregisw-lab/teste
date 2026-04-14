FROM nginx:alpine

# Remove a config padrão do nginx
RUN rm /etc/nginx/conf.d/default.conf

# Copia nossa config customizada
COPY nginx.conf /etc/nginx/conf.d/
COPY docker-entrypoint.d/40-generate-app-config.sh /docker-entrypoint.d/40-generate-app-config.sh

# Copia os arquivos do site na raiz do nginx
COPY index.html benzecao-registrar.html cadastro.html registro.html politica-privacidade.html sitemap.xml robots.txt style.css script.js cadastro.js /usr/share/nginx/html/
COPY images/ /usr/share/nginx/html/images/
COPY video/ /usr/share/nginx/html/video/

# Espelha a aplicacao em /benzecao/ para sobreviver a deploys antigos
# que ainda estejam publicados em subpasta no proxy externo.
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
    && ln -s ../politica-privacidade.html /usr/share/nginx/html/benzecao/politica-privacidade.html \
    && ln -s ../images /usr/share/nginx/html/benzecao/images \
    && ln -s ../video /usr/share/nginx/html/benzecao/video

# Porta 80 (padrão nginx)
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
