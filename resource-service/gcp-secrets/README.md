# GCP Service-Account Key

Place your Google Cloud service-account JSON key file here as:

```
gcp-key.json
```

This directory is bind-mounted into the `resource-service` container at `/secrets`
(read-only), and `GOOGLE_APPLICATION_CREDENTIALS` points at `/secrets/gcp-key.json`.

## How to obtain the key

1. Create (or pick) a GCP project and note its **project id**.
2. Enable the APIs: **Cloud Storage** (`storage.googleapis.com`) and **Pub/Sub** (`pubsub.googleapis.com`).
3. Enable **billing** on the project.
4. Create a **service account** and grant it: `roles/storage.admin` and `roles/pubsub.admin`.
5. Create a **JSON key** for that service account and download it.
6. Save it here as `gcp-key.json`.
7. In `docker-compose.yml`, set `GCP_PROJECT_ID` to your real project id.
8. Rebuild & restart: `docker compose build resource-service && docker compose up -d`.

> **Never commit `gcp-key.json`.** It is already git-ignored.
>
> If no key is present, Cloud Storage & Pub/Sub provisioning falls back to simulation
> (the service still starts normally).
