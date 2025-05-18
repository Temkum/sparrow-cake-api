#!/bin/bash

# Script to switch between development and production environments
# with proper database configuration
# Usage: ./scripts/switch-env-db.sh [dev|prod]

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if argument is provided
if [ $# -eq 0 ]; then
  echo -e "${RED}Error: No environment specified.${NC}"
  echo -e "Usage: ./scripts/switch-env-db.sh [dev|prod]"
  exit 1
fi

# Get the environment from the argument
ENV=$1

# Switch to the specified environment
case $ENV in
  dev|development)
    echo -e "${YELLOW}Switching to development environment...${NC}"
    
    # Set NODE_ENV for the current session
    export NODE_ENV=development
    
    echo -e "${BLUE}Using local PostgreSQL database:${NC}"
    echo -e "  Host: localhost"
    echo -e "  Database: sparrow_cakes"
    echo -e "  User: postgres"
    
    echo -e "${GREEN}Environment set to DEVELOPMENT${NC}"
    echo -e "Run your application with: ${YELLOW}NODE_ENV=development pnpm run dev${NC}"
    ;;
    
  prod|production)
    echo -e "${YELLOW}Switching to production environment...${NC}"
    
    # Set NODE_ENV for the current session
    export NODE_ENV=production
    
    echo -e "${BLUE}Using production Neon database${NC}"
    
    echo -e "${GREEN}Environment set to PRODUCTION${NC}"
    echo -e "Run your application with: ${YELLOW}NODE_ENV=production pnpm run deploy:prod${NC}"
    ;;
    
  *)
    echo -e "${RED}Error: Invalid environment specified.${NC}"
    echo -e "Usage: ./scripts/switch-env-db.sh [dev|prod]"
    exit 1
    ;;
esac

# Display current environment
echo -e "${GREEN}Current NODE_ENV: ${YELLOW}$NODE_ENV${NC}"
