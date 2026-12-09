# Pratham Workspace Inspector

A read-only workspace inventory command for this VS Code fork.

## Command

Run **Pratham: Inspect Workspace** from the Command Palette. The extension scans workspace files without reading their contents or changing them, then writes a report to the **Pratham Workspace Inspector** output channel.

The report includes:
- total files and aggregate size;
- counts by file extension;
- the ten largest files;
- empty files;
- files at or above the configured large-file threshold;
- duplicate basenames with their relative paths.

Common generated and dependency directories such as `.git`, `node_modules`, `out`, `dist`, `build`, `coverage`, `.next` and `.venv` are excluded. Scans are bounded by `prathamWorkspaceInspector.maxFiles` (default 10,000; maximum 50,000) and can be cancelled. If the bound is reached, the report is explicitly marked partial.

## Safety and privacy

The extension only uses workspace file metadata (relative path and size). It does not read file contents, transmit data, create files, or change workspace settings. File-system entries that disappear or cannot be stat'ed during a scan are skipped.

## Tests

Run from this directory:

```sh
npm test
```

The report aggregation logic is deliberately separate from the VS Code API so it can be tested with Node's built-in test runner.

## Markdown export

Run **Pratham: Export Workspace Report** from the Command Palette to scan the current
workspace and save a Markdown report using VS Code's save dialog. The export includes
the scan timestamp, completeness status, file-type counts, large and empty files,
largest files, and duplicate basenames. The extension writes only after the user
chooses a destination; cancellation leaves the workspace unchanged.
