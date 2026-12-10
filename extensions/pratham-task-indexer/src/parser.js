'use strict';
const MARKER = /\b(TODO|FIXME|HACK|XXX)\b\s*:?\s*(.*)/i;
function parseMarkers(content, filePath) {
  if (typeof content !== 'string' || typeof filePath !== 'string') throw new TypeError('content and filePath must be strings');
  return content.split(/\r\n|\n|\r/).flatMap((line, index) => {
    const match = line.match(MARKER);
    return match ? [{kind: match[1].toUpperCase(), message: match[2].trim(), filePath, line: index + 1}] : [];
  });
}
module.exports = { parseMarkers };
