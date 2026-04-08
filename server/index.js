require('dotenv').config();

const express = require('express');
const cors = require('cors');
const asinRoutes = require('./routes/asinData');

const app = express();

// Allow requests from the GitHub Pages frontend (and localhost for dev)
const allowedOrigins = [
  'https://SaiGanesh-Viritrium.github.io',
  'http://localhost:3000',
];
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. curl, Postman)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: origin ${origin} not allowed`));
    }
  },
}));

app.use(express.json());

// Mount API routes
app.use('/api', asinRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});