'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createReport, formatBytes, formatReport } = require('../report');

test('summarises extensions, bytes, empty files and large files', () => {
  const report = createReport([
    { path: 'src/a.js', size: 12 },
    { path: 'src/b.js', size: 0 },
    { path: 'assets/data.bin', size: 2048 }
  ], 1024);

  assert.equal(report.fileCount, 3);
  assert.equal(report.totalBytes, 2060);
  assert.deepEqual(report.extensionCounts[0], ['.js', 2]);
  assert.deepEqual(report.emptyFiles, ['src/b.js']);
  assert.deepEqual(report.largeFiles.map(file => file.path), ['assets/data.bin']);
});

test('groups duplicate basenames without losing their paths', () => {
  const report = createReport([
    { path: 'one/config.json', size: 1 },
    { path: 'two/config.json', size: 2 },
    { path: 'three/other.json', size: 3 }
  ]);
  assert.deepEqual(report.duplicateBasenames, [{
    basename: 'config.json',
    paths: ['one/config.json', 'two/config.json']
  }]);
});

test('ignores malformed file records', () => {
  const report = createReport([
    null,
    { path: 'bad.js', size: -1 },
    { path: 'missing-size.js' },
    { path: 'valid.js', size: 5 }
  ]);
  assert.equal(report.fileCount, 1);
  assert.equal(report.totalBytes, 5);
});

test('rejects invalid large-file thresholds', () => {
  assert.throws(() => createReport([], 0), RangeError);
  assert.throws(() => createReport({}, 100), TypeError);
});

test('formats byte counts and report sections', () => {
  assert.equal(formatBytes(1024), '1.0 KB');
  const rendered = formatReport(createReport([{ path: 'README.md', size: 42 }]));
  assert.match(rendered, /FILE TYPES/);
  assert.match(rendered, /DUPLICATE BASENAMES/);
  assert.match(rendered, /README\.md/);
});
