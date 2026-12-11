module.exports = {
  apps: [
    {
      name: "3dhub-web",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      cwd: __dirname,
      env: { NODE_ENV: "production" },
      restart_delay: 3000,
      max_restarts: 10,
      windowsHide: true,
    },
    {
      name: "3dhub-worker",
      script: "node_modules/tsx/dist/cli.mjs",
      args: "workers/printer-mqtt.ts",
      cwd: __dirname,
      env: { NODE_ENV: "production" },
      restart_delay: 5000,
      max_restarts: 20,
      windowsHide: true,
    },
  ],
};
