// Configurable settings for Lintara Phase 1.5B.2 Cloud-to-Watch Transfer Engine.
// UPDATE BASE_URL after deploying tools/transfer-test-server/public/ to HTTPS hosting (e.g. Netlify).
// Do NOT fabricate a deployment URL.

export var TRANSFER_CONFIG = {
  BASE_URL: 'https://YOUR-NETLIFY-SITE.netlify.app',
  NET_TIMEOUT_MS: 15000,
  FS_TIMEOUT_MS: 5000,
  SCHEDULE_DELAY_MS: 50,
  MAX_RETRIES: 2,
  RETRY_DELAY_MS: 400,
  MAX_FILE_SIZE: 65536,
  FS_CHUNK_SIZE: 4096,
  TEMP_URI: 'internal://app/lintara_transfer_test.part',
  FINAL_URI: 'internal://app/lintara_transfer_test.bin'
};

export var TRANSFER_SIZES = [
  { key: '1k', label: '1 KB', bytes: 1024 },
  { key: '4k', label: '4 KB', bytes: 4096 },
  { key: '8k', label: '8 KB', bytes: 8192 },
  { key: '16k', label: '16 KB', bytes: 16384 },
  { key: '32k', label: '32 KB', bytes: 32768 },
  { key: '64k', label: '64 KB', bytes: 65536 }
];

export var TRANSFER_PROFILES = [
  { key: 'S', binSize: 384, b64Size: 512 },
  { key: 'M', binSize: 768, b64Size: 1024 },
  { key: 'L', binSize: 1536, b64Size: 2048 },
  { key: 'XL', binSize: 3072, b64Size: 4096 },
  { key: 'XXL', binSize: 6144, b64Size: 8192 }
];

export var HTTP_PROBE_SIZES = [256, 512, 1024, 2048, 4096, 8192];
