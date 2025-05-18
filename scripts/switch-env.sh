#!/bin/bash

# Script to switch between development and production environments
# Usage: ./scripts/switch-env.sh [dev|prod]

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
NC='\033[0m' # No Color

# Check if argument is provided
if [ $# -eq 0 ]; then
  echo -e "${RED}Error: No environment specified.${NC}"
  echo -e "Usage: ./scripts/switch-env.sh [dev|prod]"
  exit 1
fi

# Get the environment from the argument
ENV=$1

# Switch to the specified environment
case $ENV in
  dev|development)
    echo -e "${YELLOW}Switching to development environment...${NC}"
    export NODE_ENV=development
    echo -e "${GREEN}Environment set to DEVELOPMENT${NC}"
    echo -e "Run your application with: ${YELLOW}pnpm run dev${NC}"
    ;;
  prod|production)
    echo -e "${YELLOW}Switching to production environment...${NC}"
    export NODE_ENV=production
    echo -e "${GREEN}Environment set to PRODUCTION${NC}"
    echo -e "Run your application with: ${YELLOW}pnpm run deploy:prod${NC}"
    ;;
  *)
    echo -e "${RED}Error: Invalid environment specified.${NC}"
    echo -e "Usage: ./scripts/switch-env.sh [dev|prod]"
    exit 1
    ;;
esac

# Display current environment
echo -e "${GREEN}Current NODE_ENV: ${YELLOW}$NODE_ENV${NC}"
