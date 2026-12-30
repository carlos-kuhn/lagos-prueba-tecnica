FROM node:24-alpine

WORKDIR /app

# Se copian primero solo las dependencias: si cambia el código pero no package.json,
# Docker reutiliza la capa en caché y no reinstala todo
COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 5173
# --host 0.0.0.0: dentro del contenedor el servidor debe escuchar en todas las interfaces
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
