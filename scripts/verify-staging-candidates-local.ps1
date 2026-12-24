# Verify Actual Staging Candidate Migrations (013–016) Against Isolated Local DB
# Target strictly locked to 127.0.0.1:55432 / beblush_studio_test (UTF8).
# Does NOT rerun migrations 001–012. Applies 013, 014, 015 and tests 016 inside
# a rolled-back transaction so local DB remains cleanly reusable.

$ErrorActionPreference = 'Stop'
$Psql = 'C:\Program Files\PostgreSQL\19\bin\psql.exe'
$HostAddr = '127.0.0.1'
$Port = '55432'
$Db = 'beblush_studio_test'
$User = 'beblush_test_admin'

$SecurePw = Read-Host -Prompt "Enter local PostgreSQL password for $User ($HostAddr`:$Port)" -AsSecureString
$Bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecurePw)
$TargetVerified = $false

try {
  $env:PGHOST = $HostAddr
  $env:PGPORT = $Port
  $env:PGDATABASE = $Db
  $env:PGUSER = $User
  $env:PGCLIENTENCODING = 'UTF8'
  $env:PGPASSWORD = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr)

  $VerifyOut = & $Psql -q -v ON_ERROR_STOP=1 -t -A -c "SELECT current_database() || '|' || inet_server_port() || '|' || host(inet_server_addr()) || '|' || current_setting('server_encoding');"
  if ($LASTEXITCODE -ne 0 -or $VerifyOut -notmatch '^beblush_studio_test\|55432\|(127\.0\.0\.1|::1)\|UTF8$') {
    throw "SAFETY ABORT: Unexpected target verification result: $VerifyOut"
  }
  $TargetVerified = $true
  Write-Host "Verified isolated target: $VerifyOut"

  $Files = @(
    'docs\v3\sql\staging-candidates\013_catalogue_publish_rpc.sql',
    'docs\v3\sql\staging-candidates\014_create_booking_request_v2.sql',
    'docs\v3\sql\staging-candidates\015_admin_reschedule_booking.sql',
    'docs\v3\sql\local-test\06_verify_staging_candidates.sql'
  )

  foreach ($File in $Files) {
    Write-Host "Executing $File ..."
    & $Psql -v ON_ERROR_STOP=1 -f $File
    if ($LASTEXITCODE -ne 0) {
      throw "Failed at $File (exit $LASTEXITCODE)"
    }
  }

  Write-Host "`nAll staging candidates (013–016) verified locally!" -ForegroundColor Green
} finally {
  if ($TargetVerified) {
    Write-Host "Target verified; 016 revocation test was rolled back inside SQL transaction."
  }
  [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr)
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
