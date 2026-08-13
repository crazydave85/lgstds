param(
    [switch]$Demo
)

Write-Host "Tearing down existing containers..."
docker-compose down -v

Write-Host "Building and starting containers..."
docker-compose up -d --build

Write-Host "Waiting for database to initialize (10s)..."
Start-Sleep -Seconds 10

Write-Host "Pushing database schema..."
docker exec cyber_logging_api npx prisma db push

if ($Demo) {
    Write-Host "Seeding database with demo data..."
    docker exec cyber_logging_api npx prisma db seed
}

Write-Host "Setup complete. Backend: port 3001, Frontend: port 8080"
