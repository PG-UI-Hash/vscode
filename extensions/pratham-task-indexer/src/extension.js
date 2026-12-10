'use strict';
const vscode = require('vscode');
const { parseMarkers } = require('./parser');
const MAX_FILES = 2000, MAX_FILE_BYTES = 512 * 1024, MAX_RESULTS = 500;
const EXCLUDE = '**/{.git,node_modules,vendor,dist,build,out,.next,.venv}/**';
const GLOB = '**/*.{js,jsx,ts,tsx,py,php,java,kt,swift,go,rs,c,cc,cpp,h,hpp,cs,rb,sh,sql,html,css,scss,md,yml,yaml,json}';
function activate(context) {
  const output = vscode.window.createOutputChannel('Pratham Task Indexer');
  context.subscriptions.push(output, vscode.commands.registerCommand('prathamTaskIndexer.scan', async () => {
    if (!vscode.workspace.workspaceFolders?.length) {
      vscode.window.showInformationMessage('Open a workspace before indexing task markers.');
      return;
    }
    output.clear();
    output.appendLine('Read-only workspace scan. No files are modified.');
    let scanned = 0, skippedLarge = 0, findings = [];
    await vscode.window.withProgress({location: vscode.ProgressLocation.Notification, title: 'Indexing workspace task markers', cancellable: true}, async (progress, token) => {
      const uris = await vscode.workspace.findFiles(GLOB, EXCLUDE, MAX_FILES, token);
      for (const uri of uris) {
        if (token.isCancellationRequested || findings.length >= MAX_RESULTS) break;
        try {
          const stat = await vscode.workspace.fs.stat(uri);
          if (stat.size > MAX_FILE_BYTES) { skippedLarge++; continue; }
          const doc = await vscode.workspace.openTextDocument(uri);
          findings.push(...parseMarkers(doc.getText(), vscode.workspace.asRelativePath(uri, false)));
          scanned++;
          if (scanned % 25 === 0) progress.report({message: scanned + ' files scanned'});
        } catch (error) {
          output.appendLine('Skipped ' + vscode.workspace.asRelativePath(uri, false) + ': ' + error.message);
        }
      }
    });
    findings.sort((a,b) => a.filePath.localeCompare(b.filePath) || a.line-b.line);
    output.appendLine('Files scanned: ' + scanned);
    output.appendLine('Large files skipped: ' + skippedLarge);
    output.appendLine('Markers found: ' + findings.length + (findings.length >= MAX_RESULTS ? ' (result cap reached)' : ''));
    for (const item of findings) output.appendLine('[' + item.kind + '] ' + item.filePath + ':' + item.line + (item.message ? '  ' + item.message : ''));
    output.show(true);
    vscode.window.showInformationMessage('Indexed ' + findings.length + ' task markers in ' + scanned + ' files.');
  }));
}
function deactivate() {}
module.exports = {activate, deactivate};
