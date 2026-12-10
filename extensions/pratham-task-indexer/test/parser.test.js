'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {parseMarkers} = require('../src/parser');
test('extracts marker type, message, path and one-based line', () => {
  const rows = parseMarkers('const x=1;\n// TODO: finish\n# FIXME edge case', 'src/a.js');
  assert.deepEqual(rows.map(x => [x.kind,x.message,x.filePath,x.line]), [['TODO','finish','src/a.js',2],['FIXME','edge case','src/a.js',3]]);
});
test('supports case-insensitive markers and CRLF', () => {
  assert.deepEqual(parseMarkers('x\r\n// hack clean\r\n// XXX','a.ts').map(x => [x.kind,x.line]), [['HACK',2],['XXX',3]]);
});
test('does not match marker words inside identifiers', () => {
  assert.equal(parseMarkers('const NOTODO=1;\nconst TODOList=[];','a.js').length,0);
});
test('returns no findings for ordinary text', () => assert.deepEqual(parseMarkers('let ready=true;','a.js'), []));
test('rejects non-string arguments', () => assert.throws(() => parseMarkers(null,'a.js'), TypeError));
