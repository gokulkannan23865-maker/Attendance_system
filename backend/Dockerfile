FROM node:20-alpine

WORKDIR /app

# Install production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY src ./src

# Create data directory for runtime hardware config
RUN mkdir -p data

EXPOSE 5000

CMD ["npm", "start"]
