module.exports = {
  apps: [
    {
      name: 'divoom',
      script: './app.js',
      env: {
        PORT: 3010,
        NODE_ENV: 'production',
      },
    },
  ],
};
