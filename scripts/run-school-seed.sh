#!/bin/bash

echo "🏫 Running School Seed Script..."
echo ""

npx tsx prisma/seed-schools.ts

echo ""
echo "✅ School seed script completed!"
