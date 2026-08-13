#!/bin/bash

DEMO=0
for arg in "$@"
do
    if [ "$arg" == "--demo" ]; then
        DEMO=1
    fi
done

echo "Tearing down existing containers..."
docker-compose down -v

echo "Building and starting containers..."
docker-compose up -d --build

echo "Waiting for database to initialize (10s)..."
sleep 10

echo "Pushing database schema..."
docker exec cyber_logging_api npx prisma db push

if [ $DEMO -eq 1 ]; then
    echo "Seeding database with demo data..."
    docker exec cyber_logging_api npx prisma db seed
fi

echo "Setup complete. Backend: port 3001, Frontend: port 8080"
