#!/bin/bash

# Check if serviceAccountKey.json exists
if [ ! -f "serviceAccountKey.json" ]; then
    echo "Error: serviceAccountKey.json not found!"
    exit 1
fi

# Create a temporary .env file if it doesn't exist
touch .env.tmp

# Copy existing non-Firebase variables
if [ -f ".env" ]; then
    grep -v '^SERVICE_ACCOUNT_' .env > .env.tmp
fi

# Add Firebase credentials
jq -r 'to_entries | .[] | "SERVICE_ACCOUNT_\(.key|ascii_upcase)=\"\(.value)\""' serviceAccountKey.json >> .env.tmp

# Replace the old .env with the new one
mv .env.tmp .env

echo "Firebase service account credentials have been added to .env file"
