# Secure Local PostgreSQL 19 Integration Test Runner
# Prompts for password securely in-terminal (NEVER stored in files or git).
# Target is strictly locked to 127.0.0.1:55432 / beblush_studio_test.

param(
  [switch]$SkipMigrations
)

$ErrorActionPreference = 'Stop'
$Psql = 'C:\Program Files\PostgreSQL\19\bin\psql.exe'
$env:PGHOST = '127.0.0.1'
$env:PGPORT = '55432'
$env:PGDATABASE = 'beblush_studio_test'
$env:PGUSER = 'beblush_test_admin'
$env:PGCLIENTENCODING = 'UTF8'

$SecurePw = Read-Host -Prompt 'Enter local PostgreSQL password for beblush_test_admin (127.0.0.1:55432)' -AsSecureString
$Bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecurePw)
try {
  $env:PGPASSWORD = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr)

  # 1. Strict identity verification gate
  $VerifySql = "SELECT current_database(), inet_server_port(), coalesce(inet_server_addr()::text, 'local'), version();"
  $VerifyOut = & $Psql -v ON_ERROR_STOP=1 -t -A -c $VerifySql
  Write-Host "Verified target: $VerifyOut"
  if ($VerifyOut -notmatch '^beblush_studio_test\|55432\|') {
    throw "SAFETY ABORT: Unexpected database or port: $VerifyOut"
  }

  # 2. Apply schema & contracts in dependency order (fail-fast ON_ERROR_STOP)
  $MigrationFiles = @(
    'docs\v3\sql\local-test\01_supabase_shim.sql',
    'supabase\migrations\001_phase1_requirements.sql',
    'supabase\migrations\002_salon_booking_schema.sql',
    'supabase\migrations\003_seed_salon_data.sql',
    'supabase\migrations\004_fix_multi_service_booking.sql',
    'supabase\migrations\005_customers_and_rls_fixes.sql',
    'supabase\migrations\006_fix_v_svc_rowtype.sql',
    'supabase\migrations\007_harden_booking_and_admin_rpcs.sql',
    'supabase\migrations\008_revoke_direct_booking_rpc.sql',
    'supabase\migrations\009_phase1_booking_engine_hardening.sql',
    'supabase\migrations\010_phase2_1_review_fixes.sql',
    'supabase\migrations\011_phase3_tx_cleanup_and_compat.sql',
    'supabase\migrations\012_phase3_4_idempotency_lock_order.sql',
    'docs\v3\sql\local-test\02_catalogue_publish_contracts.sql',
    'docs\v3\sql\admin_publish_catalogue_changes.proposal.sql',
    'docs\v3\sql\local-test\03_create_booking_request_v2.sql',
    'docs\v3\sql\local-test\04_admin_reschedule_booking.sql'
  )

  $Files = if ($SkipMigrations) {
    Write-Host 'Skipping migrations (testing already initialized database)...'
    @('docs\v3\sql\local-test\05_integration_and_concurrency_tests.sql')
  } else {
    $MigrationFiles + @('docs\v3\sql\local-test\05_integration_and_concurrency_tests.sql')
  }

  foreach ($File in $Files) {
    Write-Host "Applying $File ..."
    & $Psql -v ON_ERROR_STOP=1 -f $File
    if ($LASTEXITCODE -ne 0) {
      throw "SQL execution failed at $File (exit $LASTEXITCODE)"
    }
  }

  Write-Host "`nAll schema scripts and single-connection integration tests PASSED!" -ForegroundColor Green
} finally {
  [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr)
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
