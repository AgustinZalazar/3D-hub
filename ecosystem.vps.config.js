// PM2 config para el VPS — solo corre el web, el worker va en la PC local
module.exports = {
  apps: [
    {
      name: "3dhub-web",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      cwd: __dirname,
      env_production: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      restart_delay: 3000,
      max_restarts: 10,
      windowsHide: true,
    },
  ],
};
