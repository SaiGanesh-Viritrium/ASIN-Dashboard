require('dotenv').config();

const express = require('express');
const cors = require('cors');
const asinRoutes = require('./routes/asinData');

const app = express();

// Allow requests from the GitHub Pages frontend (and localhost for dev)
// NOTE: GitHub Pages always sends a lowercase origin regardless of repo name casing
const allowedOrigins = [
  'https://saiganesh-viritrium.github.io',
  'http://localhost:3000',
];
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. curl, Postman)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      // Return false (clean denial) instead of throwing — avoids 500 errors
      callback(null, false);
    }
  },
};
app.use(cors(corsOptions));
// Explicitly handle OPTIONS preflight for all routes (Express v5 requires regex, not '*')
app.options(/(.*)/, cors(corsOptions));

app.use(express.json());

// Mount API routes
app.use('/api', asinRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});