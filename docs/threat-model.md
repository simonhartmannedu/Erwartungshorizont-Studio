# Bedrohungsmodell

| Situation | Schutz / Gegenmaßnahme | Verbleibende Grenze |
| --- | --- | --- |
| Gestohlenes gesperrtes Endgerät | geschützte Felder lokal mit AES-GCM verschlüsselt | Metadaten, ungeschützte Gruppen, Downloads, Ausdrucke; zusätzlich Geräteschutz erforderlich |
| Kopierte Browserdatenbank | Passwort-KDF, frische Salts/IVs, V2-AAD | schwache Passwörter offline angreifbar; Wiederherstellungskopie und alte Kopien separat beachten |
| Gestohlenes Backup | äußerer verschlüsselter Container; bei V2 gebundener Typ/Version/Zeitpunkt | Dateiname und Header offen; schwaches Backup-Passwort; keine Verfügbarkeit ohne Passwort |
| Schwaches Passwort | höherer Arbeitsfaktor, zufälliges Zugangstoken angeboten | kein KDF ersetzt ausreichende Entropie; kein erzwungener Wechsel bestehender Passwörter |
| Entsperrte Anwendung | manueller Lock, 15-Minuten-Timeout, Sitzungsbereinigung | laufender JavaScript-Code und berechtigte UI können Klartext lesen |
| Kompromittiertes Endgerät | keine vollständige Abwehr durch die App | Keylogger, Screenshots, Swap, Malware, unsichere Drucker |
| Schadhaftes Browser-Addon | nicht durch Feldverschlüsselung beherrschbar | Addon kann im entsperrten Browser Daten auslesen |
| XSS | React-Textausgabe, bestehendes HTML-Escaping, lokale Ressourcenpolicy | strikte Script-CSP noch offen; gefährliche Deploymentänderungen bleiben relevant |
| Kompromittiertes Deployment | kein technischer Ausschluss im Client | neue Bundles haben dieselben Rechte; CI, Reviews, Artefakt-/Release-Prozess erforderlich |
| Unzulässiger KI-Upload | keine automatische Verbindung; bewusster lokaler Export mit Prüfhinweisen | manuell weitergegebene Inhalte nicht rückholbar; Freigabe und Rechtsgrundlage extern prüfen |
| Falsche Schülerzuordnung | V2-Kontextbindung, lokal geschützte QR-Zuordnung, Paket-/Rubrikprüfung, fachliche Bestätigung | Legacy V1 ohne AAD, falsch aufgeklebte Codes, gemischte Scans, absichtliche Falschangaben |
| Manipuliertes KI-Ergebnis | Größen-/Schema-/Referenz-/Punkteprüfung und erneute Konfliktprüfung bei Übernahme | SHA-256 beweist keine Herkunft; vorgeschlagene fachliche Inhalte können falsch sein |
| Bösartiges Backup | Format- und KDF-Whitelist, Passwort-/Schema-Prüfung vor Vorschau | authentisiertes Backup kann vom Passwortinhaber geändert werden; Parser-/Ressourcenrisiken |
| Parallele Browser-Tabs | atomarer Revisionsvergleich; veralteter Tab stoppt | noch keine globale Sperrsynchronisierung; ältere fremde Schreiber können Protokoll ignorieren |
| Absturz / Speicher voll | Snapshot, Transaktion, Verify und ursprüngliche Bytes | noch keine vollständige Atomizität aller Wiederherstellungsdomänen, keine Hardwaregarantie |

Die Grenzen gelten ebenso bei lokaler Verarbeitung. Identifizierbarkeit entsteht auch durch Handschrift, Aufgabenantworten, Kontextwissen und Kombinationen vermeintlich harmloser Angaben. Arbeitscodes sind Zuordnungsmerkmale, keine Authentifizierung oder Zugangsberechtigung. Es gibt keine externe Zuordnungstabelle.
