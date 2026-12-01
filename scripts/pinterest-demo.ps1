# Pinterest API demo — runs against the SANDBOX (trial apps can't post to production).
# Usage: powershell -ExecutionPolicy Bypass -File scripts/pinterest-demo.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

$token = (Get-Content .env.local | Where-Object { $_ -match '^PINTEREST_SANDBOX_TOKEN=' }) -replace '^PINTEREST_SANDBOX_TOKEN=', ''
$base = 'https://api-sandbox.pinterest.com/v5'
$headers = @{ Authorization = "Bearer $token" }

Write-Host "=== 1) Authenticate: GET /v5/user_account (whoami) ===" -ForegroundColor Cyan
Invoke-RestMethod "$base/user_account" -Headers $headers | ConvertTo-Json -Depth 5

Write-Host "`n=== 2) Read feature: GET /v5/boards (list my boards) ===" -ForegroundColor Cyan
Invoke-RestMethod "$base/boards?page_size=10" -Headers $headers | ConvertTo-Json -Depth 5

Write-Host "`n=== 3) Write feature: POST /v5/pins (create a Pin) ===" -ForegroundColor Cyan
$body = [System.Text.Encoding]::UTF8.GetBytes((Get-Content scripts/demo-pin.json -Raw))
Invoke-RestMethod "$base/pins" -Method Post -Headers $headers -ContentType 'application/json; charset=utf-8' -Body $body | ConvertTo-Json -Depth 5
