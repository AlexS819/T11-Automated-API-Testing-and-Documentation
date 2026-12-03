param(
    [string]$Database = "store_db",
    [string]$Container = "nest_tickets_db"
)

$ErrorActionPreference = "Stop"

# Clean state for a repeated screenshot run: database rows + Mailpit inbox.
$sql = "TRUNCATE TABLE ticket_benefits, seat_placements, tickets, events, benefits, users CASCADE;"
docker exec $Container psql -U nest_user -d $Database -v ON_ERROR_STOP=1 -c $sql | Out-Null

if ($LASTEXITCODE -ne 0) {
    Write-Host "[reset] docker exec failed with exit code $LASTEXITCODE"
    exit 1
}
Write-Host "[reset] postgres cleared"

try {
    Invoke-RestMethod -Method Delete -Uri "http://localhost:8025/api/v1/messages" | Out-Null
    Write-Host "[reset] mailpit cleared"
} catch {
    Write-Host "[reset] postgres cleared, mailpit is not reachable: $($_.Exception.Message)"
}
