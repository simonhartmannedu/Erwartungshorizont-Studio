# Kompatibilitätsmatrix

Stand: 2026-12-15. Rückwärtskompatibilität bedeutet Lesen alter Daten durch diese Anwendung. Vorwärtskompatibilität bedeutet Lesen neuer Daten durch alte Anwendungen. Rollback bedeutet eine Rückkehr mit Erhaltung des gewünschten Datenstands; diese Begriffe sind nicht austauschbar.

| Daten/Format | Neuer Leser | Neuer Schreiber | Alte Anwendung liest neue Daten | Nachweis/Grenze |
| --- | --- | --- | --- | --- |
| Unversionierte AES-GCM/PBKDF2-Datensätze | ja, exakt 250.000 | kein automatischer Legacy-Export | bestehende V1 unverändert lesbar | unabhängige Node-Fixtures und Regression |
| Crypto V2 | ja, exakt 600.000 + AAD | ja | nein | Unit- und Browserprüfung |
| Gemischte V1/V2-Gruppen | ja | Upgrade entsperrter Gruppe | nicht vollständig | Migrationstest; kein Passwortwechsel |
| Unentsperrte V1-Gruppen | unverändert erhalten | kein erzwungenes Upgrade | ja, solange kein V2 enthalten | Quelle wird nicht in-place geändert |
| Ungeschützte Gruppen | erhalten | bestehendes Verhalten | bestehendes Format | keine erzwungene Verschlüsselung |
| IndexedDB SQLite, DB-Version 1 | ja | gleiche DB-Version, additive Schlüssel | SQLite-Schema lesbar, Crypto V2 nicht | keine destruktive DB-Migration |
| Legacy-localStorage-Kerneinträge | ja, nur ohne IndexedDB-Snapshot | SQLite beim nächsten Speichern | ursprüngliche Einträge bleiben erhalten | nie automatisch löschen; keine Wiederbelebung bei existierender DB |
| Rohes Anwendungs-JSON / schemaVersion 1 / 2 | vorhandene Parser | schemaVersion 2 | wie vor dem Upgrade, inneres Crypto beachten | bestehende Regression |
| Schülerdatenbank version 1 | ja | version 1 | inneres Crypto beachten | Modell additiv erweitert |
| Datenbankbackup version 1 / 2 mit Legacy-Krypto | ja | version 2 + Crypto V2 | neue Backups nein | historische Fixture-Roundtrips |
| Vollbackup version 1 / 2 | vorhandene Leser | version 2 + Crypto V2 | neue Backups nein | aktuelle Roundtrips; historische Vollbackups nicht vollständig mit eingefrorenen Fixtures abgedeckt |
| Schuljahresarchiv version 1 / 2 | vorhandene Leser | version 2 + Crypto V2 | neue Backups nein | Leser erhalten; dedizierter historischer Browser-Roundtrip offen |
| Unverschlüsselter Schülerdatenbankimport | vorhandener Import erhalten | kein neuer öffentlicher Klartextexport | wie bisher | sensible Altimporte ohne Feldchiffrate benötigen gesonderte Prüfung |
| Lerngruppenbackup als eigenes Format | nicht gefunden | nicht neu erfunden | nicht anwendbar | Gruppen sind Teil der Schüler-/Vollbackups |
| Historische QR-/Bogencheck-Kennungen | ja | bestehende Codes behalten | ja | vorhandene Decoder unverändert |
| Neue QR-Arbeitscodes | ja | 24 Zeichen aus 32 Zeichen + Trennstriche, 120 Bit | generische alte Decoder; keine pauschale Zusage für externe Vorlagen | pro Person und Arbeit; IDs werden nicht neu vergeben |
| KI-Ergebnisse version 1 mit/ohne historische packageId | bestehende Validierung | aktuelle Vorlage mit packageId | bestehendes Paketformat | gespeicherter Wartestand verlangt passende packageId |
| Einstellungen/Timeouts | erhalten | bestehende Formate | wie bisher | Demo-/Produktivtrennung beibehalten |
| Unbekannte Kryptoversion/Algorithmus/KDF | abweisen, nicht überschreiben | nein | nicht anwendbar | kein Legacy-Fallback |

Keine vollständige Vorwärtskompatibilität. Kein verlustfreier Downgrade aller nach dem Upgrade bearbeiteten Daten. Die automatische Vorgängerkopie ist eine Rückfallquelle für den damaligen Stand, keine Fortschreibung neuer Arbeit in einem alten Format. Historische Dateiformate wurden erhalten, aber nicht jede jemals im Umlauf befindliche Datei liegt als Testfixture vor.
