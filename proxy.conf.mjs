// The API has no CORS, so the browser always talks to its own origin and the dev
// server forwards /api. FTASK_API_URL points it to another API.
export default {
  '/api': {
    target: process.env.FTASK_API_URL ?? 'http://localhost:8080',
    changeOrigin: true,
    secure: true,
  },
};
