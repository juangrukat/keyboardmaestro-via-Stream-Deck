#!/bin/bash
# This script builds and packages the Stream Deck plugin for distribution.

# Exit immediately if a command exits with a non-zero status.
set -e

echo "Cleaning build directory..."
rm -rf .streamdeck
mkdir -p .streamdeck

echo "Copying assets to build directory..."
cp -R "com.kat.keyboardmaestro-kat.sdPlugin" ".streamdeck/"

echo "Building the plugin..."
npm run build

echo "Packaging the plugin for distribution..."
# Use the manifest version by default
streamdeck pack .streamdeck/com.kat.keyboardmaestro-kat.sdPlugin --output dist --force

echo "Package created successfully in the 'dist' directory."

echo "Cleaning up build artifacts..."
rm -rf .streamdeck
