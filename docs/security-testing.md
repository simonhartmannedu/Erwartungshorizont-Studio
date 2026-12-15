# Sicherheits- und Kompatibilitätsprüfung

## Ausgangszustand vor den Änderungen

- `npm test`: 32 Dateien, 135 Tests bestanden.
- `npm run lint`: bestanden.
- `npm run typecheck`: bestanden.
- `npm run test:regression`: bestanden.
- `npm run build`: bestanden; vorhandene Warnung über große JavaScript-Chunks.
- `npm run test:e2e:preview`: nach Installation der fehlenden Playwright-Browser und Start außerhalb der Socket-Sandbox **116/116 bestanden**, Chromium und Firefox, 7,7 Minuten. Hier wurde der unveränderte Ausgangsbuild geprüft.

Die ersten Startversuche ohne installierte Browser bzw. mit gesperrtem lokalen Testserver haben keine Anwendungstests ausgeführt. Sie sind keine App-Regression und keine bestandene Prüfung.

## Ergänzte automatisierte Prüfungen

`crypto.test.ts`: unabhängige Legacy-Entschlüsselung, exakte Passwortbytes, V2/Unicode/Leertext, falsches Passwort, manipulierte IV/Salt/Ciphertext/AAD-Kontexte, entfernte/unbekannte Metadaten, KDF-Allowlist vor Ableitung, Gruppentrennung, Arbeit-/Person-/Feldtrennung, 64 frische IVs im Batch, nicht exportierbarer Schlüssel und nur eine Ableitung im Batch.

`cryptoMigration.test.ts`: historische Datenbankbackup-Umschläge V1 und V2 mit Legacy-Krypto, Mischformat-Roundtrip, Nullpunkte, Kommentare, Teilnahme und historischer QR-Code, Erhaltung der Quelle bei Fehlern, idempotente Namensvorbereitung, neue Backup-Headerauthentifizierung und bewusst geleerte Inhalte.

`privacyPreflight.test.ts`: lokaler normalisierter Textabgleich, keine Ausgabe lokaler Namen/Originaldateinamen im Bericht, nicht durchgeführte EXIF-Prüfung ausdrücklich offen und Abbruch bei verworfener Auswahl.

`security-upgrade.spec.ts`: Dropdown-Wechsel mit Wiederverriegelung, synthetischer `QuotaExceededError` mit anschließend unverändertem Browserdatenbestand, historische localStorage-Gruppe mit gleichem Passwort nach Formatwechsel und Neustart. Alle Testdaten sind synthetisch.

Der bestehende Node-Regressionstest erzeugt historische Chiffrate jetzt unabhängig mit `node:crypto` und den festen historischen Parametern. Ein sogenannter Legacy-Test darf nicht versehentlich den aktuellen V2-Schreiber benutzen. Ein gezielt erzeugtes Schema-99-Backup bindet seinen gültigen äußeren V2-Kontext, damit weiterhin tatsächlich die innere Schemaablehnung getestet wird.

## Entwicklungsprüfungen und Korrekturen

Eine Zwischenprüfung ergab 5 Browserfehler bei 120 Fällen: mehrfache KDF-Arbeit für Namen verursachte Chromium-Zeitlimits; ein Firefox-Drucklauf endete auf der Speicherfehleransicht. Die Namensauflösung wurde sitzungs-/chiffratgebunden gecacht, der Demo-Namensaufbau gebündelt und der IndexedDB-Schreibpfad auf reine Request-Callbacks ohne await-Grenzen umgestellt. Die genaue Ursache des einzelnen früheren Firefox-Speicherfehlers war mangels Detaildiagnose nicht abschließend bewiesen; die neue Abschlussprüfung muss die geänderten Pfade bestätigen. Das frühere fehlerhafte Ergebnis wird nicht als bestanden dargestellt.

Beim gleichzeitigen Betrieb großer Browserläufe und Benchmarks erreichten drei Krypto-Tests das bisherige 5-Sekunden-Limit. Die Krypto-Suites haben jetzt 20 Sekunden Zeit, ohne ihre Assertions oder KDF-Parameter zu reduzieren. Nachfolgend bestanden 150 Tests in 35 Dateien. Die Browser-Zeitlimits wurden nicht pauschal erhöht.

Ein weiterer Abschlussversuch wurde nach drei Startup-Fehlern abgebrochen (zwei laufende Fälle unterbrochen, 117 nicht ausgeführt): Der neue Schutz gegen unverschlüsselte Speicherung erkannte einen historischen Demo-Initialisierungspfad, der synthetische Bewertungen zunächst als Klartext erzeugte. Die Demo verschlüsselt nun vor ihrer ersten Speicherung. Dieser abgebrochene Lauf ist kein bestandener Test. Die anschließende gezielte Prüfung bestätigte die reparierten Anzeige-/Druck-/Exportpfade. Ein Fehler im neuen Testloader (JSON-Importattribut unter Node) wurde durch explizites Lesen der synthetischen Datei behoben; danach bestanden alle sechs neuen Sicherheits-Browserfälle in beiden Browsern.

Die folgende Vollprüfung zeigte einen Timingfehler im bestehenden Einfügetest: Er las den Vorherzustand noch aus gesperrten Punktfeldern. Da die Demo jetzt bereits verschlüsselt startet, waren dort Platzhalter statt der entschlüsselten Punkte zu sehen. Der Test wartet nun ausdrücklich auf das freigegebene Eingabefeld, bevor er den späteren Erhalt derselben Punkte prüft. Keine fachliche Assertion wurde entfernt.

Eine weitere Firefox-Prüfung deckte einen Eingabekonflikt während der Wertübernahme auf (beobachtet: „52.5“ statt „2.5“). Die Anzeige eines entschlüsselten NumberInput-Werts wird deshalb jetzt vor der Bildschirmfreigabe synchronisiert (`useLayoutEffect`); der Test wartet zusätzlich auf die vollständig entsperrte Sitzung. Der bei diesem Fehler gestoppte Lauf bestand 71 Fälle, ein Fall schlug fehl, einer wurde unterbrochen und 49 wurden nicht ausgeführt. Diese Zwischenbilanz ist kein vollständiger erfolgreicher Abschluss. Der betroffene Layout-/Eingabepfad bestand anschließend **12/12 Wiederholungsprüfungen**: jeweils drei Durchläufe der zwei Layouttests in Chromium und Firefox.

## Abschließende Ergebnisse

Der endgültige Produktionsbuild bestand die komplette Browser-Suite: **122/122 Tests in Chromium und Firefox, 3,5 Minuten**. Keine übersprungenen oder als erfolgreich ausgegebenen abgebrochenen Fälle in diesem Abschlusslauf.

| Prüfung | Abschlussergebnis |
| --- | --- |
| Unit-Tests | 35 Dateien, **150/150 bestanden** |
| Bestehende Node-Regression | bestanden |
| ESLint | bestanden |
| TypeScript | bestanden |
| Produktionsbuild | bestanden; bekannte Warnung über große JS-Chunks |
| Vollständige Browser-Suite | **122/122 bestanden**, Chromium/Firefox |
| Wiederholte Layout-/Punkteingabe | **12/12 bestanden** |
| Pages-Artefakt | endgültiges Artefakt neu gebaut; **2/2 bestanden**, Chromium/Firefox, 5,9 Sekunden |
| Produktions-Dependency-Audit | 0 gemeldete bekannte Schwachstellen |


`npm run build:pages` und `npm run test:pages:artifact`: lokales Pages-Artefakt erfolgreich erstellt; **2/2 Browserprüfungen bestanden**, einschließlich relativer WASM-Ressourcen und getrennter Datenhaltung unter `/app` und `/demo`.

`npm audit --omit=dev --json`: erfolgreich gegen das offizielle npm-Register, 0 bekannte Schwachstellen im Produktions-Abhängigkeitsbaum. Der erste Sandbox-Abruf scheiterte an DNS; anschließend mit genehmigtem Netzwerkzugriff ausgeführt. Das ist kein Nachweis der Abwesenheit sämtlicher Bibliotheks-/Supply-Chain-Risiken und kein vollständiger Dev-Dependency-Audit.

## Lokale Performance-Messung

Reproduzierbar mit `node scripts/benchmark-crypto.mjs` (hier Node 26.13.1, native Web Crypto, ein lokaler Entwicklungsrechner; keine Hardwareemulation). Synthetische Inhalte, keine Datenübertragung.

| Messung | Beobachtung |
| --- | ---: |
| V2 einzelnes Feld verschlüsseln, einschließlich Probeentschlüsselung | 250,2 ms |
| V2 einzelnes Feld entschlüsseln | 207,9 ms |
| 30 Personen × 6 Felder im Schreibbatch | 223,6 ms |
| dieselben 180 Felder im Lesebatch | 213,3 ms |
| ca. 10 MB Backup verschlüsseln | 1.271,1 ms |
| ca. 10 MB Backup entschlüsseln | 386,6 ms |

Die Werte sind Einzelmessungen und keine allgemeinen Leistungszusagen. Im früheren Implementierungsstand dauerte derselbe große Base64-Lesepfad 11,3 Sekunden; mehrfaches Dekodieren und byteweise Stringverkettung wurden entfernt. KDF-Kosten steigen nominell von 250.000 auf 600.000 Iterationen. Batches vermeiden Wiederholungsarbeit bei mehreren Feldern; Legacy-Felder mit je eigenem Salt brauchen beim ersten Entsperren weiterhin einzelne Ableitungen. JSON/Base64 und sehr große PDFs können den Hauptthread weiter belasten.

## Nicht ausgeführt / noch offen

- Reale ältere Schul-PCs, Chromebooks, iPads, Smartphones und leistungsschwache Hardware; Safari/WebKit.
- Physischer Stromausfall, Prozessabbruch an jedem Migrationspunkt, Speichercontroller-/Dateisystemfehler.
- Vollständige historische Voll-/Schuljahresbackup-Fixtures und deren Kombinationen mit Klartextbewertungen in geschützten Gruppen.
- Versionen, die das Revisionsprotokoll ignorieren; globale Sperrsynchronisierung mehrerer Tabs.
- Garantierter kompletter Offline-Reload: kein Service Worker im Ausgangsstand; nicht als implementiert ausweisen.
- Neues rasterbasiertes bereinigtes PDF mit Lesbarkeits-/QR-Äquivalenznachweis, EXIF-Bereinigung und OCR.
- Manuelles Screenreader-/Tastatur-Audit aller neuen Zustände, unabhängiger Penetrationstest/Kryptografie-Review.
- Der Produktivserver und seine tatsächlichen HTTP-Header wurden nicht vollständig geprüft; der URL-Abruf war technisch nicht erfolgreich.
- Reale personenbezogene Schülerdaten wurden weder verwendet noch geprüft.
