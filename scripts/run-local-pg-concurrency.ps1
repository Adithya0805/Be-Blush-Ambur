# Real Multi-Connection PostgreSQL 19 Concurrency & Recovery Runner
# Executes TEST 06, 07, 08, 09, 15, 16 + durable cross-commit recovery using
# genuinely independent psql connections against 127.0.0.1:55432 ONLY.
# Prompts for password securely in-terminal (NEVER stored in files or git).

param(
  [string]$ReportPath = 'docs\v3\local-pg-concurrency-report.json',
  [switch]$RefreshRpcs
)

$ErrorActionPreference = 'Stop'
$Psql = 'C:\Program Files\PostgreSQL\19\bin\psql.exe'
$HostAddr = '127.0.0.1'
$Port = '55432'
$Db = 'beblush_studio_test'
$User = 'beblush_test_admin'

$SecurePw = Read-Host -Prompt "Enter local PostgreSQL password for $User ($HostAddr`:$Port)" -AsSecureString
$Bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecurePw)
$PlainPw = $null
$TargetVerified = $false

$Results = [System.Collections.Generic.List[object]]::new()

function Add-Result {
  param([string]$Id, [string]$Name, [bool]$Passed, [string]$Detail)
  $Results.Add([pscustomobject]@{ id = $Id; name = $Name; status = if ($Passed) { 'PASS' } else { 'FAIL' }; detail = $Detail })
  $Color = if ($Passed) { 'Green' } else { 'Red' }
  Write-Host ("[{0}] {1}: {2} - {3}" -f $(if ($Passed) { 'PASS' } else { 'FAIL' }), $Id, $Name, $Detail) -ForegroundColor $Color
}

function Invoke-PsqlQuery {
  param([string]$Sql)
  $env:PGHOST = $HostAddr; $env:PGPORT = $Port; $env:PGDATABASE = $Db; $env:PGUSER = $User
  $env:PGPASSWORD = $PlainPw; $env:PGCLIENTENCODING = 'UTF8'
  $Wrapped = "SET lock_timeout = '5s'; SET statement_timeout = '15s';`n$Sql"
  $PrevEap = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $Out = $Wrapped | & $Psql -q -v ON_ERROR_STOP=1 -t -A 2>&1
  } finally {
    $ErrorActionPreference = $PrevEap
  }
  return [pscustomobject]@{ exitCode = $LASTEXITCODE; output = ($Out -join "`n").Trim() }
}

function Start-PsqlWorker {
  param([string]$Sql)
  return Start-Job -ScriptBlock {
    param($PsqlPath, $H, $P, $D, $U, $Pw, $Query)
    $env:PGHOST = $H; $env:PGPORT = $P; $env:PGDATABASE = $D; $env:PGUSER = $U
    $env:PGPASSWORD = $Pw; $env:PGCLIENTENCODING = 'UTF8'
    $Wrapped = "SET lock_timeout = '5s'; SET statement_timeout = '15s';`n$Query"
    $Out = $Wrapped | & $PsqlPath -q -v ON_ERROR_STOP=1 -t -A 2>&1
    return [pscustomobject]@{ exitCode = $LASTEXITCODE; output = ($Out -join "`n").Trim() }
  } -ArgumentList $Psql, $HostAddr, $Port, $Db, $User, $PlainPw, $Sql
}

try {
  $PlainPw = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr)

  # Strict target safety verification
  $Verify = Invoke-PsqlQuery "SELECT current_database() || '|' || inet_server_port() || '|' || host(inet_server_addr()) || '|' || current_setting('server_encoding');"
  if ($Verify.exitCode -ne 0 -or $Verify.output -notmatch '^beblush_studio_test\|55432\|(127\.0\.0\.1|::1)\|UTF8$') {
    throw "SAFETY ABORT: Unexpected target verification result: $($Verify.output)"
  }
  $TargetVerified = $true
  Write-Host "Verified isolated target: $($Verify.output)"

  if ($RefreshRpcs) {
    foreach ($RpcFile in @(
      'docs\v3\sql\local-test\02_catalogue_publish_contracts.sql',
      'docs\v3\sql\admin_publish_catalogue_changes.proposal.sql',
      'docs\v3\sql\local-test\03_create_booking_request_v2.sql',
      'docs\v3\sql\local-test\04_admin_reschedule_booking.sql'
    )) {
      Write-Host "Refreshing RPC definition: $RpcFile ..."
      $env:PGHOST = $HostAddr; $env:PGPORT = $Port; $env:PGDATABASE = $Db; $env:PGUSER = $User
      $env:PGPASSWORD = $PlainPw; $env:PGCLIENTENCODING = 'UTF8'
      & $Psql -q -v ON_ERROR_STOP=1 -f $RpcFile
      if ($LASTEXITCODE -ne 0) { throw "Failed to refresh RPC file $RpcFile" }
    }
  }

  # Setup clean synthetic fixtures (committed for multi-connection visibility, cleaned in finally)
  $Setup = @"
INSERT INTO auth.users (id, email) VALUES
  ('11111111-1111-1111-1111-111111111111', 'admin.cc@beblush.local'),
  ('22222222-2222-2222-2222-222222222222', 'nonadmin.cc@beblush.local')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.admins (user_id, email, role) VALUES
  ('11111111-1111-1111-1111-111111111111', 'admin.cc@beblush.local', 'owner')
ON CONFLICT (user_id) DO NOTHING;
INSERT INTO public.categories (id, short_label, title, sort_order, published)
VALUES ('skincare', 'Skincare', 'Skin & Facials', 10, TRUE)
ON CONFLICT (id) DO NOTHING;
DELETE FROM public.catalogue_publish_requests WHERE request_id LIKE 'cc_%';
DELETE FROM public.bookings WHERE customer_phone IN ('9111111111','9222222222','9333333333');
DELETE FROM public.services WHERE id LIKE 'cc-%';
INSERT INTO public.services (
  id, category_id, category_label, subgroup_title, name, name_ta,
  price, price_display, is_onwards, booking_service_id, estimated_minutes,
  is_regular_essential, is_effective_pick, published, sort_order
) VALUES (
  'cc-edit-target', 'skincare', 'Skincare', 'Facials',
  'CC Edit Target', 'சிசி சேவை',
  1000, U&'\20B91,000', FALSE, 'hydrafacial', 60, TRUE, FALSE, TRUE, 10
);
"@
  $SetupRes = Invoke-PsqlQuery $Setup
  if ($SetupRes.exitCode -ne 0) { throw "Setup failed: $($SetupRes.output)" }

  $Rev = (Invoke-PsqlQuery 'SELECT to_char(updated_at AT TIME ZONE ''UTC'', ''YYYY-MM-DD"T"HH24:MI:SS.US"Z"'') FROM public.services WHERE id = ''cc-edit-target'';').output

  # TEST 06: Concurrent service editing (same revision) -> exactly 1 succeeds, 1 rejected
  $EditSqlA = @"
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SELECT public.admin_publish_catalogue_changes('cc_edit_a', jsonb_build_array(jsonb_build_object(
  'kind','update','id','cc-edit-target',
  'expected', jsonb_build_object('id','cc-edit-target','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','CC Edit Target','name_ta','சிசி சேவை','price',1000,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',60,'is_regular_essential',true,'is_effective_pick',false,'published',true,'sort_order',10,'revision_token','$Rev'),
  'after', jsonb_build_object('id','cc-edit-target','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','CC Edit Target','name_ta','சிசி சேவை','price',1200,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',60,'is_regular_essential',true,'is_effective_pick',false,'published',true,'sort_order',10)
)));
"@
  $EditSqlB = $EditSqlA.Replace('cc_edit_a', 'cc_edit_b').Replace('1200', '1400')
  $jA = Start-PsqlWorker $EditSqlA; $jB = Start-PsqlWorker $EditSqlB
  Wait-Job $jA, $jB | Out-Null
  $rA = Receive-Job $jA; $rB = Receive-Job $jB
  Remove-Job $jA, $jB
  $editWins = @($rA, $rB | Where-Object { $_.exitCode -eq 0 }).Count
  $editFails = @($rA, $rB | Where-Object { $_.exitCode -ne 0 -and $_.output -match 'CONFLICT|40001' }).Count
  $EditWinSql = if ($rA.exitCode -eq 0) { $EditSqlA } else { $EditSqlB }
  Add-Result 'TEST-06' 'Concurrent service editing' ($editWins -eq 1 -and $editFails -eq 1) "wins=$editWins conflicts=$editFails"

  # TEST 07: Concurrent duplicate service ID creation -> exactly 1 created
  $CreateSqlA = @"
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SELECT public.admin_publish_catalogue_changes('cc_create_a', jsonb_build_array(jsonb_build_object(
  'kind','create','id','cc-dup-svc',
  'after', jsonb_build_object('id','cc-dup-svc','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','CC Dup Service','price',900,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',30,'is_regular_essential',false,'is_effective_pick',false,'published',false,'sort_order',50)
)));
"@
  $CreateSqlB = $CreateSqlA.Replace('cc_create_a', 'cc_create_b')
  $jA = Start-PsqlWorker $CreateSqlA; $jB = Start-PsqlWorker $CreateSqlB
  Wait-Job $jA, $jB | Out-Null
  $rA = Receive-Job $jA; $rB = Receive-Job $jB
  Remove-Job $jA, $jB
  $cWins = @($rA, $rB | Where-Object { $_.exitCode -eq 0 }).Count
  $dupCount = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.services WHERE id = 'cc-dup-svc';").output
  Add-Result 'TEST-07' 'Concurrent duplicate ID creation' ($cWins -eq 1 -and $dupCount -eq 1) "wins=$cWins dbCount=$dupCount"

  # TEST 08: Concurrent capacity limit enforcement (349 -> max 350)
  $Existing = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.services;").output
  $Need = 349 - $Existing
  if ($Need -gt 0) {
    $PadSql = "INSERT INTO public.services (id, category_id, category_label, subgroup_title, name, price, price_display, is_onwards, booking_service_id, estimated_minutes, is_regular_essential, is_effective_pick, published, sort_order) SELECT 'cc-pad-' || g, 'skincare', 'Skincare', 'Facials', 'Pad Service ' || g, 500, 'Rs500', FALSE, 'hydrafacial', 30, FALSE, FALSE, FALSE, 500 + g FROM generate_series(1, $Need) AS g;"
    $null = Invoke-PsqlQuery $PadSql
  }
  $CapSqlA = $CreateSqlA.Replace('cc_create_a', 'cc_cap_a').Replace('cc-dup-svc', 'cc-cap-a')
  $CapSqlB = $CreateSqlA.Replace('cc_create_a', 'cc_cap_b').Replace('cc-dup-svc', 'cc-cap-b')
  $jA = Start-PsqlWorker $CapSqlA; $jB = Start-PsqlWorker $CapSqlB
  Wait-Job $jA, $jB | Out-Null
  $rA = Receive-Job $jA; $rB = Receive-Job $jB
  Remove-Job $jA, $jB
  $capTotal = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.services;").output
  $capWins = @($rA, $rB | Where-Object { $_.exitCode -eq 0 }).Count
  Add-Result 'TEST-08' 'Concurrent 350-record capacity enforcement' ($capWins -eq 1 -and $capTotal -le 350) "wins=$capWins total=$capTotal"

  # Remove capacity padding rows before running TEST-09 rollback test
  $null = Invoke-PsqlQuery "DELETE FROM public.services WHERE id LIKE 'cc-pad-%' OR id LIKE 'cc-cap-%';"

  # TEST 09: Atomic transaction rollback (valid ID 'cc-rb-1-ok' runs FIRST, invalid 'cc-rb-2-bad' fails SECOND)
  $RollbackSql = @"
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SELECT public.admin_publish_catalogue_changes('cc_rollback_01', jsonb_build_array(
  jsonb_build_object('kind','create','id','cc-rb-1-ok','after', jsonb_build_object('id','cc-rb-1-ok','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','Rollback Test OK','price',500,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',30,'is_regular_essential',false,'is_effective_pick',false,'published',false,'sort_order',90)),
  jsonb_build_object('kind','create','id','cc-rb-2-bad','after', jsonb_build_object('id','cc-rb-2-bad','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','Rollback Bad Price','price',-10,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',30,'is_regular_essential',false,'is_effective_pick',false,'published',false,'sort_order',91))
));
"@
  $rbRes = Invoke-PsqlQuery $RollbackSql
  $rbCount = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.services WHERE id IN ('cc-rb-1-ok','cc-rb-2-bad');").output
  $rbIdem = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.catalogue_publish_requests WHERE request_id = 'cc_rollback_01';").output
  $rbPass = ($rbRes.exitCode -ne 0) -and ($rbRes.output -match 'Numeric bounds violated|22023') -and ($rbCount -eq 0) -and ($rbIdem -eq 0)
  Add-Result 'TEST-09' 'Atomic publish rollback (valid first, invalid second)' $rbPass "exit=$($rbRes.exitCode) svcCount=$rbCount idemCount=$rbIdem"

  # TEST 15: Concurrent slot conflict (2 customers book same chair/date/hour)
  $Day = (Invoke-PsqlQuery "SELECT ((now() AT TIME ZONE 'Asia/Kolkata')::DATE + 3)::TEXT;").output
  $SlotPrice = [int](Invoke-PsqlQuery "SELECT price FROM public.services WHERE id = 'cc-edit-target';").output
  $BookSqlA = @"
SET ROLE service_role;
SELECT public.create_booking_request_v2('$Day'::DATE, 11::SMALLINT, 'salon', 1::SMALLINT, 'cc-edit-target', 'Guest A', '9111111111', '', ARRAY['cc-edit-target'], 'cc_slot_a', 'hash_slot_a', $SlotPrice, 60, jsonb_build_array(jsonb_build_object('id','cc-edit-target','price',$SlotPrice,'is_onwards',false,'estimated_minutes',60)));
"@
  $BookSqlB = $BookSqlA.Replace('Guest A','Guest B').Replace('9111111111','9222222222').Replace('cc_slot_a','cc_slot_b').Replace('hash_slot_a','hash_slot_b')
  $jA = Start-PsqlWorker $BookSqlA; $jB = Start-PsqlWorker $BookSqlB
  Wait-Job $jA, $jB | Out-Null
  $rA = Receive-Job $jA; $rB = Receive-Job $jB
  Remove-Job $jA, $jB
  $sWins = @($rA, $rB | Where-Object { $_.exitCode -eq 0 }).Count
  $slotRows = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.booking_slots WHERE date = '$Day'::DATE AND time = 11 AND chair = 'salon';").output
  Add-Result 'TEST-15' 'Concurrent slot conflict protection' ($sWins -eq 1 -and $slotRows -eq 1) "wins=$sWins slotRows=$slotRows"

  # TEST 16: Concurrent catalogue publish vs Booking V2 submission
  $Rev16 = (Invoke-PsqlQuery 'SELECT to_char(updated_at AT TIME ZONE ''UTC'', ''YYYY-MM-DD"T"HH24:MI:SS.US"Z"'') FROM public.services WHERE id = ''cc-edit-target'';').output
  $NewPrice16 = $SlotPrice + 500
  $Pub16 = @"
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SELECT public.admin_publish_catalogue_changes('cc_pub16', jsonb_build_array(jsonb_build_object(
  'kind','update','id','cc-edit-target',
  'expected', jsonb_build_object('id','cc-edit-target','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','CC Edit Target','name_ta','சிசி சேவை','price',$SlotPrice,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',60,'is_regular_essential',true,'is_effective_pick',false,'published',true,'sort_order',10,'revision_token','$Rev16'),
  'after', jsonb_build_object('id','cc-edit-target','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','CC Edit Target','name_ta','சிசி சேவை','price',$NewPrice16,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',90,'is_regular_essential',true,'is_effective_pick',false,'published',true,'sort_order',10)
)));
"@
  $Book16 = $BookSqlA.Replace('Guest A','Guest C').Replace('9111111111','9333333333').Replace('cc_slot_a','cc_book16').Replace('hash_slot_a','hash_book16').Replace('11::SMALLINT','15::SMALLINT')
  $jP = Start-PsqlWorker $Pub16; $jK = Start-PsqlWorker $Book16
  Wait-Job $jP, $jK | Out-Null
  $rP = Receive-Job $jP; $rK = Receive-Job $jK
  Remove-Job $jP, $jK
  # Booking MUST either commit strictly at ($SlotPrice, 60m) OR reject with CATALOGUE_CHANGED
  $bkCheck = (Invoke-PsqlQuery "SELECT coalesce((SELECT price_inr || ':' || estimated_minutes FROM public.bookings WHERE customer_phone = '9333333333' LIMIT 1), 'REJECTED');").output
  $valid16 = ($rP.exitCode -eq 0) -and (($bkCheck -eq "$SlotPrice`:60") -or ($bkCheck -eq 'REJECTED' -and $rK.output -match 'CATALOGUE_CHANGED'))
  Add-Result 'TEST-16' 'Concurrent publish vs Booking V2' $valid16 "publishExit=$($rP.exitCode) bookingOutcome=$bkCheck"

  # TEST 17: Discover ACTUAL winner from TEST-15; verify same-key different-payload rejection
  #          AND same-key same-payload recovery on a fresh connection.
  $WinIsA = ($rA.exitCode -eq 0)
  $WinSql = if ($WinIsA) { $BookSqlA } else { $BookSqlB }
  $WinPhone = if ($WinIsA) { '9111111111' } else { '9222222222' }
  $WinHash = if ($WinIsA) { 'hash_slot_a' } else { 'hash_slot_b' }
  $SameKeyConflict = Invoke-PsqlQuery ($WinSql.Replace($WinHash, 'hash_different'))
  $bk17Pass = ($SameKeyConflict.exitCode -ne 0) -and ($SameKeyConflict.output -match 'Idempotency key conflict')
  Add-Result 'TEST-17' 'Durable idempotency rejects conflicting payload on fresh conn' $bk17Pass "winnerPhone=$WinPhone exit=$($SameKeyConflict.exitCode)"

  $SameKeyRecover = Invoke-PsqlQuery $WinSql
  $WinCount = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.bookings WHERE customer_phone = '$WinPhone' AND date = '$Day'::DATE;").output
  $WinPrice = [int](Invoke-PsqlQuery "SELECT price_inr FROM public.bookings WHERE customer_phone = '$WinPhone' AND date = '$Day'::DATE LIMIT 1;").output
  $bk17bPass = ($SameKeyRecover.exitCode -eq 0) -and ($WinCount -eq 1) -and ($WinPrice -eq $SlotPrice)
  Add-Result 'TEST-17B' 'Durable same-key same-payload booking recovery' $bk17bPass "winnerPhone=$WinPhone count=$WinCount price=$WinPrice"

  # TEST 18: Cross-transaction catalogue publish idempotency recovery (fresh connection)
  $PubRetry = Invoke-PsqlQuery $EditWinSql
  $PubIdemRows = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.catalogue_publish_requests WHERE request_id IN ('cc_edit_a','cc_edit_b');").output
  $pub18Pass = ($PubRetry.exitCode -eq 0) -and ($PubIdemRows -eq 1)
  Add-Result 'TEST-18' 'Durable cross-transaction publish idempotency recovery' $pub18Pass "retryExit=$($PubRetry.exitCode) idemRows=$PubIdemRows"

  # Write JSON report
  $Results | ConvertTo-Json -Depth 4 | Set-Content -Path $ReportPath -Encoding UTF8
  Write-Host "`nConcurrency report written to $ReportPath"
  $Failed = @($Results | Where-Object { $_.status -eq 'FAIL' }).Count
  if ($Failed -gt 0) { exit 1 }
} finally {
  # Best-effort cleanup ONLY if target was strictly verified as local beblush_studio_test:55432
  if ($PlainPw -and $TargetVerified) {
    $null = Invoke-PsqlQuery "DELETE FROM public.bookings WHERE customer_phone IN ('9111111111','9222222222','9333333333'); DELETE FROM public.catalogue_publish_requests WHERE request_id LIKE 'cc_%'; DELETE FROM public.services WHERE id LIKE 'cc-%';"
  }
  [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr)
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
