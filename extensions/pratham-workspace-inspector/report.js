'use strict';

function createReport(files, largeFileBytes = 10 * 1024 * 1024) {
  if (!Array.isArray(files)) {
    throw new TypeError('files must be an array');
  }
  if (!Number.isSafeInteger(largeFileBytes) || largeFileBytes < 1) {
    throw new RangeError('largeFileBytes must be a positive safe integer');
  }

  const extensionCounts = new Map();
  const basenameGroups = new Map();
  const largestFiles = [];
  const emptyFiles = [];
  const largeFiles = [];
  let totalBytes = 0;

  for (const file of files) {
    if (!file || typeof file.path !== 'string' || !Number.isFinite(file.size) || file.size < 0) {
      continue;
    }

    const basename = file.path.split(/[\\/]/).pop() || file.path;
    const dot = basename.lastIndexOf('.');
    const extension = dot > 0 ? basename.slice(dot).toLowerCase() : '[no extension]';
    extensionCounts.set(extension, (extensionCounts.get(extension) || 0) + 1);
    basenameGroups.set(basename, [...(basenameGroups.get(basename) || []), file.path]);
    totalBytes += file.size;

    if (file.size === 0) emptyFiles.push(file.path);
    if (file.size >= largeFileBytes) largeFiles.push({ path: file.path, size: file.size });
    largestFiles.push({ path: file.path, size: file.size });
  }

  const duplicateBasenames = [...basenameGroups.entries()]
    .filter(([, paths]) => paths.length > 1)
    .map(([basename, paths]) => ({ basename, paths }))
    .sort((a, b) => b.paths.length - a.paths.length || a.basename.localeCompare(b.basename));

  const bySize = (a, b) => b.size - a.size || a.path.localeCompare(b.path);
  largestFiles.sort(bySize);
  largeFiles.sort(bySize);

  return {
    fileCount: largestFiles.length,
    totalBytes,
    extensionCounts: [...extensionCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    duplicateBasenames,
    emptyFiles: emptyFiles.sort(),
    largeFiles,
    largestFiles: largestFiles.slice(0, 10)
  };
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }
  return value.toFixed(1) + ' ' + units[index];
}

function formatReport(report) {
  const lines = [
    'PRATHAM WORKSPACE INSPECTOR',
    '===========================',
    'Files inspected: ' + report.fileCount,
    'Total file size: ' + formatBytes(report.totalBytes),
    '',
    'FILE TYPES'
  ];

  for (const [extension, count] of report.extensionCounts.slice(0, 15)) {
    lines.push(extension + ': ' + count);
  }

  lines.push('', 'LARGEST FILES');
  for (const file of report.largestFiles) {
    lines.push(formatBytes(file.size) + '  ' + file.path);
  }

  lines.push('', 'EMPTY FILES');
  lines.push(...(report.emptyFiles.length ? report.emptyFiles : ['None found.']));

  lines.push('', 'LARGE FILES');
  lines.push(...(report.largeFiles.length
    ? report.largeFiles.map(file => formatBytes(file.size) + '  ' + file.path)
    : ['None found.']));

  lines.push('', 'DUPLICATE BASENAMES');
  if (report.duplicateBasenames.length) {
    for (const duplicate of report.duplicateBasenames.slice(0, 30)) {
      lines.push(duplicate.basename + ':');
      for (const path of duplicate.paths) lines.push('  ' + path);
    }
  } else {
    lines.push('None found.');
  }

  return lines.join('\n');
}


const markdownCode = String.fromCharCode(96);

function escapeMarkdownCode(value) {
  return String(value)
    .replace(/\r?\n/g, '\\n')
    .replaceAll(markdownCode, '\\' + markdownCode);
}

function formatMarkdownReport(report, options = {}) {
  const lines = [
    '# Workspace inspection report',
    '',
    '- Generated: ' + new Date().toISOString(),
    '- Files inspected: ' + report.fileCount,
    '- Aggregate size: ' + formatBytes(report.totalBytes),
    '- Scan status: ' + (options.partial ? 'Partial (file limit reached)' : 'Complete')
  ];

  if (Array.isArray(options.workspaceNames) && options.workspaceNames.length) {
    lines.push('- Workspace folders: ' + options.workspaceNames.map(name => markdownCode + escapeMarkdownCode(name) + markdownCode).join(', '));
  }

  lines.push('', '## File types', '');
  for (const [extension, count] of report.extensionCounts) {
    lines.push('- ' + extension + ': ' + count);
  }

  const listPaths = (heading, values) => {
    lines.push('', '## ' + heading, '');
    if (!values.length) {
      lines.push('- None found.');
      return;
    }
    for (const value of values) {
      const item = typeof value === 'string' ? value : value.path + ' (' + formatBytes(value.size) + ')';
      lines.push('- ' + markdownCode + escapeMarkdownCode(item) + markdownCode);
    }
  };

  listPaths('Largest files', report.largestFiles);
  listPaths('Large files', report.largeFiles);
  listPaths('Empty files', report.emptyFiles);

  lines.push('', '## Duplicate basenames', '');
  if (!report.duplicateBasenames.length) {
    lines.push('- None found.');
  } else {
    for (const duplicate of report.duplicateBasenames) {
      lines.push('- **' + escapeMarkdownCode(duplicate.basename) + '**');
      for (const filePath of duplicate.paths) {
        lines.push('  - ' + markdownCode + escapeMarkdownCode(filePath) + markdownCode);
      }
    }
  }

  return lines.join('\n') + '\n';
}

module.exports = { createReport, formatBytes, formatReport, formatMarkdownReport };
