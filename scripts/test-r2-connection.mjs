#!/usr/bin/env node
/**
 * Test R2 Connection
 * 
 * Run with: node scripts/test-r2-connection.mjs
 * 
 * This script tests if R2 credentials are valid and the endpoint is reachable.
 */

import { S3Client, ListBucketsCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env.local
dotenv.config({ path: join(__dirname, '../.env.local') });

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME;
const NEXT_PUBLIC_R2_DOMAIN = process.env.NEXT_PUBLIC_R2_DOMAIN;

console.log('🔍 Checking R2 Configuration...\n');

// Check if all required env vars are set
const missing = [];
if (!R2_ACCOUNT_ID) missing.push('R2_ACCOUNT_ID');
if (!R2_ACCESS_KEY_ID) missing.push('R2_ACCESS_KEY_ID');
if (!R2_SECRET_ACCESS_KEY) missing.push('R2_SECRET_ACCESS_KEY');
if (!R2_BUCKET_NAME) missing.push('R2_BUCKET_NAME');

if (missing.length > 0) {
  console.error('❌ Missing required environment variables:');
  missing.forEach(v => console.error(`   - ${v}`));
  process.exit(1);
}

console.log('✅ All required environment variables are set');
console.log(`   Account ID: ${R2_ACCOUNT_ID}`);
console.log(`   Access Key: ${R2_ACCESS_KEY_ID.substring(0, 8)}...`);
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

// Test 1: List buckets (proves credentials work)
try {
  console.log('Test 1: Listing buckets...');
  const listCommand = new ListBucketsCommand({});
  const response = await r2Client.send(listCommand);
  console.log('✅ Connection successful!');
  console.log(`   Found ${response.Buckets?.length || 0} bucket(s)`);
  
  if (response.Buckets && response.Buckets.length > 0) {
    response.Buckets.forEach(bucket => {
      console.log(`   - ${bucket.Name}`);
    });
  }
  
  // Check if our bucket exists
  const bucketExists = response.Buckets?.some(b => b.Name === R2_BUCKET_NAME);
  if (bucketExists) {
    console.log(`✅ Bucket '${R2_BUCKET_NAME}' exists\n`);
  } else {
    console.log(`⚠️  Warning: Bucket '${R2_BUCKET_NAME}' not found in account\n`);
  }
} catch (error) {
  console.error('❌ Failed to list buckets:');
  console.error(`   ${error.message}`);
  if (error.Code) console.error(`   Error Code: ${error.Code}`);
  process.exit(1);
}

// Test 2: Try to upload a small test file
try {
  console.log('Test 2: Uploading test file...');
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
  console.log(`   Key: ${testKey}`);
  
  if (NEXT_PUBLIC_R2_DOMAIN) {
    const publicUrl = `${NEXT_PUBLIC_R2_DOMAIN}/${testKey}`;
    console.log(`   Public URL: ${publicUrl}`);
  }
  
  console.log('\n✅ All tests passed! R2 is configured correctly.');
} catch (error) {
  console.error('❌ Failed to upload test file:');
  console.error(`   ${error.message}`);
  if (error.Code) console.error(`   Error Code: ${error.Code}`);
  process.exit(1);
}
