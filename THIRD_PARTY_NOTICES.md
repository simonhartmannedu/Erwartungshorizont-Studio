# Hinweise zu Drittmaterial

## Webfonts

Die lokalen WOFF2-Teilmengen von Fraunces und Manrope stehen unter der SIL Open Font License 1.1.

- Fraunces: Copyright 2018 The Fraunces Project Authors; Quelle und Lizenz: <https://github.com/google/fonts/tree/main/ofl/fraunces>
- Manrope: Copyright 2018 The Manrope Project Authors; Quelle und Lizenz: <https://github.com/google/fonts/tree/main/ofl/manrope>

Die Schriftdateien sind unveränderte Webfont-Teilmengen. Der Projektcode bleibt `AGPL-3.0-only`; die Schriftlizenzen werden dadurch nicht geändert.

## Marken-Icons

Die in der Landingpage verwendeten SVG-Marken-Icons für GitHub, Ko-fi und Bluesky stammen von [Simple Icons](https://simpleicons.org/) und stehen unter [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Theme-Icons

Die Sonnen- und Mond-Icons des Farbschema-Schalters stammen aus [Heroicons](https://github.com/tailwindlabs/heroicons) von Tailwind Labs, Inc. und stehen unter der MIT-Lizenz.

Copyright (c) Tailwind Labs, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## ZIP-Korrekturpakete

Für das lokale Zusammenstellen von Originalklausur, EWH und ausgewählten Schülerdateien verwendet die Anwendung [JSZip 3.10.1](https://github.com/Stuk/jszip). Die bereits über den Word-Export vorhandene Bibliothek wird dafür als direkte Abhängigkeit geführt und unter der angebotenen MIT-Lizenz genutzt.

Copyright (c) 2009-2016 Stuart Knightley, David Duponchel, Franz Buchinger, António Afonso

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.


## Lokales Lesen der Sammel-PDF

[Mozilla PDF.js / pdfjs-dist 6.5.438](https://github.com/mozilla/pdf.js) wird unter Apache-2.0 zum lokalen Lesen der PDF-Seiten verwendet. Worker, Schriftressourcen, CMaps und Bilddecoder werden mit der Anwendung ausgeliefert, ohne CDN. Die zugehörigen Lizenztexte einschließlich der Bilddecoder und Standardschriften liegen unter [public/licenses/pdfjs](public/licenses/pdfjs).

Die schon durch die Kamera-Funktion vorhandene Bibliothek [@zxing/library 0.23.0](https://github.com/zxing-js/library) wird auch direkt zum lokalen Lesen der QR-Codes aus gerenderten PDF-Seiten genutzt. Lizenz: Apache-2.0; vollständiger Text unter [public/licenses/zxing-library-LICENSE](public/licenses/zxing-library-LICENSE).
