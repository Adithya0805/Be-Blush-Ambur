# Real Multi-Connection PostgreSQL Concurrency, Overlap & Recovery Runner
# Executes TEST 06, 07, 08, 09, 15, 16, 17, 17B, 18 with deterministic
# barrier + pg_locks overlap proof and exact JSON response identity checks.
# Target strictly locked to 127.0.0.1:55432 / beblush_studio_test (UTF8).
# Prompts securely in-terminal (NEVER stored in files or git).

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
  $Results.Add([pscustomobject]@{
    id = $Id
    name = $Name
    status = if ($Passed) { 'PASS' } else { 'FAIL' }
    detail = $Detail
  })
  $Color = if ($Passed) { 'Green' } else { 'Red' }
  Write-Host ("[{0}] {1}: {2} - {3}" -f $(if ($Passed) { 'PASS' } else { 'FAIL' }), $Id, $Name, $Detail) -ForegroundColor $Color
}

function Extract-JsonLine {
  param([string]$RawOutput)
  if ([string]::IsNullOrWhiteSpace($RawOutput)) { return $null }
  $Line = ($RawOutput -split "`r?`n") | ForEach-Object { $_.Trim() } | Where-Object { $_.StartsWith('{') -and $_.EndsWith('}') } | Select-Object -Last 1
  return $Line
}

function Test-JsonEqual {
  param($Left, $Right)
  if ($null -eq $Left -and $null -eq $Right) { return $true }
  if ($null -eq $Left -or $null -eq $Right) { return $false }
  if ($Left -is [System.Collections.IDictionary] -or $Left.PSObject.TypeNames[0] -eq 'System.Management.Automation.PSCustomObject') {
    if ($Right -isnot [System.Collections.IDictionary] -and $Right.PSObject.TypeNames[0] -ne 'System.Management.Automation.PSCustomObject') { return $false }
    $LeftKeys = @($Left.PSObject.Properties.Name | Sort-Object)
    $RightKeys = @($Right.PSObject.Properties.Name | Sort-Object)
    if (($LeftKeys -join ',') -ne ($RightKeys -join ',')) { return $false }
    foreach ($k in $LeftKeys) {
      if (-not (Test-JsonEqual $Left.$k $Right.$k)) { return $false }
    }
    return $true
  }
  if ($Left -is [System.Array]) {
    if ($Right -isnot [System.Array] -or $Left.Count -ne $Right.Count) { return $false }
    for ($i = 0; $i -lt $Left.Count; $i++) {
      if (-not (Test-JsonEqual $Left[$i] $Right[$i])) { return $false }
    }
    return $true
  }
  return ($Left -eq $Right) -and ($Left.GetType().Name -eq $Right.GetType().Name)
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
    $Wrapped = "SET lock_timeout = '8s'; SET statement_timeout = '20s';`n$Query"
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
      'docs\v3\sql\staging-candidates\013_catalogue_publish_rpc.sql',
      'docs\v3\sql\staging-candidates\014_create_booking_request_v2.sql',
      'docs\v3\sql\staging-candidates\015_admin_reschedule_booking.sql'
    )) {
      Write-Host "Refreshing staging candidate RPC: $RpcFile ..."
      $env:PGHOST = $HostAddr; $env:PGPORT = $Port; $env:PGDATABASE = $Db; $env:PGUSER = $User
      $env:PGPASSWORD = $PlainPw; $env:PGCLIENTENCODING = 'UTF8'
      & $Psql -q -v ON_ERROR_STOP=1 -f $RpcFile
      if ($LASTEXITCODE -ne 0) { throw "Failed to refresh candidate file $RpcFile" }
    }
  }

  # Clean synthetic fixtures and create temporary deterministic barrier table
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
DROP TABLE IF EXISTS public.cc_barrier;
CREATE TABLE public.cc_barrier (
  step TEXT PRIMARY KEY,
  pid INTEGER NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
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

  # TEST 06: Deterministic overlapping concurrent service editing (with PID + pg_locks proof)
  $EditPayloadA = "jsonb_build_array(jsonb_build_object('kind','update','id','cc-edit-target','expected',jsonb_build_object('id','cc-edit-target','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','CC Edit Target','name_ta','சிசி சேவை','price',1000,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',60,'is_regular_essential',true,'is_effective_pick',false,'published',true,'sort_order',10,'revision_token','$Rev'),'after',jsonb_build_object('id','cc-edit-target','category_id','skincare','category_label','Skincare','subgroup_title','Facials','name','CC Edit Target','name_ta','சிசி சேவை','price',1200,'is_onwards',false,'booking_service_id','hydrafacial','estimated_minutes',60,'is_regular_essential',true,'is_effective_pick',false,'published',true,'sort_order',10)))"
  $EditPayloadB = $EditPayloadA.Replace('1200', '1400')

  $EditSqlA = @"
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SELECT public.admin_publish_catalogue_changes('cc_edit_a', $EditPayloadA);
"@
  $EditSqlB = @"
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SELECT public.admin_publish_catalogue_changes('cc_edit_b', $EditPayloadB);
"@

  # Worker A runs edit inside an explicit transaction, records PID, then waits for
  # observer barrier 'edit_b_blocked' (bounded 6s) so overlap is deterministic.
  $WorkerA = @"
INSERT INTO public.cc_barrier (step, pid) VALUES ('edit_a_pid', pg_backend_pid());
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT public.admin_publish_catalogue_changes('cc_edit_a', $EditPayloadA)::text;
RESET ROLE;
DO `$`$
BEGIN
  FOR i IN 1..120 LOOP
    EXIT WHEN EXISTS (SELECT 1 FROM public.cc_barrier WHERE step = 'edit_b_blocked');
    PERFORM pg_sleep(0.05);
  END LOOP;
END `$`$;
COMMIT;
"@
  $WorkerB = @"
DO `$`$
BEGIN
  FOR i IN 1..120 LOOP
    EXIT WHEN EXISTS (SELECT 1 FROM public.cc_barrier WHERE step = 'edit_a_locked');
    PERFORM pg_sleep(0.05);
  END LOOP;
END `$`$;
INSERT INTO public.cc_barrier (step, pid) VALUES ('edit_b_pid', pg_backend_pid());
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
SELECT public.admin_publish_catalogue_changes('cc_edit_b', $EditPayloadB)::text;
"@
  $jA = Start-PsqlWorker $WorkerA
  $jB = Start-PsqlWorker $WorkerB

  # Phase 1: Confirm Worker A holds a granted write lock on public.services BEFORE releasing Worker B
  $pidA = ''
  $lockAAcquired = $false
  for ($poll = 0; $poll -lt 100; $poll++) {
    if (-not $pidA) { $pidA = (Invoke-PsqlQuery "SELECT pid FROM public.cc_barrier WHERE step = 'edit_a_pid';").output }
    if ($pidA) {
      $heldCheck = (Invoke-PsqlQuery "SELECT count(*) FROM pg_locks l JOIN pg_class c ON c.oid = l.relation WHERE c.relname = 'services' AND l.pid = $pidA AND l.granted = TRUE AND l.mode = 'RowExclusiveLock';").output
      if ($heldCheck -ge '1') {
        $lockAAcquired = $true
        $null = Invoke-PsqlQuery "INSERT INTO public.cc_barrier (step, pid) VALUES ('edit_a_locked', $pidA) ON CONFLICT (step) DO NOTHING;"
        break
      }
    }
    Start-Sleep -Milliseconds 50
  }

  # Phase 2: Deterministically poll pg_blocking_pids(pidB) for pidA (bounded 5s)
  $pidB = ''
  $blockingObserved = $false
  for ($poll = 0; $poll -lt 100; $poll++) {
    if (-not $pidB) { $pidB = (Invoke-PsqlQuery "SELECT pid FROM public.cc_barrier WHERE step = 'edit_b_pid';").output }
    if ($pidA -and $pidB) {
      $blkCheck = (Invoke-PsqlQuery "SELECT count(*) FROM pg_stat_activity WHERE pid = $pidB AND $pidA = ANY(pg_blocking_pids(pid));").output
      if ($blkCheck -eq '1') {
        $blockingObserved = $true
        $null = Invoke-PsqlQuery "INSERT INTO public.cc_barrier (step, pid) VALUES ('edit_b_blocked', $pidB) ON CONFLICT (step) DO NOTHING;"
        break
      }
    }
    Start-Sleep -Milliseconds 50
  }
  if (-not $blockingObserved) {
    $null = Invoke-PsqlQuery "INSERT INTO public.cc_barrier (step, pid) VALUES ('edit_b_blocked', 0) ON CONFLICT (step) DO NOTHING;"
  }

  Wait-Job $jA, $jB | Out-Null
  $rA = Receive-Job $jA; $rB = Receive-Job $jB
  Remove-Job $jA, $jB

  $editWins = @($rA, $rB | Where-Object { $_.exitCode -eq 0 }).Count
  $editFails = @($rA, $rB | Where-Object { $_.exitCode -ne 0 -and $_.output -match 'CONFLICT|40001' }).Count
  $EditWinSql = if ($rA.exitCode -eq 0) { $EditSqlA } else { $EditSqlB }
  $EditWinJson = Extract-JsonLine $(if ($rA.exitCode -eq 0) { $rA.output } else { $rB.output })
  $overlapOk = ($pidA -ne '') -and ($pidB -ne '') -and ($pidA -ne $pidB) -and $lockAAcquired -and $blockingObserved
  Add-Result 'TEST-06' 'Concurrent service editing (pg_blocking_pids overlap proof)' ($editWins -eq 1 -and $editFails -eq 1 -and $overlapOk) "wins=$editWins conflicts=$editFails pidA=$pidA pidB=$pidB lockAAcquired=$lockAAcquired blockingObserved=$blockingObserved"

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
  $cConflicts = @($rA, $rB | Where-Object { $_.exitCode -ne 0 -and $_.output -match 'CONFLICT|already exists|40001' }).Count
  $dupCount = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.services WHERE id = 'cc-dup-svc';").output
  Add-Result 'TEST-07' 'Concurrent duplicate ID creation' ($cWins -eq 1 -and $cConflicts -eq 1 -and $dupCount -eq 1) "wins=$cWins conflicts=$cConflicts dbCount=$dupCount"

  # TEST 08: Concurrent capacity limit enforcement (349 -> max 350)
  $Existing = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.services;").output
  $Need = 349 - $Existing
  if ($Need -gt 0) {
    $PadSql = "INSERT INTO public.services (id, category_id, category_label, subgroup_title, name, price, price_display, is_onwards, booking_service_id, estimated_minutes, is_regular_essential, is_effective_pick, published, sort_order) SELECT 'cc-pad-' || g, 'skincare', 'Skincare', 'Facials', 'Pad Service ' || g, 500, U&'\20B9500', FALSE, 'hydrafacial', 30, FALSE, FALSE, FALSE, 500 + g FROM generate_series(1, $Need) AS g;"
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
  $capRejects = @($rA, $rB | Where-Object { $_.exitCode -ne 0 -and $_.output -match 'Catalogue limit|22023' }).Count
  Add-Result 'TEST-08' 'Concurrent 350-record capacity enforcement' ($capWins -eq 1 -and $capRejects -eq 1 -and $capTotal -le 350) "wins=$capWins rejects=$capRejects total=$capTotal"

  # Remove capacity padding rows before running TEST-09 rollback test
  $null = Invoke-PsqlQuery "DELETE FROM public.services WHERE id LIKE 'cc-pad-%' OR id LIKE 'cc-cap-%';"

  # TEST 09: Atomic transaction rollback (valid 'cc-rb-1-ok' runs FIRST, invalid 'cc-rb-2-bad' fails SECOND)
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
SELECT public.create_booking_request_v2('$Day'::DATE, 11::SMALLINT, 'salon', 1::SMALLINT, 'cc-edit-target', 'Guest A', '9111111111', '', ARRAY['cc-edit-target'], 'cc_slot_a', 'hash_slot_a', $SlotPrice, 60, jsonb_build_array(jsonb_build_object('id','cc-edit-target','price',$SlotPrice,'is_onwards',false,'estimated_minutes',60)))::text;
"@
  $BookSqlB = $BookSqlA.Replace('Guest A','Guest B').Replace('9111111111','9222222222').Replace('cc_slot_a','cc_slot_b').Replace('hash_slot_a','hash_slot_b')
  $jA = Start-PsqlWorker $BookSqlA; $jB = Start-PsqlWorker $BookSqlB
  Wait-Job $jA, $jB | Out-Null
  $rA = Receive-Job $jA; $rB = Receive-Job $jB
  Remove-Job $jA, $jB
  $sWins = @($rA, $rB | Where-Object { $_.exitCode -eq 0 }).Count
  $sRejects = @($rA, $rB | Where-Object { $_.exitCode -ne 0 -and $_.output -match 'just reserved|unique_violation|P0001' }).Count
  $slotRows = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.booking_slots WHERE date = '$Day'::DATE AND time = 11 AND chair = 'salon';").output
  Add-Result 'TEST-15' 'Concurrent slot conflict protection' ($sWins -eq 1 -and $sRejects -eq 1 -and $slotRows -eq 1) "wins=$sWins rejects=$sRejects slotRows=$slotRows"

  # Capture ACTUAL winner from TEST-15 for TEST-17 & TEST-17B
  $WinIsA = ($rA.exitCode -eq 0)
  $WinSql = if ($WinIsA) { $BookSqlA } else { $BookSqlB }
  $WinJson = if ($WinIsA) { $rA.output } else { $rB.output }
  $WinPhone = if ($WinIsA) { '9111111111' } else { '9222222222' }
  $WinHash = if ($WinIsA) { 'hash_slot_a' } else { 'hash_slot_b' }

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
  $bkCheck = (Invoke-PsqlQuery "SELECT coalesce((SELECT price_inr || ':' || estimated_minutes FROM public.bookings WHERE customer_phone = '9333333333' LIMIT 1), 'REJECTED');").output
  $valid16 = ($rP.exitCode -eq 0) -and (($bkCheck -eq "$SlotPrice`:60") -or ($bkCheck -eq 'REJECTED' -and $rK.output -match 'CATALOGUE_CHANGED'))
  Add-Result 'TEST-16' 'Concurrent publish vs Booking V2' $valid16 "publishExit=$($rP.exitCode) bookingOutcome=$bkCheck"

  # TEST 17: Conflicting payload with ACTUAL TEST-15 winner idempotency key rejected
  $SameKeyConflict = Invoke-PsqlQuery ($WinSql.Replace($WinHash, 'hash_different'))
  $bk17Pass = ($SameKeyConflict.exitCode -ne 0) -and ($SameKeyConflict.output -match 'Idempotency key conflict')
  Add-Result 'TEST-17' 'Durable idempotency rejects conflicting payload on fresh conn' $bk17Pass "winnerPhone=$WinPhone exit=$($SameKeyConflict.exitCode)"

  # TEST 17B: Exact original vs recovered JSON response identity on fresh connection
  $SameKeyRecover = Invoke-PsqlQuery $WinSql
  $WinCount = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.bookings WHERE customer_phone = '$WinPhone' AND date = '$Day'::DATE;").output
  $WinPrice = [int](Invoke-PsqlQuery "SELECT price_inr FROM public.bookings WHERE customer_phone = '$WinPhone' AND date = '$Day'::DATE LIMIT 1;").output
  $origObj = $WinJson | ConvertFrom-Json
  $recObj = $SameKeyRecover.output | ConvertFrom-Json
  $identityMatch = (
    $origObj.id -eq $recObj.id -and
    $origObj.reference_code -eq $recObj.reference_code -and
    $origObj.price_label -eq $recObj.price_label -and
    $origObj.estimated_minutes -eq $recObj.estimated_minutes -and
    $origObj.start_epoch_ms -eq $recObj.start_epoch_ms -and
    $origObj.status -eq $recObj.status -and
    $origObj.chair -eq $recObj.chair -and
    $origObj.date -eq $recObj.date -and
    $origObj.time -eq $recObj.time
  )
  $bk17bPass = ($SameKeyRecover.exitCode -eq 0) -and ($WinCount -eq 1) -and ($WinPrice -eq $SlotPrice) -and $identityMatch
  Add-Result 'TEST-17B' 'Durable same-key booking recovery (exact identity match)' $bk17bPass "winnerPhone=$WinPhone count=$WinCount price=$WinPrice identityMatch=$identityMatch"

  # TEST 18: Structural JSON equality for cross-transaction catalogue publish idempotency recovery
  $PubRevBeforeRetry = (Invoke-PsqlQuery 'SELECT to_char(updated_at AT TIME ZONE ''UTC'', ''YYYY-MM-DD"T"HH24:MI:SS.US"Z"'') FROM public.services WHERE id = ''cc-edit-target'';').output
  $PubRetry = Invoke-PsqlQuery $EditWinSql
  $PubRetryJson = Extract-JsonLine $PubRetry.output
  $PubRevAfterRetry = (Invoke-PsqlQuery 'SELECT to_char(updated_at AT TIME ZONE ''UTC'', ''YYYY-MM-DD"T"HH24:MI:SS.US"Z"'') FROM public.services WHERE id = ''cc-edit-target'';').output
  $PubIdemRows = [int](Invoke-PsqlQuery "SELECT count(*) FROM public.catalogue_publish_requests WHERE request_id IN ('cc_edit_a','cc_edit_b');").output
  $pubOrigObj = if ($EditWinJson) { $EditWinJson | ConvertFrom-Json } else { $null }
  $pubRetryObj = if ($PubRetryJson) { $PubRetryJson | ConvertFrom-Json } else { $null }
  $pubJsonValid = ($null -ne $pubOrigObj) -and ($null -ne $pubRetryObj)
  $pubExactEqual = $pubJsonValid -and (Test-JsonEqual $pubOrigObj $pubRetryObj)
  $noExtraMutation = ($PubRevBeforeRetry -eq $PubRevAfterRetry)
  $pub18Pass = ($PubRetry.exitCode -eq 0) -and ($PubIdemRows -eq 1) -and $pubExactEqual -and $noExtraMutation
  Add-Result 'TEST-18' 'Durable publish idempotency (structural JSON equality)' $pub18Pass "retryExit=$($PubRetry.exitCode) idemRows=$PubIdemRows exactEqual=$pubExactEqual noExtraMutation=$noExtraMutation"

  # Write JSON report
  $Results | ConvertTo-Json -Depth 4 | Set-Content -Path $ReportPath -Encoding UTF8
  Write-Host "`nConcurrency report written to $ReportPath"
  $Failed = @($Results | Where-Object { $_.status -eq 'FAIL' }).Count
  if ($Failed -gt 0) { exit 1 }
} finally {
  # Best-effort cleanup ONLY if target was strictly verified as local beblush_studio_test:55432
  if ($PlainPw -and $TargetVerified) {
    $null = Invoke-PsqlQuery "DROP TABLE IF EXISTS public.cc_barrier; DELETE FROM public.bookings WHERE customer_phone IN ('9111111111','9222222222','9333333333'); DELETE FROM public.catalogue_publish_requests WHERE request_id LIKE 'cc_%'; DELETE FROM public.services WHERE id LIKE 'cc-%';"
  }
  [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr)
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
