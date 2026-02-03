# Deploy to Cloud Run

# Deploy to Cloud Run

# API Key provided by user
GEMINI_API_KEY="AIzaSyAKlpFjUjZSglQJoEqddnPYN_AqIwnNBhk"

# Check if GEMINI_API_KEY is set (it is now hardcoded above, but good practice to keep check)
if [ -z "$GEMINI_API_KEY" ]; then
    echo "Error: GEMINI_API_KEY environment variable is not set."
    exit 1
fi

gcloud run deploy proxy-server \
  --source . \
  --platform managed \
  --region europe-west3 \
  --allow-unauthenticated \
  --project amorphic-480722 \
  --set-env-vars "GEMINI_API_KEY=${GEMINI_API_KEY}"

# OPTION 2: Google Secret Manager (Recommended for Production)
# 1. Create secret: printf "your_key" | gcloud secrets create gemini-api-key --data-file=-
# 2. Grant access:  gcloud secrets add-iam-policy-binding gemini-api-key --member="serviceAccount:PROJECT_NUMBER-compute@developer.gserviceaccount.com" --role="roles/secretmanager.secretAccessor"
# 3. Deploy:
# gcloud run deploy proxy-server \
#   ...
#   --set-secrets="GEMINI_API_KEY=gemini-api-key:latest"
