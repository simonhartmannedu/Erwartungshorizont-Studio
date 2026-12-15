# Ergebnisbericht – Security, Privacy & Cryptography Upgrade

Stand: 2026-12-15, Ausgangscommit `618e507`. Der Sicherheitsausbau ist mit Commit `492076e` in `main` enthalten; die Dokumentationsprüfung bezieht sich auf den anschließenden Stand `96aee31`. Die ursprünglichen Ausbauanforderungen sind **teilweise erfüllt**; dieser Stand ist keine vollständige Sicherheits-/Releasefreigabe. Die [Anforderungsmatrix](security-requirements.md) begründet jede bewertete Abweichung. Die folgenden Testangaben dokumentieren den damaligen Prüflauf; Browser-Abschlussprüfung siehe [Testnachweise](security-testing.md).

## 1. Ursprüngliche Architektur

React/TypeScript/Vite, sql.js/SQLite als Blob in IndexedDB, lokal gespeicherte Präferenzen, keine Konten oder zentrale Schülerdatenbank. Geschützte Gruppen verwenden native AES-GCM/PBKDF2; Passwörter liegen während der Sitzung in React-Refs. Bewertungen werden für die Sitzung entschlüsselt und beim Speichern wieder verschlüsselt. KI-Dateiübergabe und Vorschlagsimport erfolgen manuell, QR-Zuordnung bleibt lokal. Es gibt keinen Service Worker im geprüften Repository. [Details](security-architecture.md).

## 2. Festgestellte Risiken

Unversionierte Krypto mit globalen historischen Parametern, fehlende Feld-/Datensatzbindung, wiederholte teure Ableitungen, zu frühe Sitzungsfreigabe und wiederholte Namensentschlüsselung. Der bisherige Speicherpfad konnte fehlgeschlagene Änderungen im internen SQLite-Zustand behalten. Auch die synthetischen Demo-Bewertungen wurden vor dem Ausbau zunächst ohne Feldchiffrate erzeugt. Bewusst geleerte Bewertungsfelder konnten alte Chiffrate behalten. Beim asynchronen Entsperren bestand außerdem eine Race-Bedingung zwischen später Wertanzeige und beginnender Punkt-Eingabe; NumberInput synchronisiert diese Anzeige nun vor dem Paint. Ausgewählte KI-Dateien enthalten unveränderte Metadaten und sichtbare Inhalte. Vollbackup-Restore ist noch nicht über alle Domänen atomar; Gruppenmetadaten und historische ungeschützte Werte bleiben Klartext. Ohne Service Worker keine garantierte Offline-Neustartfähigkeit. Strikte Script-CSP fehlt wegen vorhandener Druckskripte.

## 3. Implementierte Verbesserungen

Crypto V2 mit strengem Format-/KDF-Dispatch, Legacy-V1-Leser, AAD für Verifier/Namen/Bewertungsfelder/Backup-Header, verifizierte neue Verschlüsselungen und kurzlebige Krypto-Batches. Gruppenupgrade beim erfolgreichen Entsperren vorbereitet, Quelle währenddessen unverändert. Speicherungen arbeiten auf unabhängigen SQLite-Kopien und committen Datei und Revision atomar; Rücklesen verifiziert Bytes. Fehler stoppen weitere Schreibvorgänge. Vorhandene ursprüngliche Bytes bleiben als technische Wiederherstellungskopie erhalten. Historische localStorage-Kerndaten werden ohne vorhandene IndexedDB-Datei wieder gelesen und nicht gelöscht.

Alle Namen und geschützten Bewertungsfelder werden vor Sitzungsfreigabe geprüft. Namensauflösung wird nur innerhalb der entsperrten Sitzung für das konkrete Chiffrat wiederverwendet; Lock verwirft den Cache. Inaktivität beim Wiederfokussieren wird berücksichtigt, bekannte Logs enthalten keine Error-Objekte mehr. Neue Backup-Exportpfade aktualisieren die innere Feldverschlüsselung; die Demo verschlüsselt ihre Bewertungen vor dem ersten Speichern. Neue QR-Arbeitscodes besitzen 120 Bit Zufall; bestehende Codes bleiben erhalten. Lokale PDF-Datenschutzprüfung zeigt Befunde und fehlende Prüfungen. Produktions-CSP begrenzt lokale Ressourcen und Übertragungswege. Zusätzlich steht die Lerngruppenauswahl als natives Dropdown in der Navigation zur Verfügung.

## 4. Geänderte Dateien

Die vollständige Dateiliste des ursprünglichen Ausbaus steht am Ende dieses Berichts. Dabei wurden keine Dependencies ergänzt und keine Nutzerdatenbanken geöffnet/verändert. Die damalige Prüfung erfolgte vor dem GitHub-Push; inzwischen ist die Implementierung in `main` enthalten. Browser-Tests verwenden isolierte Testprofile und synthetische Daten.

## 5. Alte und neue Parameter

| Parameter | Legacy V1 | V2 |
| --- | --- | --- |
| AES / Modus | 256 Bit / GCM | 256 Bit / GCM |
| PBKDF2-HMAC-SHA-256 | 250.000 Iterationen | 600.000 Iterationen |
| Salt / IV / Tag | 128 / 96 / 128 Bit | 128 / 96 / 128 Bit |
| Kontextbindung | keine | kanonische AAD Version 1 |
| Schlüssel | nicht exportierbar | nicht exportierbar, kurzlebige Batches |

Die historische Konstante wurde nicht erhöht. Neue Parameterwerte sind eine explizite Allowlist. Ein Batch teilt einen Schlüssel und Salt, jedes Feld erhält einen neuen IV. Keine automatische algorithmische Herabstufung.

## 6. Migrationsstrategie

Erkennen → erfolgreich entschlüsseln → prüfen → unabhängig vorbereiten → Neuverschlüsselung mit Probeentschlüsselung → vollständiger Schülerdatenbank-Snapshot → atomarer Revisionsvergleich/Schreiben/Rücklesen/Commit. Bei Fehler bleibt der persistierte Ausgangsstand erhalten. Kein Klartext-Migrationsfile. Namen-/Verifier-Vorbereitung wiederholbar; reguläre Bewertungen werden mit frischen IVs gespeichert. Vollständige Grenzen und Wiederherstellungsschritte: [Migrationsdokument](crypto-migration.md).

## 7. Kompatibilitätsmatrix

Die [detaillierte Matrix](compatibility-matrix.md) trennt Rückwärtskompatibilität, Vorwärtskompatibilität und Rollback. V1 und gemischte Bestände werden gelesen. Neue V2-Daten sind nicht vollständig durch alte Anwendungen lesbar. Keine vollständige Rückkehr auf einen alten Programmstand mit allen danach entstandenen Änderungen ohne gesonderten Legacy-Export.

## 8. Backup-Kompatibilität

Backup-Version 1 und 2 bleiben als Leser erhalten, unabhängig von cryptoVersion. Neue Backups nutzen Crypto V2 und authentifizieren Typ, Version, Zeitpunkt sowie gegebenenfalls Schuljahr. Historische Datenbankbackup-Fixtures und aktuelle Roundtrips sind automatisiert geprüft. Historische Voll-/Schuljahresfixtures sind nicht vollständig vorhanden. Problematische Altimporte geschützter Klartextbewertungen und domänenübergreifende Restore-Atomizität bleiben Freigabepunkte. Ein beschädigter oder falsch entschlüsselter Container wird vor der Vorschau abgelehnt.

## 9. QR-Korrektur-Kompatibilität

Bestehende IDs und historische Bogencheck-Decoder bleiben unverändert. Neue Codes: 24 zufällige Zeichen aus einem Alphabet mit 32 Zeichen, gruppiert zur Lesbarkeit, 120 Bit Entropie. Zuordnung im geschützten Assessment, kein externer Identitätsdienst. Mehrseiten-, Fremdcode-, Paket-/Rubrik-, Duplikats- und Punkteprüfungen bleiben erhalten. QR ist keine Authentifizierung; SHA-256 ist keine Signatur.

## 10. Datenschutzverbesserungen

Lokale PDF-Metadaten-/Anhang-/Formular-/Annotationsprüfung, bekannter lokaler Textabgleich, Dateivorschau und explizite offene Prüfungen. Kein externes OCR oder KI-Netzwerk. Originaldateinamen werden neutralisiert; Originaldateiinhalte werden unverändert mitgegeben. Keine vollständige Anonymität und keine garantierte Zulässigkeit externer Dienste. Reale neue Gruppen sind bereits standardmäßig geschützt. Ungeschützte historische Gruppen bleiben nutzbar. [Preflight-Grenzen](privacy-preflight.md), [rechtlicher Kontext](security-legal-context.md).

## 11. Durchgeführte Tests

Vorher 135 Unit-Tests, Lint, TypeScript, Node-Regression, Produktionsbuild und 116 Browserfälle in Chromium/Firefox. Ergänzt: Crypto-/Migrations-/Preflight-Units und Browserfälle für Dropdown, Speicherabbruch und Legacy-localStorage-Migration. Produktionsabhängigkeiten mit npm-Audit geprüft; lokale synthetische Benchmarks ausgeführt.

## 12. Testergebnisse

150/150 Unit-Tests in 35 Dateien, Lint, TypeScript, Node-Regression und Produktionsbuild bestanden. **122/122 Fälle der vollständigen Browser-Abschlussprüfung bestanden in Chromium und Firefox (3,5 Minuten)**. Zusätzlich 12/12 Wiederholungsprüfungen für Layout/Punkteingabe. Ausgangs-Browsertests: 116/116 bestanden. Zwischenfehler, abgebrochene Läufe und ihre Korrekturen sind im [Testbericht](security-testing.md) offengelegt. Das endgültige Pages-Artefakt wurde neu gebaut und bestand **2/2** separate Browserprüfungen für Landingpage, `/app` und `/demo`. Der Produktions-Abhängigkeitsaudit meldet 0 bekannte Schwachstellen. Hardware-, Crash- und weitere ausdrücklich offene Prüfungen sind nicht als bestanden gewertet.

## 13. Performanceauswirkungen

Native asynchrone KDF mit höherem Arbeitsfaktor. Batches vermeiden Ableitung je Bewertungsfeld, ein sitzungsgebundener Namenscache verhindert die Wiederholung im Such-/Anzeige-/Exportpfad. Optimierte Base64-Verarbeitung reduziert die beobachtete Entschlüsselung eines synthetischen ca. 10-MB-Backups von rund 11,3 s im Zwischenstand auf 0,39 s. Lokaler 180-Felder-Batch rund 0,22 s. Das sind einzelne Node-Messwerte, keine iPad-/Chromebook-/Schul-PC-Leistungszusage. Zusätzliche SQLite-Kopie und Recovery benötigen Speicher; große JSON-/PDF-Verarbeitung bleibt aufwendig.

## 14. Verbleibende Risiken

Schwache Passwörter, entsperrte/kompromittierte Geräte und Browser-Addons, XSS/kompromittierte Auslieferung, V1 ohne AAD, Klartextmetadaten/defaultSignature/ungeschützte Altgruppen, sensible Downloads, sichtbare Handschrift/Namen, vollständiger Datenbank-Rollback, nicht revisionsbewusste Altschreiber, noch nicht vollständig koordinierte Restores und nicht abschließend überprüfte UI-/Tab-Sitzungsgrenzen. Technische Recovery hält alte Daten einschließlich später gelöschter Datensätze länger vor. [Bedrohungsmodell](threat-model.md).

## 15. Nicht implementiert und Begründung

- Produktive Envelope Encryption/Passwortwechsel/DEK-Rotation: nur nach eigenem transaktionalem Schlüssel- und Wiederherstellungskonzept.
- Vollständig atomarer Restore aller drei Domänen und Reparatur aller geschützten Klartext-Altimporte: bestehender UI-/Speicherfluss benötigt weitere Koordination; nicht als erledigt ausgegeben.
- Verlustfreier Legacy-Export und fertiger Rollback-/Recovery-Aufbewahrungsassistent: Auswirkungen auf Datenschutz, aktuelle Arbeitsstände und alte Programmstände noch offen.
- Automatische PDF-/EXIF-Bereinigung/rasterbasierter PDF-Neuexport: fachliche Erhaltung, Auflösung und QR-/Barrierefreiheit nicht vollständig getestet.
- Strikte Script-CSP: bestehende Druckskripte zuerst kompatibel umstellen.
- Vollständige Offline-Neustartfähigkeit/PWA-Updateprotokoll: kein vorhandener Service Worker; wäre eine gesonderte Auslieferungsänderung.
- Globale Tabsperre, vollständiger UI-Klartext-Audit, Hardware-/Crashmatrix und unabhängiges Security-Review: noch offen, keine erfundenen Nachweise.
- Vollständige BSI-/rechtliche Aktualitätsfreigabe: offizielle Abrufe teilweise technisch eingeschränkt, keine pauschale Zulassung.

## 16. Rollback-Anleitung

Alle Tabs schließen, aktuellen neuen Stand verschlüsselt sichern und separat erhalten. Alte Version nur mit einer Kopie eines kompatiblen historischen Backups oder des gesicherten ursprünglichen SQLite-Stands in einem getrennten Browserprofil prüfen. Das Originalprofil nicht als ersten Wiederherstellungsversuch überschreiben. Die technische Vorgängerkopie ist kein Backup aller späteren Änderungen. Details: [Rollback](crypto-migration.md). Keine automatische Kryptografie-Herabstufung.

## 17. Empfehlungen für die nächsten Entwicklungsschritte

Zuerst Restore-Atomizität/Altimport-Reparatur und Recovery-Aufbewahrung einschließlich explizitem Legacy-Rollback abschließen. Danach reale Geräte-/Crash-/Altversionstests und UI-/Tabsitzungsreview. Anschließend Envelope-/Rotationsmodell, strikte Script-CSP mit kompatiblen Druckfenstern und ein gesondertes Offline-/Updatekonzept. PDF-Neuexport erst nach fachlichem/visuellem Äquivalenznachweis und unabhängiges Sicherheitsreview vor breitem Einsatz.

## 18. Release Notes für Anwender

Die Navigation bietet eine direkte Lerngruppenauswahl. Neue geschützte Daten verwenden einen stärkeren und versionierten lokalen Verschlüsselungsschutz; bestehende Passwörter bleiben erhalten. Vor dem freiwilligen KI-Dateiexport zeigt eine lokale Datenschutzprüfung Hinweise und ihre Grenzen. Dateien werden weiterhin nicht automatisch hochgeladen oder vollständig anonymisiert. Neue Backups benötigen eine App mit Crypto-V2-Unterstützung. Die Implementierung ist in `main` enthalten; offene Anforderungen und die Grenzen der technischen Vorgängerkopie bleiben bestehen.

## Dateiliste

- [CHANGELOG.md](../CHANGELOG.md)
- [README.md](../README.md)
- [SECURITY.md](../SECURITY.md)
- [docs/compatibility-matrix.md](../docs/compatibility-matrix.md)
- [docs/crypto-migration.md](../docs/crypto-migration.md)
- [docs/data-and-privacy.md](../docs/data-and-privacy.md)
- [docs/privacy-preflight.md](../docs/privacy-preflight.md)
- [docs/qr-correction.md](../docs/qr-correction.md)
- [docs/security-architecture.md](../docs/security-architecture.md)
- [docs/security-legal-context.md](../docs/security-legal-context.md)
- [docs/security-requirements.md](../docs/security-requirements.md)
- [docs/security-testing.md](../docs/security-testing.md)
- [docs/security-upgrade-report.md](../docs/security-upgrade-report.md)
- [docs/threat-model.md](../docs/threat-model.md)
- [e2e/correction-layout.spec.ts](../e2e/correction-layout.spec.ts)
- [e2e/security-upgrade.spec.ts](../e2e/security-upgrade.spec.ts)
- [e2e/task-insertion.spec.ts](../e2e/task-insertion.spec.ts)
- [landing/datenschutz/index.html](../landing/datenschutz/index.html)
- [regression/run.cjs](../regression/run.cjs)
- [scripts/benchmark-crypto.mjs](../scripts/benchmark-crypto.mjs)
- [scripts/create-security-fixtures.mjs](../scripts/create-security-fixtures.mjs)
- [src/App.tsx](../src/App.tsx)
- [src/app/AppNavigation.tsx](../src/app/AppNavigation.tsx)
- [src/components/QrAiExchange.tsx](../src/components/QrAiExchange.tsx)
- [src/components/ui.tsx](../src/components/ui.tsx)
- [src/infrastructure/validation/persistedData.ts](../src/infrastructure/validation/persistedData.ts)
- [src/types.ts](../src/types.ts)
- [src/utils/__fixtures__/legacyCrypto.json](../src/utils/__fixtures__/legacyCrypto.json)
- [src/utils/answerSheets.ts](../src/utils/answerSheets.ts)
- [src/utils/backup.ts](../src/utils/backup.ts)
- [src/utils/crypto.test.ts](../src/utils/crypto.test.ts)
- [src/utils/crypto.ts](../src/utils/crypto.ts)
- [src/utils/cryptoMigration.test.ts](../src/utils/cryptoMigration.test.ts)
- [src/utils/cryptoMigration.ts](../src/utils/cryptoMigration.ts)
- [src/utils/export.ts](../src/utils/export.ts)
- [src/utils/privacyPreflight.test.ts](../src/utils/privacyPreflight.test.ts)
- [src/utils/privacyPreflight.ts](../src/utils/privacyPreflight.ts)
- [src/utils/qrSubmissionPdf.ts](../src/utils/qrSubmissionPdf.ts)
- [src/utils/storage.ts](../src/utils/storage.ts)
- [src/utils/studentDatabase.ts](../src/utils/studentDatabase.ts)
- [src/utils/students.test.ts](../src/utils/students.test.ts)
- [src/utils/students.ts](../src/utils/students.ts)
- [src/vite-env.d.ts](../src/vite-env.d.ts)
- [vite.config.ts](../vite.config.ts)
