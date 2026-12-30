// Утсан дээр app.json хэвээрээ. Вэб хувилбарыг дэд хаяг дээр (GitHub Pages) гаргахад л WEB_BASE өгнө: npm run build:web
module.exports = ({ config }) => (process.env.WEB_BASE ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE } } : config);
