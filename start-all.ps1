Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host "   Launching CLYORA Full Stack (API :4000 + Web :5173) " -ForegroundColor Cyan
Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host ""

try {
    docker compose up -d db 2>$null
    Write-Host "[DB] Attempted Docker PostgreSQL startup." -ForegroundColor DarkGray
} catch {
    # Non-blocking if docker is not running
}

npm run dev
