import json
import time

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Создаёт бакет в MinIO и разрешает читать файлы из него."

    def handle(self, *args, **options):
        client = boto3.client(
            "s3",
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
        )
        bucket = settings.AWS_STORAGE_BUCKET_NAME
        policy = {
            "Version": "2012-10-17",
            "Statement": [{
                "Effect": "Allow", "Principal": {"AWS": ["*"]},
                "Action": ["s3:GetObject"], "Resource": [f"arn:aws:s3:::{bucket}/*"],
            }],
        }
        for attempt in range(30):
            try:
                existing = {item["Name"] for item in client.list_buckets()["Buckets"]}
                if bucket not in existing:
                    client.create_bucket(Bucket=bucket)
                client.put_bucket_policy(Bucket=bucket, Policy=json.dumps(policy))
                self.stdout.write(self.style.SUCCESS(f"Хранилище готово: {bucket}"))
                return
            except (BotoCoreError, ClientError) as error:
                self.stdout.write(f"MinIO пока не отвечает ({attempt + 1}/30): {error}")
                time.sleep(2)
        raise CommandError("MinIO недоступен.")
