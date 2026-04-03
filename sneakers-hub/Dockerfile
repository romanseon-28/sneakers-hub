FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --production=false

# Copy source
COPY . .

# Build frontend + backend
RUN npm run build

# Expose port
EXPOSE 5000

# Start production server
ENV NODE_ENV=production
CMD ["node", "dist/index.cjs"]
