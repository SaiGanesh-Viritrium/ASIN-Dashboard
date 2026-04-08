/**
 * Route: GET /api/asin-data
 * Fetches and parses ASIN performance data from S3.
 */
const express = require('express');
const { GetObjectCommand } = require('@aws-sdk/client-s3');
const csv = require('csv-parser');
const { s3Client } = require('../config');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

/** Cleans numbers with commas, e.g. "1,000.5" → 1000.5 */
const cleanNumber = (val) => {
  if (!val) return 0;
  const num = Number(String(val).replace(/,/g, ''));
  return isNaN(num) ? 0 : num;
};

router.get('/asin-data', verifyToken, async (req, res) => {
  try {
    const command = new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: process.env.AWS_S3_OBJECT_KEY,
    });

    const s3Response = await s3Client.send(command);
    const results = [];

    s3Response.Body.pipe(csv({
      mapHeaders: ({ header }) => header.trim().replace(/^\uFEFF/, ''), // strip BOM
    }))
      .on('data', (row) => {
        let parsedDate = row.reportDate;
        if (parsedDate) {
          const d = new Date(parsedDate);
          if (!isNaN(d.getTime())) parsedDate = d.toISOString();
        }

        results.push({
          reportDate: parsedDate,
          parentAsin: row.parentAsin,
          childAsin: row.childAsin,
          browserSessions: cleanNumber(row.browserSessions),
          mobileAppSessions: cleanNumber(row.mobileAppSessions),
          sessions: cleanNumber(row.sessions),
          unitsOrdered: cleanNumber(row.unitsOrdered),
          orderedProductSales: cleanNumber(row.orderedProductSales),
          buyBoxPercentage: cleanNumber(row.buyBoxPercentage),
          unitSessionPercentage: cleanNumber(row.unitSessionPercentage),
          browserPageViews: cleanNumber(row.browserPageViews),
          mobileAppPageViews: cleanNumber(row.mobileAppPageViews),
          pageViews: cleanNumber(row.pageViews),
          itemID: row.itemID || null,
        });
      })
      .on('end', () => {
        const months = parseInt(req.query.months) || 10;
        const cutoffDate = new Date();
        cutoffDate.setMonth(cutoffDate.getMonth() - months);

        const filteredAndSorted = results
          .filter(r => new Date(r.reportDate) >= cutoffDate)
          .sort((a, b) => new Date(b.reportDate) - new Date(a.reportDate));

        res.json(filteredAndSorted);
      })
      .on('error', (error) => {
        console.error('CSV Parsing Error:', error);
        res.status(500).json({ error: 'Error parsing the CSV file' });
      });

  } catch (err) {
    console.error('S3 Error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

router.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

module.exports = router;
