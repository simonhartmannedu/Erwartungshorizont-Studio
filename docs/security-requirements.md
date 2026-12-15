# Anforderungsbewertung des Master-Prompts

Stand 2026-12-15. „Erfüllt“ bezeichnet den nachweisbaren lokalen Entwicklungsstand einschließlich vorhandener Funktionen; nicht eine Garantie für jedes historische Gerät/Backup. Nicht ausgeführte Prüfungen sind keine bestandenen Prüfungen. Die Definition of Done ist insgesamt **teilweise erfüllt**. Nachweise: [Testbericht](security-testing.md), [Architektur](security-architecture.md), [Migration](crypto-migration.md).

| Referenz / Anforderung | Status | Nachweis oder begründete Abweichung |
| --- | --- | --- |
| 1 Bestehende Anwendung inkrementell weiterentwickeln | Erfüllt | React/SQLite-Architektur beibehalten, lokale Implementierung |
| 1 Local First, keine zentrale Schülerdatenbank/Benutzerkonten | Erfüllt | keine entsprechende Infrastruktur ergänzt |
| 1 Keine Telemetrie/automatische personenbezogene Übermittlung | Erfüllt | keine neue Datenverbindung; vorhandener Browser-Netzwerktest |
| 1 Privacy by Design/Default | Teilweise erfüllt | geschützte Neuanlage, Kontextbindung; Metadaten/Altgruppen/Recovery bleiben Grenzen |
| 1 Offline First | Teilweise erfüllt | lokale Verarbeitung; kein Service Worker und kein garantierter Offline-Reload |
| 1 Pädagogische Bewertungshoheit | Erfüllt | Vorschläge und fachliche Bestätigung getrennt |
| 2 Vorrang Datenintegrität / keine destruktiven Migrationen | Teilweise erfüllt | unabhängige Arbeitskopie/atomarer Gruppensnapshot; umfassende Garantie für alle Altimporte offen |
| 2 Bestehende IndexedDB und localStorage | Erfüllt | additive Schlüssel, historische Kerneinträge nur ohne SQLite-Snapshot gelesen, Originale erhalten |
| 2 Verschlüsselte/unverschlüsselte Gruppen, Namen und Listen | Teilweise erfüllt | Leser erhalten, V1-Fixtures; nicht jede reale historische Datei verfügbar |
| 2 Klausuren, EWH, Punkte, Noten, Kommentare, Rückmeldungen | Teilweise erfüllt | bestehende Regression und neue Roundtrips; problematische Altimporte dokumentiert |
| 2 Historische QR-Zuordnungen/Korrekturpakete/KI-Imports | Erfüllt | Decoder und Importversionen erhalten; IDs nicht neu vergeben |
| 2 Alle Backuparten/historischen Exporte | Teilweise erfüllt | Leser erhalten; eingefrorene Voll-/Schuljahres-Altfixtures unvollständig |
| 2 Einstellungen und unveränderte Passwörter | Erfüllt | keine Zurücksetzung; synthetischer Test mit exakten Passwortbytes |
| 2 Keine erneute Dateneingabe, Pflicht-Exporte oder Passwortwechsel | Erfüllt | normale erfolgreiche Entsperrung reicht für Gruppenupgrade |
| 2 Rückwärts-/Vorwärtskompatibilität/Rollback unterscheiden | Erfüllt | eigene Matrix; kein pauschaler Vorwärts-/Rollback-Anspruch |
| 3 Relevantes Repository vor Änderungen analysieren | Erfüllt | Crypto, SQLite/IndexedDB, Modelle, Import/Export, Sessions, QR, PDF, Build und Dokumentation geprüft |
| 3 Zehn Fragen zur Datenhaltung, Formaten, Keys, Lock, KI, Netzwerk, Regression | Erfüllt | Architektur, Bedrohungsmodell und Ausgangsbericht |
| 3 Interne Kompatibilitätsmatrix und Ausgangstests | Erfüllt | 135 Unit-, Regression-, Lint-, Typ-/Build-Prüfung; 116 Browser-Ausgangstests |
| 3 Architektur bewahren | Erfüllt | keine komplette Neuschreibung oder Schemaersetzung |
| 4 Unversioniertes Legacy V1 verifizieren und lesen | Erfüllt | unabhängige Node-Fixtures: AES-GCM/PBKDF2-SHA-256/250.000 |
| 4 Additives versioniertes Kryptomodell | Erfüllt | Crypto V2 separat von DB-, Anwendungs- und Backup-Version |
| 4 Erkennung, Laufzeitprüfung, unbekannte Versionen/Manipulationen | Erfüllt | strikte Metadaten-, Base64-, Byte-/KDF-Prüfung; kein Legacy-Fallback |
| 4 Kontrollierte Migration und verständliche Fehler | Teilweise erfüllt | Gruppenpfad und Standardfehler; beschädigte Gruppen werden im Hauptdialog teils als falsches Passwort zusammengefasst |
| 4 Algorithmische Downgrades verhindern | Erfüllt | feste Allowlist und AAD; kein automatischer Legacy-Schreiber |
| 5 Native AES-256-GCM und 600.000 PBKDF2-SHA-256 | Erfüllt | neue Schreibvorgänge; Legacy-Konstante separat |
| 5 128-Bit-Salt, 96-Bit-IV, 128-Bit-Tag, CSPRNG | Erfüllt | Web Crypto; frischer IV pro Feld, neuer Salt pro Batch |
| 5 Nicht exportierbare operative Schlüssel | Erfüllt | deriveKey false; Unit-Nachweis |
| 5 OWASP/NIST/MDN/BSI aktuell prüfen | Teilweise erfüllt | drei offizielle Quellen geprüft; offizieller BSI-Abruf technisch blockiert |
| 5 Importierte KDF-Parameter gegen DoS begrenzen | Erfüllt | nur tatsächlich ausgegebene Parameter; Ableitung nicht bei ungültigen Werten |
| 5 Desktop/Schul-PC/Chromebook/iPad/Smartphone/schwache Geräte | Teilweise erfüllt | Desktop-Browser und lokaler Node-Benchmark; weitere reale Geräte nicht ausgeführt |
| 5 UI unnötig nicht blockieren | Teilweise erfüllt | native asynchrone KDF, Batches, Namenscache, seitenweises Yield; große JSON/Base64-Arbeit weiterhin Hauptthread |
| 6 Migration erst nach erfolgreichem Unlock | Erfüllt | keine Entschlüsselung/Umstellung ohne Passwortprüfung |
| 6 Entschlüsselung und vollständige Validierung | Teilweise erfüllt | verschlüsselte Felder validiert; maximale Aufgabenwerte nicht in jeder historischen Gruppe rekonstruierbar |
| 6 Neuverschlüsselung, Probeentschlüsselung, Vergleich | Erfüllt | jeder neue Ciphertext vor Rückgabe byteweise geprüft |
| 6 Atomare Speicherung und gespeicherte Bytes prüfen | Erfüllt | ganzer Schülerdatenbank-Snapshot + Revision in einer IDB-Transaktion |
| 6 Keine Klartext-Migrationsdaten auf Datenträger | Erfüllt | reine Speicher-Vorbereitung; Recovery enthält unveränderte Originalbytes |
| 6 Fehler lassen ursprünglichen Zustand bestehen | Teilweise erfüllt | Arbeitskopie/Abbruchtest; domänenübergreifender Restore offen |
| 6 Keine Teilüberschreibung zusammengehöriger Gruppendaten | Erfüllt | Namen und Bewertungsfelder in einem Snapshot |
| 6 Browserabsturz/Stromausfall/Tabschluss/Speicherplatzmangel | Teilweise erfüllt | IDB-Atomizität und synthetischer Quota-Test; physische Unterbrechungen nicht vollständig ausgeführt |
| 6 Wiederaufnehmbar und idempotent | Teilweise erfüllt | Namenupgrade wiederholbar; reguläre Speicherung absichtlich mit neuen IVs; nicht alle Crashpunkte automatisiert |
| 6 Parallele Tabs und ältere Versionen | Teilweise erfüllt | Revisions-CAS geprüft; Versionen ohne Protokoll und nachträglich gestartete Altanwendungen nicht vollständig abgegrenzt |
| 6 Verschlüsselter Recoverypfad/temporäre Daten entfernen | Teilweise erfüllt | Originalchiffrate erhalten, aber kein zusätzlicher Gesamtcontainer; Aufbewahrungs-/Lösch-UI fehlt |
| 6 Keine Crypto-Awaits in IDB-Transaktion | Erfüllt | gesamte Crypto vorher, nur IDB-Requests innerhalb |
| 7 AAD mit stabilem Kontext und kanonischer Serialisierung | Erfüllt | feste JSON-Tupel und erwartete technische IDs |
| 7 Keine Namen/unnötigen PII in AAD | Erfüllt | technische IDs; Backup-Metadaten bewusst gebunden |
| 7 AAD aus erwarteter Verwendung, nicht Chiffrat selbst | Erfüllt | kein gespeichertes vertrauenswürdiges context-Feld |
| 7 Austausch von Namen/Bewertungen/Arbeiten verhindern | Teilweise erfüllt | V2 kontextgebunden getestet; V1 ohne AAD kann das nachträglich nicht leisten |
| 7 Backup, Verschieben, Duplizieren, ID-Wechsel, Schuljahr | Teilweise erfüllt | Restore mit gleichen IDs, explizite Gruppenkopie neu verschlüsselt; beliebiges Umnummerieren erfordert neue Verschlüsselung und weitere Tests |
| 7 Legacy ohne AAD lesbar | Erfüllt | Legacy-Tests |
| 8 Envelope prüfen / nur sicher produktiv einführen | Erfüllt | bewusst nicht produktiv; Voraussetzungen dokumentiert |
| 8 KEK/DEK, sicheres Wrapping, Passwortwechsel, echte Rotation | Nicht erfüllt | eigenes transaktionales Schlüsselmodell noch nicht eingeführt |
| 8 Modularität und Schlüsseltrennung vorbereiten | Teilweise erfüllt | isolierte Crypto-/Batch-/Migrationsmodule; vollständige Envelope-Schnittstelle offen |
| 9 Keine persistenten Passwörter/Klartextschlüssel | Erfüllt | kein entsprechender neuer Speicherpfad gefunden oder eingeführt |
| 9 Keine Passwörter/Keys/PII in Logs | Teilweise erfüllt | Error-Objekte aus bekannten Logs entfernt; kein formaler Nachweis für sämtliche Bibliotheksdiagnosen |
| 9 Keine entschlüsselten Daten im SW-Cache | Nicht anwendbar | kein Service Worker oder eigener Cache-Storage-Code vorhanden |
| 9 Manueller Lock und bestehender Timeout | Erfüllt | 15 Minuten beibehalten, Rückkehr aus inaktivem Tab berücksichtigt |
| 9 Konfigurierbare Timeout-Grenzen | Nicht anwendbar | nur gegebenenfalls verlangt; vorhandene sinnvolle Einstellung erhalten |
| 9 Parallele Sitzungen und sämtliche Klartextreferenzen | Teilweise erfüllt | Namenscache-/Suchindexbereinigung, Async-Snapshot-Schutz; globale Tabsperre und vollständiger UI-Review offen |
| 9 Lock vor alternativen Ansichten/Exporten/Suche | Teilweise erfüllt | bestehende Sperrtests + vollständiges Unlock; alle historischen Druckpfade noch nicht separat auditiert |
| 9 Physische Speicherlöschung ehrlich erklären | Erfüllt | Browser-/JavaScript-Grenzen dokumentiert |
| 10 Reale Neugruppen geschützt | Erfüllt | vorhandener Passwort-/Token-Standard beibehalten |
| 10 Ungeschützte Bestandsgruppen erhalten | Erfüllt | kein Löschen, kein automatisches Sperren/Verschlüsseln |
| 10 Nachträgliche Verschlüsselungsoption und Datentyp-Hinweise | Teilweise erfüllt | bestehende UI bleibt; neuer vollständiger Assistent für ungeschützte Altgruppen fehlt |
| 10 Dezente Hinweise ohne Dark Patterns | Teilweise erfüllt | lokale Exporthinweise; umfassender UX-/Barrierefreiheitstest nicht durchgeführt |
| 11 Historische QR-Codes und Zuordnungen erhalten | Erfüllt | Decoder und bestehende Arbeitscodes bleiben |
| 11 Neue Codes CSPRNG/Entropie je Person und Arbeit | Erfüllt | 120 Bit Zufall; bestehende Kollisionsprüfung; keine Ableitung aus Namen/Geburtstagen |
| 11 Keine externe Schüler-ID, PII oder externe Tabelle | Erfüllt | technische lokale Zuordnung, geschützte Assessment-Felder |
| 11 QR ist keine Authentifizierung | Erfüllt | dokumentiert und keine entsprechende Berechtigungsfunktion |
| 11 Mehrseiten, Duplikate, fehlende/beschädigte/fremde Codes | Erfüllt | vorhandene Scan-/Importvalidierung und Browsertests |
| 11 Wiederholungsimporte, Schülerwechsel, Nachschreiben/Schuljahr | Teilweise erfüllt | Konflikt-/Teilnahme-/Workspace-Prüfung; nicht jede Langzeitkonstellation neu automatisiert |
| 12 Lokaler Preflight ohne externe Dienste/Klassenlistenübertragung | Erfüllt | lokale PDF.js-Verarbeitung und lokale Vergleichsbegriffe |
| 12 Originaldateinamen entfernen | Erfüllt | neutrale ZIP-Pfade bereits vorhanden |
| 12 PDF-Metadaten/EXIF/Autor/Titel/Ersteller | Teilweise erfüllt | PDF-Hinweise, keine Entfernung; EXIF ausdrücklich nicht geprüft |
| 12 Anhänge/Kommentare/Formulardaten/verborgene Eigenschaften | Teilweise erfüllt | PDF.js-Prüfung sichtbarer API-Daten; keine umfassende Bereinigung/garantierte Erkennung |
| 12 Namen/Schule/Lehrkraft/Kurs/andere Identifikatoren erkennen | Teilweise erfüllt | lokale bekannte Begriffe in Textschichten/Rubrik; keine OCR oder vollständige semantische Prüfung |
| 12 Verständliche Vorschau Dateien/Codes/Prüfungen/Grenzen | Erfüllt | Dateiauswahl, Paketvorschau und neuer Prüfbericht |
| 12 Nicht durchführbarer Test niemals bestanden | Erfüllt | Status nicht geprüft und konkrete Grenzen |
| 12 Optionaler bereinigter PDF-Neuexport | Nicht erfüllt | bewusst zurückgestellt: fachliche Erhaltung/QR/Lesbarkeit nicht hinreichend verifiziert |
| 12 Pseudonymisiert statt vollständig anonym | Erfüllt | Dokumentation und Prüfhinweise |
| 13 Historische KI-Importformate erhalten | Erfüllt | Version 1/Bogencheck und historische packageId-Behandlung bleiben |
| 13 Format/Schema/Größe/Paket/Klausur/Rubrik/Kriterien/Punkte | Erfüllt | vorhandene Validierung und erneute Prüfung bei Übernahme |
| 13 Duplikate/fehlende/ungültige Referenzen/Strukturen | Erfüllt | Duplikate abweisen, fehlende Aufgaben unverändert, Eingaben über Allowlist rekonstruieren |
| 13 XSS/Prototype Pollution/HTML/Script/Codeausführung | Teilweise erfüllt | Text-/Allowlist-Verarbeitung und Escaping; kein vollständiger Penetrationstest oder strikte Script-CSP |
| 13 Ressourcenerschöpfung vermeiden | Teilweise erfüllt | Importlimits/KDF-Allowlist; sehr große zulässige PDFs/Altbestände bleiben aufwendig |
| 13 SHA-256 ist keine Signatur/Herkunftsprüfung | Erfüllt | ausdrücklich dokumentiert |
| 13 KI als Vorschlag, Punkte/Kommentare editieren/ablehnen | Erfüllt | bestehende Einzelprüfung, Änderungen, nicht übernehmen möglich |
| 13 Vergleich, lokale Bestätigung, Schutz bestätigter Bewertung | Teilweise erfüllt | Vergleich aktueller Punkte/Vorschläge und ausdrückliche Überschreibungsbestätigung; unveränderliche Vorschlagshistorie fehlt |
| 13 Keine ungeprüfte endgültige KI-Note; normale Notenberechnung | Erfüllt | bestätigte Aufgabenpunkte und vorhandener Notenschlüssel |
| 14 Historische/neue Backups unabhängig versionieren | Erfüllt | Backup-Version getrennt von cryptoVersion |
| 14 Header authentisieren/Format-/Integritätsprüfung | Erfüllt | V2-AAD, Tag-Prüfung und Schema vor Vorschau |
| 14 Passwortprüfung und Restorevorschau vor Änderungen | Erfüllt | bestehender Dialogablauf; falsche Backups ersetzen nichts |
| 14 Vollständig transaktionaler domänenübergreifender Restore | Nicht erfüllt | getrennte bestehende Aufträge für Draft/Archiv/Schülerdatenbank; weiterer Koordinationsschritt nötig |
| 14 Alle historischen Backuparten auf leerer/bestehender DB | Teilweise erfüllt | Datenbank-Fixtures und aktueller Browser-Roundtrip; vollständige historische Voll-/Schuljahreskombinationen offen |
| 14 Beschädigte Backups löschen funktionierende DB niemals | Teilweise erfüllt | Validierung vor Restore und Quota-Schutz; umfassende formale Garantie über alle Restore-Abbruchpunkte offen |
| 14 Vorwärtskompatibilität/Legacy-Rollback ohne Auto-Downgrade | Teilweise erfüllt | Einschränkung klar dokumentiert, Vorgängerkopie; optionaler Legacy-Export fehlt |
| 15 CSP/XSS/HTML/Inline/Drittanbieter/Dynamic Code prüfen | Teilweise erfüllt | Analyse und begrenzte Ressourcen-CSP; Druckskripte verhindern noch strikte Script-Policy |
| 15 SW/Cache/IndexedDB/Storage/Netz/Fonts/CDN | Erfüllt | geprüft, lokal gebündelt, kein SW, keine neue externe Laufzeitverbindung |
| 15 Source Maps/Logs/Dependencies/Build/Updates | Teilweise erfüllt | Build ohne externe Sourcemaps, Logs reduziert, Prod-Audit sauber; kein vollständiges Supply-Chain-/Deployment-Audit |
| 15 Mischzustände alter/neuer Bundles/Versionen verhindern | Teilweise erfüllt | keine neue DB-Version/SW; revisionsbewusste Tabs geprüft, alte Fremdschreiber bleiben Grenze |
| 15 Keine neuen externen Laufzeitbibliotheken | Erfüllt | nur vorhandene Bibliotheken und native APIs |
| 15 Zusätzliche Lizenz-/CDN-Dokumentation neuer Bibliotheken | Nicht anwendbar | keine neue Bibliothek |
| 16 DSGVO-Artikel berücksichtigen/amtliche Quellen | Teilweise erfüllt | rechtlicher Kontext dokumentiert; keine Einzelfallfreigabe oder vollständige Rechtsprüfung |
| 16 §§ 48/57/120 NRW und C-413/23 P | Teilweise erfüllt | BASS und amtliche EuGH-Mitteilung; Urteilsvolltextabruf eingeschränkt |
| 16 KI-Verordnung Anhang III Nr. 3 und Aktualität | Teilweise erfüllt | amtlicher Nachweis/Suchfund; vollständige konsolidierte Fristenprüfung offen |
| 16 Keine unhaltbaren Zulässigkeits-/Anonymitäts-/Konformitätszusagen | Erfüllt | Einschränkungen ausdrücklich benannt |
| 16 Werkzeug/Export/externe KI/Import/Lehrkraft trennen | Erfüllt | vorhandene Phasen bleiben getrennt; keine automatische KI-Kommunikation |
| 17 Designsprache/Bedienlogik/Übersetzungen/Einstellungen | Erfüllt | additive Navigation/Preflight, vorhandene UI erhalten |
| 17 Verständlich, barrierearm, nicht irreführend | Teilweise erfüllt | natives Select, Labels/Statusbereiche und klare Grenzen; manuelles Screenreader-Audit offen |
| 18 Synthetische Legacy-Fixtures ohne echte Schülerdaten | Erfüllt | reproduzierbarer Node-Generator und eingefrorene JSON-Fixture |
| 18 Crypto-Unitfälle einschließlich Tampering/IV/KDF/Version | Erfüllt | neue Crypto-Suite, Batch-/IV-/Nicht-exportierbar-Nachweise |
| 18 Migration vollständig/Abbruch/Neustart/Quota/Tabs/Mischformat | Teilweise erfüllt | Roundtrip/Quelle unverändert/Quota/CAS; echte Crash-/Stromausfalltests offen |
| 18 Historische/neue Backups und Datenverlustschutz | Teilweise erfüllt | Datenbank- und aktuelle App-Roundtrips; nicht alle Backuparten/Abbruchpunkte |
| 18 QR-Fälle und Namen nicht unbeabsichtigt exportieren | Erfüllt | bestehende Tests plus Erhalt historischer Arbeitscodes |
| 18 Persistenz/Netz/Logs/Lock/Offline/SW-Datenschutz | Teilweise erfüllt | Codeprüfung und vorhandene Netz-/Locktests; kompletter Offline-/Storage-Forensiknachweis fehlt |
| 18 Performance große Gruppen/Klausuren/Backups/PDFs/Geräte | Teilweise erfüllt | lokaler 180-Felder-/10-MB-Benchmark und Browsertests; Hardwarematrix offen |
| 19 README/Datenschutz/QR/Backup/Architektur/Changelog/Entwicklerdocs | Erfüllt | Dokumentation aktualisiert und neue Architektur-/Migrations-/Test-/Threat-Dokumente |
| 19 Alte/neue Formate/Keys/Migration/Kompatibilität/Rollback/Grenzen | Erfüllt | ausdrücklich dokumentiert, offene Maßnahmen benannt |
| 19 Alle vorgegebenen Bedrohungssituationen unterscheiden | Erfüllt | gesonderte Tabelle im Bedrohungsmodell |
| 20 Keine Neuschreibung/unnötige Modellablösung/Funktionsentfernung | Erfüllt | additive Änderungen |
| 20 Keine neuen Konten/Cloud/Telemetrie/Schülerübertragung | Erfüllt | vorhandene optionale lokale Ordnerfunktion beibehalten; keine neue Übertragung |
| 20 Etablierte Crypto, keine festen Produktivschlüssel/IV-Wiederverwendung | Erfüllt | native API/CSPRNG, feste Werte ausschließlich in synthetischen Testfixtures |
| 20 Keine unterdrückten Fehler/umgangenen Prüfungen/entfernten Tests | Erfüllt | Fehler stoppen Speicherpfad; Tests erhalten, neue echte Legacy-Fixtures |
| 20 Kein Überschreiben von Nutzeränderungen/Push/Deployment | Erfüllt | anfangs sauberer Arbeitsstand, lokale Änderungen, keine Veröffentlichung |
| 21 P0–P4 inkrementell und relevante Tests | Teilweise erfüllt | lokaler Entwicklungszyklus mit Ausgangs-/Folgetests; nicht sämtliche geplanten Phasen vollständig abgeschlossen |
| 22 Definition of Done insgesamt | Teilweise erfüllt | offene Restore-, Rollback-, Offline-, Session-/Gerätetests verhindern vollständigen Abschluss |
| 23 Bericht mit 18 Punkten und Anforderungsbewertung | Erfüllt | Ergebnisbericht, Testbericht, diese Matrix; jeweils transparenter lokaler Status |
| 24 Übergeordnetes Ziel | Teilweise erfüllt | konkrete Sicherheitsverbesserungen, verbleibende Freigabepunkte ausgewiesen |
| Zusatz: Lerngruppenauswahl in Navigation als Dropdown | Erfüllt | natives zugängliches Select mit bestehendem Gruppenwechsel-/Sperrverhalten |
