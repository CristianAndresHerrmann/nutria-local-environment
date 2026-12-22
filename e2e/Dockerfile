# La versión de la imagen tiene que ser la misma que la de @playwright/test en
# package.json: trae los navegadores de esa versión.
FROM mcr.microsoft.com/playwright:v1.65.2-noble

WORKDIR /e2e

COPY package*.json ./
RUN npm ci

COPY playwright.config.js ./
COPY soporte ./soporte
COPY tests ./tests

CMD ["npm", "test"]
