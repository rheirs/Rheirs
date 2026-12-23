/**
 * Test Background Upload Flow
 * 
 * Tests the presigned URL generation and R2 upload for profile backgrounds.
 * Run: node scripts/test-background-upload.mjs
 */

import { readFileSync } from 'fs'

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000'

// You'll need to replace this with a real session cookie from your browser
const SESSION_COOKIE = process.env.TEST_SESSION_COOKIE || ''

async function testBackgroundUpload() {
  console.log('🧪 Testing Background Upload Flow\n')
  console.log(`Base URL: ${BASE_URL}`)
  console.log(`Session: ${SESSION_COOKIE ? '✅ Provided' : '❌ Missing (set TEST_SESSION_COOKIE)'}\n`)

  if (!SESSION_COOKIE) {
    console.error('⚠️  Set TEST_SESSION_COOKIE environment variable with your session cookie')
    console.log('   Get it from: DevTools → Application → Cookies → sb-*-auth-token\n')
    return
  }

  // Step 1: Get presigned URL
  console.log('📝 Step 1: Requesting presigned URL...')
  
  const presignRequest = {
    fileName: 'test-background.jpg',
    fileSize: 1024 * 100, // 100KB
    fileType: 'image/jpeg',
    isNSFW: false,
  }

  try {
    const presignRes = await fetch(`${BASE_URL}/api/profile/background/presigned`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': SESSION_COOKIE,
      },
      body: JSON.stringify(presignRequest),
    })

    console.log(`   Status: ${presignRes.status} ${presignRes.statusText}`)

    if (!presignRes.ok) {
      const error = await presignRes.text()
      console.error(`   ❌ Failed to get presigned URL`)
      console.error(`   Error: ${error}\n`)
      return
    }

    const presignData = await presignRes.json()
    console.log(`   ✅ Got presigned URL`)
    console.log(`   Upload URL: ${presignData.uploadUrl.substring(0, 80)}...`)
    console.log(`   Public URL: ${presignData.publicUrl}`)
    console.log(`   Key: ${presignData.key}\n`)

    // Step 2: Upload to R2 (simulated - would need actual file)
    console.log('📤 Step 2: Uploading to R2...')
    console.log('   ⚠️  Skipping actual upload (needs real image file)')
    console.log('   In real flow:')
    console.log('   - Browser PUTs file to uploadUrl')
    console.log('   - Then POSTs publicUrl to /api/profile/background/confirm\n')

    console.log('✅ Presigned URL generation working!')
    console.log('\n📋 To test full upload from browser:')
    console.log('   1. Open browser DevTools (F12)')
    console.log('   2. Go to Network tab')
    console.log('   3. Try uploading a background image')
    console.log('   4. Check for failed requests (red text)')
    console.log('   5. Click failed request → Response tab for error details\n')

  } catch (error) {
    console.error('❌ Request failed:')
    console.error(`   ${error.message}\n`)
  }
}

testBackgroundUpload()
