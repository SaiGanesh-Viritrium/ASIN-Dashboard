const express = require('express');
const sql = require('mssql');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE || 'Reno_Demo',
  port: parseInt(process.env.DB_PORT) || 1433,
  options: {
    encrypt: false,
    trustServerCertificate: true,
    connectTimeout: 30000,
    requestTimeout: 60000
  }
};

let pool;
async function getPool() {
  if (!pool) {
    pool = await sql.connect(dbConfig);
    console.log('Connected to SQL Server');
  }
  return pool;
}

app.get('/api/asin-data', async (req, res) => {
  try {
    const months = parseInt(req.query.months) || 10;
    const db = await getPool();
    const result = await db.request()
      .input('months', sql.Int, months)
      .query(`
        SELECT a.reportDate, a.parentAsin, a.childAsin,
       a.browserSessions, a.mobileAppSessions, a.sessions,
       a.unitsOrdered, a.orderedProductSales,
       a.buyBoxPercentage, a.unitSessionPercentage,
       a.browserPageViews, a.mobileAppPageViews, a.pageViews,
       ad.itemID
FROM dbo.tblAmzChildAsinReport a
LEFT JOIN (
  SELECT ASIN, itemID, ROW_NUMBER() OVER (PARTITION BY ASIN ORDER BY reportDate DESC) as rn
  FROM dbo.tblAmzAdProductReportData
  WHERE itemID IS NOT NULL
) ad ON ad.ASIN = a.childAsin AND ad.rn = 1
WHERE a.reportDate >= DATEADD(MONTH, -@months, GETDATE())
ORDER BY a.reportDate DESC
      `);
    res.json(result.recordset);
  } catch (err) {
    console.error('DB Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/health', async (req, res) => {
  try {
    const db = await getPool();
    await db.request().query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});