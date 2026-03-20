FROM nginx:alpine

# Remove a config padrão do nginx
RUN rm /etc/nginx/conf.d/default.conf

# Copia nossa config customizada
COPY nginx.conf /etc/nginx/conf.d/

# Copia a landing oficial na raiz e preserva os assets organizados
COPY index.html /usr/share/nginx/html/index.html
COPY benzecao/ /usr/share/nginx/html/benzecao/
COPY acesso-adm/ /usr/share/nginx/html/acesso-adm/

# Porta 80 (padrão nginx)
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
