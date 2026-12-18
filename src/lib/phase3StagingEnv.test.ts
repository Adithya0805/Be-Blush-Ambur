import test from 'node:test';
import assert from 'node:assert/strict';
import { assertSafeStagingEnv, extractSupabaseProjectRef } from './stagingEnv.js';

test('stagingEnv extracts project ref and rejects production URLs or mismatched refs', () => {
  assert.equal(
    extractSupabaseProjectRef('https://abcd1234xyz.supabase.co'),
    'abcd1234xyz'
  );

  // Returns configured: false when .env.test.local is empty/absent
  const empty = assertSafeStagingEnv({}, { VITE_SUPABASE_URL: 'https://prod123.supabase.co' });
  assert.equal(empty.configured, false);

  // Rejects when staging matches production ref
  assert.throws(
    () =>
      assertSafeStagingEnv(
        {
          STAGING_SUPABASE_REF: 'prod123',
          VITE_SUPABASE_URL: 'https://prod123.supabase.co',
          VITE_SUPABASE_ANON_KEY: 'anon',
        },
        { VITE_SUPABASE_URL: 'https://prod123.supabase.co' }
      ),
    /SAFETY ABORT/
  );

  // Rejects when STAGING_SUPABASE_REF does not match staging URL
  assert.throws(
    () =>
      assertSafeStagingEnv(
        {
          STAGING_SUPABASE_REF: 'wrongref',
          VITE_SUPABASE_URL: 'https://stg456.supabase.co',
          VITE_SUPABASE_ANON_KEY: 'anon',
        },
        { VITE_SUPABASE_URL: 'https://prod123.supabase.co' }
      ),
    /SAFETY ABORT/
  );

  // Accepts isolated staging config
  const valid = assertSafeStagingEnv(
    {
      STAGING_SUPABASE_REF: 'stg456',
      VITE_SUPABASE_URL: 'https://stg456.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'stg-anon',
      SUPABASE_SERVICE_ROLE_KEY: 'stg-sr',
      TEST_008_LIVE: 'true',
    },
    { VITE_SUPABASE_URL: 'https://prod123.supabase.co' }
  );
  assert.equal(valid.configured, true);
  assert.equal(valid.stagingRef, 'stg456');
  assert.equal(valid.has008Live, true);
});
