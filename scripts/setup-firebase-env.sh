#!/bin/bash

# Check if serviceAccountKey.json exists
if [ ! -f "serviceAccountKey.json" ]; then
    echo "Error: serviceAccountKey.json not found!"
    exit 1
fi

# Read the JSON file and escape special characters
FIREBASE_SERVICE_ACCOUNT=$(cat serviceAccountKey.json | sed 's/"/\\"/g' | tr -d '\n')

# Create or update .env file with the Firebase service account
if grep -q "FIREBASE_SERVICE_ACCOUNT=" .env; then
    # Update existing entry
    sed -i "s|FIREBASE_SERVICE_ACCOUNT=.*|FIREBASE_SERVICE_ACCOUNT=\"$FIREBASE_SERVICE_ACCOUNT\"|" .env
else
    # Add new entry
    echo "FIREBASE_SERVICE_ACCOUNT=\"$FIREBASE_SERVICE_ACCOUNT\"" >> .env
fi

echo "Firebase service account has been added to .env file"
