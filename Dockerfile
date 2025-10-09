FROM node:20

WORKDIR /app

# Install build dependencies for canvas and other native modules
RUN apt-get update && \
    apt-get install -y \
    python3 \
    make \
    g++ \
    pkg-config \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    libpixman-1-dev && \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY prisma ./prisma/

# Install ALL dependencies (including dev deps needed for build)
RUN npm ci

COPY . .

# Build the application
RUN npm run build

# Ensure main.js exists as a fallback (in case postbuild script fails)
RUN echo "require('./src/main.js');" > dist/main.js

# Remove dev dependencies after build to reduce image size
RUN npm prune --production

EXPOSE 3000

CMD ["npm", "start"]