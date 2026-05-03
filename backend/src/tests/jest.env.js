const path = require('path');
const os = require('os');

process.env.NODE_ENV = 'test';
process.env.UPLOAD_DIR = path.join(
  os.tmpdir(),
  `ats-test-uploads-${process.pid}-${Date.now()}`,
);
