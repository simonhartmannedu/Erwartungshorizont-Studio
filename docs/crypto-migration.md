# Kryptomigration und Wiederherstellung

## Ablauf

1. V1/V2 anhand vollständiger Metadaten erkennen. Keine Versionsraterei.
2. Beim normalen Entsperren zuerst mit den historischen bzw. aktuellen Parametern prüfen.
3. Alle geschützten Bewertungsfelder und Namen entschlüsseln; Aufgabenpunkte, Teilnahme und Abschlussprüfung validieren. Falsche Passwörter und beschädigte Felder geben die Sitzung nicht frei.
4. Legacy-Namen und Verifier in einer unabhängigen Gruppenstruktur auf V2 vorbereiten. Aktuelle Namen bleiben unverändert. Kein Schreibzugriff aus dem Kryptomodul.
5. Neue Verschlüsselungen vor Rückgabe mit dem operativen Schlüssel entschlüsseln und gegen den ursprünglichen Bytepuffer vergleichen. Identitäten und Kennungen werden nicht verändert.
6. Die bestehende Bewertungsspeicherung verschlüsselt die entsperrten Werte als V2 und entfernt Klartext aus dem Speichersnapshot. Namen und Bewertungen landen gemeinsam in derselben SQLite-Datei.
7. Eine private SQLite-Kopie aufbauen; sämtliche asynchronen Kryptovorgänge vor Beginn der IndexedDB-Transaktion ausführen.
8. Revision atomar vergleichen, Vorgängerkopie gegebenenfalls sichern, Datei und Revision schreiben, gespeicherte Bytes innerhalb der Transaktion lesen und vergleichen, Commit abwarten.
9. Erst nach Commit die interne SQLite-Kopie austauschen. Bei Fehlern Arbeitskopie verwerfen und weitere Schreibvorgänge bis zum Neuladen stoppen.

Ein Abbruch vor dem Commit lässt den bisherigen persistierten Stand erhalten. Nach Commit ist der komplette neue Schülerdatenbank-Snapshot vorhanden. Ein erneutes Öffnen kann noch vorhandene V1-Felder erneut behandeln. Wiederholte Namensvorbereitung ist idempotent; normale Bewertungsspeicherungen erzeugen absichtlich frische IVs und damit unterschiedliche Bytes bei gleichem Inhalt.

Es wird keine entschlüsselte temporäre Migrationsdatei gespeichert. Keine Gruppe benötigt einen Passwortwechsel. Unentsperrte Gruppen werden nicht entschlüsselt oder erzwungen migriert. Das Sperren und Entsperren von Gruppen verwendet weiterhin die bestehenden Passwörter. Im Hauptdialog wird zuerst die genaue Eingabe geprüft; bei Bedarf bleibt die historische Eingabehilfe mit äußeren Leerzeichen erhalten.

## Wiederherstellungskopie

Der erste vorhandene IndexedDB-Blob vor einem Schreibvorgang dieses Codes wird zusätzlich unter `sqlite` → `app-storage-before-crypto-v2` aufgehoben. Er enthält exakt die damaligen Bytes, einschließlich der damaligen Verschlüsselung, eventueller ungeschützter Altbewertungen und Klartextmetadaten. Er ist **kein zusätzlich vollständig verschlüsseltes Vollbackup**. Es werden für diese Kopie keine Felder entschlüsselt. Die Kopie ist nicht Bestandteil des regulären logischen Backup-Exports und bleibt bei weiteren Schreibvorgängen unverändert.

Grenzen: keine Kopie bei ganz neuer leerer IndexedDB; keine Garantie, dass ein erstmals hier gespeicherter bereits importierter V2-Datenstand vorher V1 war; nicht jede importierte ältere App ist revisionsbewusst. Die Kopie kann später gelöschte Datensätze enthalten. Eine geeignete Benutzeroberfläche mit Aufbewahrungs-/Löschentscheidung fehlt noch. Vor einem produktiven Rollout muss das schulische Löschkonzept diese Wiederherstellungskopie berücksichtigen.

## Rollback-Anleitung für Entwicklung/Support

1. Alle App-Tabs schließen und Browserprofil sichern. Aktuellen Stand mit der neuen App verschlüsselt sichern; dieses Backup benötigt anschließend weiterhin die neue App.
2. Rückkehr zu alter Version nur in einem getrennten Browserprofil mit einem dafür geeigneten historischen Backup bzw. einer Kopie des damaligen Originalstands prüfen.
3. Wenn ausschließlich die technische Wiederherstellungskopie verfügbar ist: in einem getrennten Profil den Wert `app-storage-before-crypto-v2` über die Browser-Entwicklerwerkzeuge unverändert als SQLite-Bytes sichern. Sensibilität und Zugriffsschutz entsprechen dem damaligen Browserdatenbestand. Kein öffentliches Hochladen.
4. Die alte Version mit einer Kopie dieser ursprünglichen SQLite-Datei prüfen. Niemals den aktuellen Blob im Originalprofil als ersten Versuch überschreiben. Der Zustand der neuen App und ihre Sicherung müssen erhalten bleiben.
5. Änderungen seit Entstehung der Vorgängerkopie sind nicht automatisch im alten Format verfügbar. Ein verlustfreier Rückweg für diese Änderungen erfordert einen noch zu entwickelnden, ausdrücklich gewählten Legacy-Export mit vollständigem Roundtrip-Test. Es gibt keine automatische Herabstufung.

Das ist ein technischer Rückfallpfad, noch kein durchgehend benutzerbedienbarer Rollback-Assistent. Nicht als vollständige Rollback-Fähigkeit ausweisen.

## Offene Anforderungen vor breitem Einsatz

- Reale Fehler-/Abbruchtests auf iPad, Chromebook, Smartphone und leistungsschwachen Schulgeräten; physischer Stromausfall ist nicht automatisiert nachgewiesen.
- Versionsfencing gegenüber alten Anwendungen, die den aktuellen Revisionsmechanismus ignorieren oder nach dem Upgrade geöffnet werden.
- Alle drei Domänen eines Vollbackup-Restores werden von der bestehenden UI noch über getrennte Speicheraufträge gesetzt. Eine neue domänenübergreifende atomare Wiederherstellung und historischer Klartextimport geschützter Bewertungen benötigen weitere Implementierung. Die neue SQLite-Arbeitskopie sichert jeden einzelnen Auftrag, ersetzt diese Koordination nicht.
- Historische Backups können unverschlüsselte Bewertungswerte innerhalb des äußeren verschlüsselten Containers enthalten. Neue Exportpfade aktualisieren nun die inneren Feldchiffrate zuerst. Es gibt noch keinen vollständigen Reparaturassistenten für Altimporte ohne passende aktuelle Feldchiffrate. Geschützte Klartextbewertungen ganz ohne Feldchiffrate werden nicht neu unverschlüsselt persistiert; der bisherige Stand bleibt bei diesem Fehler erhalten.
- Es wird kein Anspruch auf Schutz vor sämtlichen Hardware-/Dateisystemfehlern oder extern gelöschten Browserprofilen erhoben. Ein lokales Recovery-Blob ersetzt kein separates Backup.
