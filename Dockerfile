FROM nginx:alpine

# Remove a config padrão do nginx
RUN rm /etc/nginx/conf.d/default.conf

# Copia nossa config customizada
COPY nginx.conf /etc/nginx/conf.d/

# Copia os arquivos do site na raiz do nginx
COPY index.html benzecao-registrar.html cadastro.html registro.html style.css script.js cadastro.js /usr/share/nginx/html/
COPY images/ /usr/share/nginx/html/images/
COPY video/ /usr/share/nginx/html/video/

# Porta 80 (padrão nginx)
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
