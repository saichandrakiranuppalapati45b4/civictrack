# CivicTrack: AWS S3 Field Evidence Storage Setup Guide

This guide details the architecture, AWS bucket provisioning, IAM least-privilege policies, and environment configuration required for field evidence and visual telemetry management in **CivicTrack**.

---

## 1. Architecture Overview

CivicTrack uses a zero-trust, private cloud storage pattern with presigned URLs:
- **Private S3 Bucket**: Public access is completely blocked. No public bucket policies or public object URLs exist.
- **Direct Browser Uploads via Presigned PUT URLs**: The client requests an authorized presigned URL (`/api/attachments/presign`), which expires in 15 minutes. The browser streams the file directly to S3 via standard HTTP `PUT`. This eliminates server memory bottlenecks and bypasses Vercel's 4.5 MB request payload limit, enabling seamless 100 MB video uploads.
- **Temporary View / Download URLs via Presigned GET URLs**: When an authorized user views site photos or inspection videos, the server dynamically signs temporary URLs (`GetObjectCommand`, expiring in 1 hour).
- **Audit & Metadata Integrity in MongoDB**: File metadata (key, MIME type, byte size, category, uploader, timestamp) is stored in MongoDB (`attachments` collection). The backend verifies object presence in S3 using `HeadObjectCommand` before saving the record.
- **Role-Based Deletion**: Admin users can remove any attachment. Field Staff and Officials can only delete attachments they uploaded. Deletion removes the S3 object and the MongoDB record atomically.

---

## 2. Environment Variables Configuration

Add the following variables to `.env.local` (for local development) and to your **Vercel Project Settings > Environment Variables** (for production):

```env
# AWS Cloud Storage Configuration (Required for Live Field Evidence)
AWS_REGION=ap-south-1
AWS_S3_BUCKET_NAME=civictrack-field-evidence-ap
AWS_ACCESS_KEY_ID=AKIAXXXXXXXXXXXXXXXX
AWS_SECRET_ACCESS_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Optional: Custom S3-compatible endpoints (e.g. MinIO, Cloudflare R2, LocalStack)
# AWS_S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
# AWS_S3_FORCE_PATH_STYLE=false
```

> **Note**: If AWS credentials are not set, CivicTrack runs in a graceful configuration-independent mode where preview placeholders are provided without crashing.

---

## 3. S3 Bucket Provisioning

### A. Create the Bucket
1. Log in to the [AWS Management Console](https://console.aws.amazon.com/s3/).
2. Click **Create bucket**.
3. **Bucket name**: `civictrack-field-evidence-ap` (must be globally unique).
4. **AWS Region**: `ap-south-1` (Asia Pacific - Mumbai) or your preferred region.
5. **Block Public Access**: Keep **"Block all public access"** checked (Enabled).
6. **Bucket Versioning**: Enabled (recommended for audit retention).
7. **Default Encryption**: Server-side encryption with Amazon S3 managed keys (SSE-S3).

### B. Configure CORS (Cross-Origin Resource Sharing)
To allow browsers to upload directly to S3 via presigned PUT URLs, configure CORS on the bucket:
1. In the AWS S3 Console, open your bucket and navigate to the **Permissions** tab.
2. Scroll to **Cross-origin resource sharing (CORS)** and click **Edit**.
3. Paste the following JSON configuration:

```json
[
  {
    "AllowedHeaders": [
      "*"
    ],
    "AllowedMethods": [
      "PUT",
      "GET",
      "HEAD"
    ],
    "AllowedOrigins": [
      "http://localhost:3000",
      "https://civictrack-jade.vercel.app",
      "https://*.vercel.app"
    ],
    "ExposeHeaders": [
      "ETag"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

---

## 4. IAM Least-Privilege Policy

Create a dedicated IAM user (e.g., `civictrack-app-runner`) with programmatic access and attach the following least-privilege policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "CivicTrackS3BucketEvidenceAccess",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::civictrack-field-evidence-ap/evidence/*"
    },
    {
      "Sid": "CivicTrackBucketLocation",
      "Effect": "Allow",
      "Action": [
        "s3:GetBucketLocation"
      ],
      "Resource": "arn:aws:s3:::civictrack-field-evidence-ap"
    }
  ]
}
```

---

## 5. Partitioning & Key Conventions

Files are stored using partitioned keys for performance and organization:
```
evidence/<recordType>/<projectId_or_general>/<YYYY-MM>/<timestamp>-<random>-<sanitized-filename>
```
**Examples**:
- Progress update photo:
  `evidence/progress_update/67890abcdef1234567890abc/2026-11/1731475200-k8f9a2b1-drainage-excavation.jpg`
- Asset damage video:
  `evidence/asset/67890abcdef1234567890abc/2026-11/1731475200-m3d8e7c4-hydraulic-leak.mp4`

---

## 6. Supported File Types & Limits

| Category | Allowed Formats | Max File Size |
| :--- | :--- | :--- |
| **Photographs** | JPEG (`.jpg`, `.jpeg`), PNG (`.png`), WebP (`.webp`) | **15 MB** |
| **Inspection Videos** | MP4 (`.mp4`), QuickTime MOV (`.mov`) | **100 MB** |

Validation is enforced both on the client (instant UI feedback) and on the backend server before signing any URL.
