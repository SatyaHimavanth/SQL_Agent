#!/bin/sh
# Create a config file for runtime environment variables
CONFIG_FILE="/usr/share/nginx/html/config.js"

echo "window.RUNTIME_CONFIG = {" > $CONFIG_FILE
echo "  VITE_API_URL: \"${VITE_API_URL:-http://localhost:8000}\"" >> $CONFIG_FILE
echo "};" >> $CONFIG_FILE

# Execute the CMD
exec "$@"
