FROM nginx:alpine

# Remove a config padrão do nginx
RUN rm /etc/nginx/conf.d/default.conf

# Copia nossa config customizada
COPY nginx.conf /etc/nginx/conf.d/

# Copia os arquivos do site (apenas o necessário)
COPY index.html /usr/share/nginx/html/
COPY cadastro.html /usr/share/nginx/html/
COPY style.css /usr/share/nginx/html/
COPY script.js /usr/share/nginx/html/
COPY cadastro.js /usr/share/nginx/html/
COPY images/ /usr/share/nginx/html/images/
COPY video/video1.mp4 /usr/share/nginx/html/video/
COPY video/video2.mp4 /usr/share/nginx/html/video/
COPY video/video3.mp4 /usr/share/nginx/html/video/

# Porta 80 (padrão nginx)
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
