FROM node:18-alpine

# Instalar dependencias para Sharp e ferramentas úteis para o lab
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    curl \
    wget \
    netcat-openbsd \
    postgresql-client

WORKDIR /app

# Flag escondida no sistema de arquivos
RUN echo "FLAG{d0ck3r_f1l3_syst3m_4cc3ss}" > /flag.txt && \
    chmod 644 /flag.txt

# Criar arquivo de configuração "sensível"
RUN mkdir -p /etc/app && \
    echo "MASTER_KEY=FLAG{m4st3r_k3y_f0und}" > /etc/app/master.conf

COPY package*.json ./

RUN npm install --omit=dev

COPY . .

# Criar diretório de uploads
RUN mkdir -p /app/public/uploads && \
    chmod 777 /app/public/uploads

EXPOSE 3000

CMD ["node", "src/index.js"]
