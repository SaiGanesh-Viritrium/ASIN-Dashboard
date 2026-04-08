import os
import json
import pyodbc
import pandas as pd
import boto3
from datetime import datetime, timezone
import logging

# ── Logging setup ────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)s  %(message)s",
)
log = logging.getLogger(__name__)

# ── Config from Local JSON File ──────────────────────────────────────────────
# In VS Code, place 'config.json' in the same folder as this script.
CONFIG_FILE = "config.json"

if not os.path.exists(CONFIG_FILE):
    log.error(f"'{CONFIG_FILE}' not found in the current directory: {os.getcwd()}")
    log.info("Please ensure your config.json is present before running.")
    exit(1)

# Read the local config file
with open(CONFIG_FILE, "r") as f:
    config = json.load(f)

SQL_SERVER   = config["SQL_SERVER"]
SQL_DATABASE = config["SQL_DATABASE"]
SQL_USER     = config["SQL_USER"]
SQL_PASSWORD = config["SQL_PASSWORD"]

AWS_ACCESS_KEY = config["AWS_ACCESS_KEY_ID"]
AWS_SECRET_KEY = config["AWS_SECRET_ACCESS_KEY"]
S3_BUCKET      = config["S3_BUCKET"]
AWS_REGION     = config.get("AWS_REGION")
S3_KEY         = config.get("S3_KEY", "data/sales.csv")


def fetch_from_sql() -> pd.DataFrame:
    """Connect to SQL Server and return the full sales dataset."""
    log.info("Connecting to SQL Server at %s ...", SQL_SERVER)
    port = config.get("SQL_PORT", "1433")
    server_with_port = f"{SQL_SERVER},{port}"
    
    # NOTE: Ensure "ODBC Driver 18 for SQL Server" is installed on your machine.
    # If using a different version, update the DRIVER string below.
    conn_str = (
        "DRIVER={ODBC Driver 18 for SQL Server};"
        f"SERVER={server_with_port};"
        f"DATABASE={SQL_DATABASE};"
        f"UID={SQL_USER};"
        f"PWD={SQL_PASSWORD};"
        "TrustServerCertificate=yes;" 
    )
    
    try:
        with pyodbc.connect(conn_str, timeout=30) as conn:
            log.info("Connected. Running query ...")
            query = """
                DECLARE @months INT = 10;
                SELECT 
                    a.reportDate, 
                    a.parentAsin, 
                    a.childAsin,
                    a.browserSessions, 
                    a.mobileAppSessions, 
                    a.sessions,
                    a.unitsOrdered, 
                    a.orderedProductSales,
                    a.buyBoxPercentage, 
                    a.unitSessionPercentage,
                    a.browserPageViews, 
                    a.mobileAppPageViews, 
                    a.pageViews,
                    ad.itemID
                FROM dbo.tblAmzChildAsinReport a
                LEFT JOIN (
                    SELECT 
                        ASIN, 
                        itemID, 
                        ROW_NUMBER() OVER (PARTITION BY ASIN ORDER BY reportDate DESC) as rn
                    FROM dbo.tblAmzAdProductReportData
                    WHERE itemID IS NOT NULL
                ) ad ON ad.ASIN = a.childAsin AND ad.rn = 1
                WHERE a.reportDate >= DATEADD(MONTH, -@months, GETDATE())
                ORDER BY a.reportDate DESC;
            """
            df = pd.read_sql(query, conn)
        log.info("Fetched %d rows from SQL Server.", len(df))
        return df
    except Exception as e:
        log.error(f"Failed to connect or query SQL Server: {e}")
        return pd.DataFrame()


def upload_to_s3(df: pd.DataFrame) -> None:
    """Serialize DataFrame to CSV and upload to S3."""
    csv_buffer = df.to_csv(index=False)

    s3 = boto3.client(
        "s3",
        aws_access_key_id=AWS_ACCESS_KEY,
        aws_secret_access_key=AWS_SECRET_KEY,
        region_name=AWS_REGION,
    )

    run_ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    log.info("Uploading to s3://%s/%s ...", S3_BUCKET, S3_KEY)
    try:
        s3.put_object(
            Bucket=S3_BUCKET,
            Key=S3_KEY,
            Body=csv_buffer.encode("utf-8"),
            ContentType="text/csv",
            Metadata={"synced_at": run_ts},
        )
        log.info("Upload complete. Timestamp: %s", run_ts)
    except Exception as e:
        log.error(f"S3 Upload failed: {e}")


def main():
    df = fetch_from_sql()
    if df.empty:
        log.warning("No data retrieved — skipping upload.")
        return
    upload_to_s3(df)
    log.info("Process finished successfully.")


if __name__ == "__main__":
    main()