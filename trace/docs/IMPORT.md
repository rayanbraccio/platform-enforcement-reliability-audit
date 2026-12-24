## Importing files in Trace

`parseFile(file, lang)` accepts a browser File and returns a promise for an array of tables. Each table contains a name, an array of header strings and an array of rows of strings. The error language defaults to French. Use `en` for English.

- CSV supports quoted fields, doubled quotes, embedded line breaks, comma, semicolon, tab and pipe delimiters. An Excel `sep=` directive takes precedence. TSV defaults to tab. Text should be UTF-8, Windows-1252 or UTF-16 with a byte order mark.
- XLSX reads standard unencrypted workbooks in memory, including shared and inline strings, numeric values and common Excel date formats. The importer keeps every worksheet with data, including hidden ones. Choose the intended sheet when a workbook contains more than one. The browser must support DOMParser and deflate-raw DecompressionStream.
- The first nonblank row supplies headers. Missing and duplicate labels are disambiguated. Short rows gain empty cells. Wholly blank rows and sheets with no data after the header are skipped. A parsed row index may differ from an original spreadsheet row number.
- Values remain text. Store IDs as text to preserve leading zeroes. Number formats, including custom ID masks, are generally ignored. Common date formats become YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss without a time zone. Excel dates remain subject to the source file’s precision.
- Formulas are never evaluated. Only a cached result can be read, which may be absent or stale. For reproducible comparisons, export the calculated values to CSV. No linked file is opened.
- Limits per file are 12 MiB, 100,000 nonblank data rows, 128 columns and 1,500,000 rectangular data cells across sheets. ZIP limits are 4,096 entries, 28 MiB per XML part and 36 MiB of decompressed parts in total. Legacy XLS, XLSB, macro-enabled XLSM, protected archives and ZIP64 are unsupported. Export a smaller CSV if a limit is exceeded.

The parser makes no network requests and writes nothing to storage. Treat file names, headers and cell contents as untrusted text when displaying or exporting results.
