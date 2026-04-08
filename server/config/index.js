/**
 * Shared AWS S3 and Google OAuth client instances.
 * All credentials are read exclusively from environment variables.
 */
const { S3Client } = require('@aws-sdk/client-s3');
const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

module.exports = { googleClient, s3Client };
