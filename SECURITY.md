# Sicherheitsrichtlinie

## Vertrauliche Meldung

Bitte veröffentliche vermutete Sicherheitslücken nicht zuerst in einem öffentlichen Issue. Melde sie vertraulich an `simonhartmann@mailbox.org` – mit kurzer Beschreibung, betroffenen Versionen, reproduzierbaren Schritten und möglicher Auswirkung. Sende keine echten Schülerdaten, Passwörter, Schlüssel oder entschlüsselten Backups.

Wir prüfen Meldungen nach Möglichkeit zeitnah, können als Einzelprojekt aber keine Reaktionszeit zusagen. Bitte veröffentliche Details erst nach gemeinsamer Abstimmung.

## Unterstützte Versionen

Sicherheitskorrekturen werden für den aktuellen `main`-Stand bewertet. Ältere Releases werden nur nach Möglichkeit betrachtet; es gibt keine zugesicherte Langzeitpflege einzelner Versionen. Nenne bitte Commit, Release oder Demo-Version. Die Paketversion allein unterscheidet Änderungen seit dem letzten Release nicht; ergänze nach Möglichkeit den Commit.

## Besonderer Schutzbereich

Besonders kritisch sind Änderungen an Browser-Storage, Migrationen, Backup-/Restore-Parsing, Importen, PDF-Verarbeitung, Kryptografie, Entsperr-Sitzungen, Print-/Export-Escaping und Datenlöschung. Solche Änderungen benötigen Tests für Fehlpfade und eine Aktualisierung der Sicherheits- oder Datenschutzdokumentation.

## Kryptografie und sensible Daten

Die App verwendet Web Crypto für geschützte Gruppen und verschlüsselte Backups: Neue Chiffrate verwenden das versionierte V2-Format mit PBKDF2-HMAC-SHA-256, 600.000 Iterationen, 16-Byte-Salt, AES-256-GCM, 12-Byte-IV, 128-Bit-Tag und kontextgebundener AAD. Historische Chiffrate ohne Versionsmetadaten werden weiterhin mit ihren ursprünglichen 250.000 Iterationen gelesen. Kurzlebige Schreibbatches teilen einen abgeleiteten Schlüssel; jedes Feld erhält einen neuen IV. Passwörter und ableitbare Klartextschlüssel werden nicht dauerhaft gespeichert.

Namen sowie die bewertungsbezogenen Daten geschützter Gruppen (Punkte, Kommentare, individuelle Bewertungsunterschriften, Teilnahmestatus, Antwortbogencodes und Prüfvermerke) werden verschlüsselt gespeichert. Fach, Klasse, Aliase, EWH-/Klausurtexte und eine hinterlegte Gruppen-Standardunterschrift bleiben dagegen im Klartext; historische ungeschützte Gruppen können Klartextbewertungen enthalten. Entschlüsselte Daten und das Gruppenpasswort können während einer aktiven Entsperrsitzung im JavaScript-Arbeitsspeicher liegen. Nach 15 Minuten ohne Aktivität sperrt die Anwendung entsperrte Gruppen; eine vollständige sichere Bereinigung durch JavaScript ist dennoch nicht zusicherbar. Ergänzende Bedien-, Speicher- und Backupgrenzen stehen in [Datenschutz und Datenhaltung](docs/data-and-privacy.md).

## Bekannte Grenzen

Die Anwendung verarbeitet Daten lokal im Browser; das ist keine Zusicherung vollständiger Sicherheit, eine Sicherheitsprüfung oder automatische DSGVO-Konformität. Ein entsperrtes oder kompromittiertes Gerät, Schadsoftware, Browser-Erweiterungen mit weitreichenden Rechten und eine offene Sitzung liegen außerhalb des Schutzes der gespeicherten Verschlüsselung. Browserprofil-Löschung und verlorene Backup-Passwörter können eine Wiederherstellung unmöglich machen. Backup-Dateiname sowie Format, Version und Erstellzeit bleiben unverschlüsselt.

Die Grenzen der Migration, Wiederherstellungskopie, Sitzungsbereinigung und noch unvollständigen Script-CSP stehen in der [Sicherheitsarchitektur](docs/security-architecture.md), der [Kompatibilitätsmatrix](docs/compatibility-matrix.md) und im [Ergebnisbericht](docs/security-upgrade-report.md). Neue Backups sind nicht von älteren Anwendungen lesbar. Keine automatische kryptografische Herabstufung.

Die technische Vorgängerkopie und übernommene historische `localStorage`-Kerndaten werden derzeit nicht automatisch gelöscht. Sie können später gelöschte Datensätze enthalten; eine Gruppensperre oder das Löschen einzelner aktueller Einträge entfernt sie nicht. Die [Löschhinweise](docs/data-and-privacy.md#aufbewahrung-und-löschung) beschreiben diese Grenze und die Entfernung des gesamten lokalen Website-Bestands. Die lokale PDF-Prüfung verändert keine Dateien und bescheinigt weder Anonymität noch eine Freigabe zur externen KI-Verarbeitung.
