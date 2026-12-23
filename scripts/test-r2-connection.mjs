#!/usr/bin/env node
/**
 * Test R2 Connection
 * 
 * Run with: node scripts/test-r2-connection.mjs
 * 
 * This script tests if R2 credentials are valid and the endpoint is reachable.
 * Make sure your .env.local file has the R2 credentials set.
 */

import { S3Client, ListBucketsCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env.local manually
const envPath = join(__dirname, '../.env.local');
let envContent;
try {
  envContent = readFileSync(envPath, 'utf-8');
} catch (err) {
  console.error('❌ Could not read .env.local file');
  console.error('   Make sure it exists at:', envPath);
  process.exit(1);
}

// Simple .env parser
const env = {};
envContent.split('\n').forEach(line => {
  line = line.trim();
  if (!line || line.startsWith('#')) return;
  const match = line.match(/^([A-Z_0-9]+)=["']?(.+?)["']?$/);
  if (match) {
    env[match[1]] = match[2].replace(/^["']|["']$/g, '');
  }
});

const R2_ACCOUNT_ID = env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = env.R2_BUCKET_NAME;
const NEXT_PUBLIC_R2_DOMAIN = env.NEXT_PUBLIC_R2_DOMAIN;

console.log('🔍 Checking R2 Configuration...\n');

// Check if all required env vars are set
const missing = [];
if (!R2_ACCOUNT_ID) missing.push('R2_ACCOUNT_ID');
if (!R2_ACCESS_KEY_ID) missing.push('R2_ACCESS_KEY_ID');
if (!R2_SECRET_ACCESS_KEY) missing.push('R2_SECRET_ACCESS_KEY');
if (!R2_BUCKET_NAME) missing.push('R2_BUCKET_NAME');

if (missing.length > 0) {
  console.error('❌ Missing required environment variables in .env.local:');
  missing.forEach(v => console.error(`   - ${v}`));
  process.exit(1);
}

// Check Access Key length
if (R2_ACCESS_KEY_ID.length !== 32) {
  console.error(`❌ R2_ACCESS_KEY_ID has wrong length: ${R2_ACCESS_KEY_ID.length} (should be 32)`);
  console.error(`   Current value: ${R2_ACCESS_KEY_ID}`);
  process.exit(1);
}

console.log('✅ All required environment variables are set');
console.log(`   Account ID: ${R2_ACCOUNT_ID}`);
console.log(`   Access Key: ${R2_ACCESS_KEY_ID.substring(0, 8)}... (length: ${R2_ACCESS_KEY_ID.length})`);
console.log(`   Secret Key: ${R2_SECRET_ACCESS_KEY.substring(0, 8)}... (length: ${R2_SECRET_ACCESS_KEY.length})`);
console.log(`   Bucket: ${R2_BUCKET_NAME}`);
console.log(`   Public Domain: ${NEXT_PUBLIC_R2_DOMAIN || '(not set)'}\n`);

// Create R2 client
const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

console.log('🌐 Testing R2 Connection...\n');

// Test: Try to upload a small test file (this proves write access works)
try {
  console.log('Test: Uploading test file to bucket...');
  const testKey = `test/connection-test-${Date.now()}.txt`;
  const testContent = 'R2 connection test from Rheirs';
  
  const putCommand = new PutObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: testKey,
    Body: Buffer.from(testContent),
    ContentType: 'text/plain',
  });
  
  await r2Client.send(putCommand);
  console.log('✅ Test file uploaded successfully!');
  console.log(`   Bucket: ${R2_BUCKET_NAME}`);
  console.log(`   Key: ${testKey}`);
  
  if (NEXT_PUBLIC_R2_DOMAIN) {
    const publicUrl = `${NEXT_PUBLIC_R2_DOMAIN}/${testKey}`;
    console.log(`   Public URL: ${publicUrl}`);
  }
  
  console.log('\n✅ R2 is configured correctly and uploads work!');
  console.log('   You can now upload profile banners and images.');
} catch (error) {
  console.error('❌ Failed to upload test file:');
  console.error(`   ${error.message}`);
  if (error.Code) console.error(`   Error Code: ${error.Code}`);
  if (error.Code === 'NoSuchBucket') {
    console.error(`\n   The bucket '${R2_BUCKET_NAME}' does not exist.`);
    console.error('   Create it in Cloudflare Dashboard → R2 → Create bucket');
  } else if (error.Code === 'AccessDenied') {
    console.error(`\n   The API token doesn't have write permission to '${R2_BUCKET_NAME}'.`);
    console.error('   Check token permissions in Cloudflare Dashboard → R2 → Manage R2 API Tokens');
  }
  process.exit(1);
}
