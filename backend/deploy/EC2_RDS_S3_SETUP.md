# Deploying Crochet Studio AI on EC2 + RDS (PostgreSQL) + S3 Only

Zero paid serverless services required — uses **only** EC2, RDS PostgreSQL, and a private S3 bucket.

## 1. AWS Resources to Create

1. **RDS PostgreSQL** (Free Tier `db.t3.micro` / `db.t4g.micro`):
   - Make **Publicly accessible = No**.
   - Security group: allow inbound TCP `5432` **only** from your EC2 security group.
2. **Private S3 Bucket**:
   - Keep **Block all public access = ON** and enable SSE (`AES256`).
   - Attach an **IAM Role** to your EC2 instance granting only `s3:GetObject` / `s3:PutObject` / `s3:DeleteObject` on `arn:aws:s3:::<your-bucket>/*`.
3. **EC2 Instance** (Amazon Linux 2023 or Ubuntu 24.04, `t2.micro` / `t3.micro`):
   - Security group: inbound `22` (your IP only), `80`, and `443`.

## 2. Initialize RDS Schema

From EC2 (with `psql` installed):
```bash
psql "$DATABASE_URL" -f backend/db/schema.sql
```

## 3. Build & Run on EC2

```bash
git clone https://github.com/prachi4295/Breeze.git
cd Breeze
npm install
npm run build
```

Set environment variables (never commit these):
```bash
export DATABASE_URL="postgres://<user>:<password>@<rds-endpoint>:5432/crochet_studio?sslmode=require"
export JWT_SECRET="<generate 48+ random chars: openssl rand -hex 32>"
export PORT=4000
export CORS_ORIGIN="http://<your-ec2-public-ip-or-domain>"
```

Run the API with `systemd` or `pm2`:
```bash
node backend/dist/server/index.mjs
```

Copy `apps/web/dist` to `/var/www/crochet-studio/dist`, install `backend/deploy/nginx.conf.example` as `/etc/nginx/conf.d/crochet-studio.conf`, and restart Nginx:
```bash
sudo systemctl reload nginx
```

## 4. Point Frontend to Your EC2 API

When building `apps/web`, set:
```env
VITE_DEMO_MODE=false
VITE_API_BASE_URL=http://<your-ec2-public-ip-or-domain>/api
```
Then run `npm --workspace=apps/web run build` and copy `dist/` to `/var/www/crochet-studio/dist`.
