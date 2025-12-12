FROM nginx:alpine

# Remove config padrao
RUN rm /etc/nginx/conf.d/default.conf

# Copia nossa config
COPY nginx.conf /etc/nginx/nginx.conf

# Cria diretorio para arquivos (demonstracao de directory listing)
RUN mkdir -p /var/www/files && \
    echo "Arquivo secreto 1" > /var/www/files/secret1.txt && \
    echo "FLAG{d1r3ct0ry_l1st1ng_3xp0s3d}" > /var/www/files/flag.txt && \
    echo "Configuracao de backup" > /var/www/files/config.bak

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
