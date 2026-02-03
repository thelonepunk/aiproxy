FROM node:20-slim

# Install system dependencies
# potrace requires make and gcc to build? No, usually available via apt.
# checking potrace package, it might need 'potrace' binary in system.
RUN apt-get update && apt-get install -y potrace && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./

RUN npm ci --only=production

COPY . .

# Environment variable for port
ENV PORT=8080

EXPOSE 8080

CMD [ "npm", "start" ]
