'use strict';

const path = require('path');
const vscode = require('vscode');
const { createReport, formatReport, formatMarkdownReport } = require('./report');

const EXCLUDES = '**/{.git,node_modules,out,dist,build,coverage,.next,.venv}/**';
let outputChannel;

async function activate(context) {
  outputChannel = vscode.window.createOutputChannel('Pratham Workspace Inspector');
  context.subscriptions.push(
    outputChannel,
    vscode.commands.registerCommand('prathamWorkspaceInspector.inspect', () => inspectWorkspace(false)),
    vscode.commands.registerCommand('prathamWorkspaceInspector.export', () => inspectWorkspace(true))
  );
}

async function inspectWorkspace(exportMarkdown = false) {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    vscode.window.showInformationMessage('Open a workspace folder before running the inspector.');
    return;
  }

  const config = vscode.workspace.getConfiguration('prathamWorkspaceInspector');
  const maxFiles = Math.min(50000, Math.max(100, config.get('maxFiles', 10000)));
  const largeFileBytes = Math.max(1024, config.get('largeFileBytes', 10 * 1024 * 1024));
  const output = vscode.window.createOutputChannel('Pratham Workspace Inspector');

  await vscode.window.withProgress({
    location: vscode.ProgressLocation.Notification,
    title: 'Inspecting workspace files',
    cancellable: true
  }, async (progress, token) => {
    const inventory = [];
    let truncated = false;
    let inspected = 0;

    for (const folder of folders) {
      if (token.isCancellationRequested) break;
      const remaining = maxFiles - inventory.length;
      if (remaining <= 0) {
        truncated = true;
        break;
      }
      const found = await vscode.workspace.findFiles(
        new vscode.RelativePattern(folder, '**/*'),
        EXCLUDES,
        remaining + 1
      );
      if (found.length > remaining) truncated = true;

      const candidates = found.slice(0, remaining);
      for (let offset = 0; offset < candidates.length; offset += 64) {
        if (token.isCancellationRequested) break;
        const batch = candidates.slice(offset, offset + 64);
        const records = await Promise.all(batch.map(async uri => {
          try {
            const stat = await vscode.workspace.fs.stat(uri);
            if (!(stat.type & vscode.FileType.File)) return null;
            return {
              path: path.join(folder.name, path.relative(folder.uri.fsPath, uri.fsPath)),
              size: stat.size
            };
          } catch {
            return null;
          }
        }));
        inventory.push(...records.filter(Boolean));
        inspected += batch.length;
        progress.report({ message: inspected + ' files checked' });
      }
    }

    if (token.isCancellationRequested) {
      vscode.window.showInformationMessage('Workspace inspection cancelled. No files were changed.');
      return;
    }

    const report = createReport(inventory, largeFileBytes);
    output.clear();
    output.appendLine(formatReport(report));
    if (truncated) {
      output.appendLine('');
      output.appendLine('NOTE: The configured file limit was reached. This report is partial.');
    }
    output.show(true);

    if (exportMarkdown) {
      const defaultUri = vscode.Uri.joinPath(folders[0].uri, 'workspace-inspection.md');
      const target = await vscode.window.showSaveDialog({
        defaultUri,
        saveLabel: 'Export Markdown report',
        filters: { 'Markdown': ['md'] }
      });
      if (target) {
        const markdown = formatMarkdownReport(report, {
          partial: truncated,
          workspaceNames: folders.map(folder => folder.name)
        });
        try {
          await vscode.workspace.fs.writeFile(target, Buffer.from(markdown, 'utf8'));
          vscode.window.showInformationMessage('Workspace report exported to ' + target.fsPath);
        } catch (error) {
          vscode.window.showErrorMessage('Could not export workspace report: ' + error.message);
        }
      }
    }

    vscode.window.showInformationMessage(
      'Workspace inspection complete: ' + report.fileCount + ' files checked' +
      (truncated ? ' (partial scan)' : '') + '.'
    );
  });
}

function deactivate() {}

module.exports = { activate, deactivate };
