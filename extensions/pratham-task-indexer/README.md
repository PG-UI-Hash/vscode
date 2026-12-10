# Pratham Task Indexer

A read-only VS Code extension that indexes TODO, FIXME, HACK and XXX markers.

Run **Pratham: Index Workspace Tasks** from the Command Palette. Results appear
in the **Pratham Task Indexer** output channel, sorted by file and line.

The extension scans at most 2,000 matching files, skips files larger than
512 KiB, caps output at 500 findings, excludes common generated/dependency
folders, and does not transmit workspace contents or modify source files.

Run the parser tests with Node 20:
`node --test test/parser.test.js`
