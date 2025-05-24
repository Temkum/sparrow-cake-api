#!/bin/bash

# Script to initialize the local development database
# Usage: ./scripts/init-dev-db.sh

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Initializing local development database...${NC}"

# Source environment variables from .env.development
if [ -f .env.development ]; then
    # Use grep to remove comments and export each variable
    set -a
    source .env.development
    set +a
    echo -e "${GREEN}Loaded environment variables from .env.development${NC}"
else
    echo -e "${RED}Error: .env.development file not found${NC}"
    exit 1
fi

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
  echo -e "${RED}Error: PostgreSQL is not installed or not in PATH${NC}"
  exit 1
fi

# Check connection to PostgreSQL
echo -e "${BLUE}Checking connection to PostgreSQL...${NC}"
if ! pg_isready -h $DB_HOST -p $DB_PORT -U $DB_USER; then
  echo -e "${RED}Error: Could not connect to PostgreSQL server${NC}"
  exit 1
fi

# Check if database exists
echo -e "${BLUE}Checking if database exists...${NC}"
if ! psql -h $DB_HOST -p $DB_PORT -U $DB_USER -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
  echo -e "${YELLOW}Database $DB_NAME does not exist. Creating...${NC}"
  psql -h $DB_HOST -p $DB_PORT -U $DB_USER -c "CREATE DATABASE $DB_NAME;"
  if [ $? -ne 0 ]; then
    echo -e "${RED}Error: Failed to create database${NC}"
    exit 1
  fi
  echo -e "${GREEN}Database $DB_NAME created successfully${NC}"
else
  echo -e "${GREEN}Database $DB_NAME already exists${NC}"
fi

echo -e "${BLUE}Setting up development environment...${NC}"
export NODE_ENV=development

echo -e "${GREEN}Database initialization complete!${NC}"
echo -e "You can now run your application with: ${YELLOW}pnpm run start:dev${NC}"
