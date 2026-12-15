# Sicherheitsarchitektur – lokaler Entwicklungsstand 2026-12-15

Dieser Stand ist ein inkrementeller Sicherheitsausbau, keine Zertifizierung und kein vollständiger Abschluss des Master-Prompts. Offene Freigabepunkte stehen im [Ergebnisbericht](security-upgrade-report.md).

## Verifizierter Ausgangsstand

React/TypeScript/Vite, native Web Crypto, sql.js. Eine SQLite-Datei liegt als `Uint8Array` im Store `sqlite` der IndexedDB `ewh-app-storage-production` bzw. `ewh-app-storage-demo` (Datenbankversion 1). Die Tabelle `app_state` enthält Arbeitsstände, Archiv und Schülerdatenbank unter den historischen `notenrechner-english-nrw-*`-Schlüsseln. Die Anwendung verwendet eine Schreibwarteschlange und eine in derselben IndexedDB-Transaktion geprüfte Revisionsnummer. Der JSON-Anwendungsumschlag hat unabhängig davon `schemaVersion: 2`, die Schülerdatenbank `version: 1`, Backups `version: 1 | 2`.

Geschützt waren Namen sowie bei geschützten Gruppen Aufgabenpunkte, Kommentar, Bewertungsunterschrift, Teilnahme, Arbeitscode und Abschlussprüfung. Namen werden als Chiffrate gehalten, Bewertungen beim Entsperren in den React-Zustand geladen. Passwortstrings liegen in `unlockedGroupPasswordsRef`, kurzlebigen Funktionsaufrufen und Dialogzuständen. Keine gefundene Passwort-/Schlüsselpersistenz, keine Telemetrie und keine automatische KI-Anbindung. Das gilt für den geprüften Quellstand, nicht für beliebige Browser-Erweiterungen oder künftige Deployments.

Klartext verbleibt für Gruppen-IDs, Fach, Klasse, Aliase, interne Schüler-/Arbeits-IDs, Zeitstempel, Arbeitsstände einschließlich Klausurmetadaten und Rubrik-Freitext. Ungeschützte historische Gruppen können Klartextbewertungen enthalten. `defaultSignatureDataUrl` der Gruppe ist weiterhin unverschlüsselt; diese Altstruktur wird hier nicht stillschweigend ersetzt. Namen in manuell eingegebenen Freitexten werden nicht automatisch erkannt/verschlüsselt. Präferenzen, Themes, Sicherungszeitpunkte und Demo-Markierungen liegen in localStorage. Optionale lokale Ordnerfreigaben liegen in separaten IndexedDB-Datenbanken. Ein ausdrücklich gespeichertes verschlüsseltes Backup kann durch einen separat betriebenen Nextcloud-Desktop-Client synchronisiert werden; EWH selbst hat keine Cloud-Zugangsdaten.

## Kryptografische Formate

| Eigenschaft | Legacy V1 | Neues V2 |
| --- | --- | --- |
| Erkennung | exakt `ciphertext`, `iv`, `salt`, keine Versionsmetadaten | vollständige bekannte Metadaten, `cryptoVersion: 2` |
| Algorithmus | AES-256-GCM | AES-256-GCM |
| KDF | PBKDF2-HMAC-SHA-256 | PBKDF2-HMAC-SHA-256 |
| Iterationen | 250.000 fest | 600.000 fest |
| Salt / IV / Tag | 16 / 12 / 16 Byte | 16 / 12 / 16 Byte |
| AAD | keine | `aadVersion: 1`, feste kanonische JSON-Tupel |
| Operativer Schlüssel | nicht exportierbar | nicht exportierbar |

V2 speichert `cryptoVersion`, `algorithm`, `kdf`, `iterations`, `tagLength`, `aadVersion` und die bisherigen drei Base64-Felder. Ciphertext enthält wie zuvor den GCM-Tag. Nur der tatsächlich ausgegebene V2-Arbeitsfaktor ist akzeptiert; weder schwächere noch extrem große importierte Iterationswerte werden an Web Crypto gegeben. Salt und IV werden mit `crypto.getRandomValues` erzeugt. Base64, Byte-Längen, Versionen und erlaubte Felder werden vor der KDF validiert. Obergrenze des Base64-Ciphertexts: 256 MiB. Strukturelle Leser dürfen beschädigte historische Bytes erhalten; die Entschlüsselungsgrenze prüft vollständig und lehnt sie ab. Das ist keine erfolgreiche Entschlüsselung beschädigter Datensätze.

Die AAD beginnt mit App-Kennung, Kryptoversion, Algorithmus, KDF, Iterationen, Tag-Länge und AAD-Version. Anschließend folgt der vom Aufrufer rekonstruierte Kontext:

- Name: Typ, Gruppen-ID, Schüler-ID.
- Bewertung: Typ, Gruppen-ID, Schüler-ID, Workspace-ID (oder `null`), Feldtyp.
- Verifier: Typ und Gruppen-ID.
- Backup: Typ, erwarteter Backup-Kind, Backup-Version, Exportzeitpunkt, bei Schuljahresarchiven zusätzlich Schuljahr.

Es gibt keinen Entschlüsselungsversuch mit schwächeren Parametern nach fehlgeschlagenem V2. Das vollständige Entfernen der V2-Metadaten führt wegen anderer KDF und fehlender AAD ebenfalls zum Authentifizierungsfehler. Ganze alte V1-Datensätze bleiben notwendigerweise austauschbar; Legacy-Unterstützung kann keine nachträgliche kryptografische Kontextbindung schaffen. Authentisierte Daten können noch als Ganzes durch ältere authentisierte Daten ersetzt werden: kein Schutz vor vollständigem Datenbank-Rollback durch einen Angreifer mit Schreibzugriff.

## Schlüssel und Performance

Ein kurzlebiger Schreibbatch pro Gruppe und Speicheroperation verwendet einen einmal abgeleiteten nicht exportierbaren Schlüssel und ein Salt. Jedes Feld erhält einen neuen zufälligen IV. Lesebatches cachen die abgeleiteten Schlüssel nur innerhalb des aktuellen Aufrufs nach Salt und KDF-Parametern. Es existiert kein globaler Schlüsselspeicher. Unterschiedliche Schreibbatches erhalten neue Salts. Names-Neuanlage und Einzeloperationen bleiben separat ableitbar.

Neue Chiffrate werden vor Rückgabe mit demselben operativen Schlüssel entschlüsselt und byteweise mit dem Ausgangsklartext verglichen. Temporäre Bytepuffer werden soweit zugänglich überschrieben. JavaScript-Strings, React-Zustände, Garbage Collector, Betriebssystem-Swap und Browserkopien erlauben keine garantierte physische Speicherlöschung.

Envelope Encryption wird nicht produktiv eingeführt. Voraussetzungen: transaktionale KEK/DEK-Verwaltung einschließlich Passwortwechsel und echter DEK-Rotation, Behandlung aller Legacy-Importpfade, Lösch-/Aufbewahrungskonzept für Wiederherstellungskopien und unabhängiges Review. Ein Passwortwechsel allein widerruft kopierte alte DEKs nicht.

## Speicherung und Sitzungen

Kryptografie läuft vor Öffnung der IndexedDB-Schreibtransaktion auf einer eigenen SQLite-Kopie. Erst nach atomarem Revisionsvergleich, Schreiben und Bytevergleich des gespeicherten Werts wird diese Kopie zum internen Datenstand. Fehler verwerfen die Arbeitskopie und stoppen weitere Schreibvorgänge bis zum Neuladen. Eine erste vorhandene Vorgängerkopie bleibt unter `app-storage-before-crypto-v2` erhalten; sie wird nie entschlüsselt. Details und Grenzen: [Migration](crypto-migration.md).

Entsperren prüft Passwort, geschützte Bewertungen und alle Namen vor Freigabe. Datenänderungen oder Gruppenwechsel währenddessen brechen die Freigabe ab. Manueller Lock und der bestehende 15-Minuten-Timeout bleiben erhalten. Auch beim Zurückkehren in einen lange inaktiven Tab wird vor Aktualisierung der Aktivitätszeit gesperrt. Namenssuchindex, ein Cache bereits validierter Namen für das jeweilige Chiffrat und QR-Wizard sind sitzungsgebunden. Der Namenscache wird beim Sperren verworfen; verspätete Auflösungen prüfen zusätzlich die Sitzungsgeneration. Asynchrones Sperren ersetzt keine zwischenzeitlich geänderten Bewertungen anderer Gruppen. Vollständige Tab-übergreifende Sperrsynchronisierung und alle UI-Klartextreferenzen sind noch nicht abschließend auditiert.

Neue reale Gruppen werden bereits im Ausgangsstand mit selbst gewähltem Passwort oder zufälligem Token angelegt. Bestehende ungeschützte Gruppen bleiben erhalten. Eine neue vollständige Oberfläche zur nachträglichen Verschlüsselung ist nicht Bestandteil dieses Schritts.

## Browser und Auslieferung

Kein Service Worker und kein Cache-Storage-Code im geprüften Repository. Ein Manifest allein schafft keine garantierte Offline-Neustartfähigkeit. Lokal geladene Funktionen arbeiten ohne KI-Netzwerk; ein vollständiger Offline-Reload wird nicht behauptet. PDF.js-Worker, Schriften, WASM und weitere PDF-Ressourcen werden lokal gebündelt. Die PDF-Verarbeitung instanziiert keine Scripting-Sandbox und führt PDF-Aktionen nicht aus.

Eine Produktions-CSP begrenzt Verbindungen und Schriften auf dieselbe Origin, Bilder auf lokal/data/blob, verbietet Plugins und Formularübermittlung und begrenzt die Basis-URL. Die Script-CSP ist noch offen: vorhandene Druckfenster verwenden Inline-Skripte und ein Inline-Druckattribut. Die Policy ist daher keine vollständige XSS-Abwehr. Druckcode muss vor einer strikten Script-Policy umgestellt werden. Neuer JavaScript-Code desselben Deployments kann auf eine entsperrte Anwendung zugreifen. Abhängigkeiten wurden nicht erweitert.

## Quellenprüfung

- [OWASP Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html): 600.000 PBKDF2-SHA-256-Iterationen als Referenz für diesen nativen Browserpfad; dies ist keine allgemeine Argon2id-Überlegenheitserklärung.
- [NIST SP 800-132](https://csrc.nist.gov/pubs/sp/800/132/final): passwortbasierter Schutz gespeicherter Daten; die Seite nennt eine geplante Überarbeitung. Keine Ableitung einer angeblichen NIST-Vorgabe von genau 600.000 Iterationen.
- [MDN AesGcmParams](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams): AAD, IV und Authentifizierungstag.
- BSI TR-02102-1: offizielle BSI-Seite/PDF beim Abruf technisch nicht zugänglich. Keine Behauptung vollständiger Aktualitätsprüfung oder BSI-Konformität. Der zusätzliche Suchfund einer 2026-Fassung auf einer Drittseite ersetzt diese Prüfung nicht.
