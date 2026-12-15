# Datenschutz und Datenhaltung

Stand: 15. Dezember 2026. Die öffentliche [Datenschutzerklärung](https://erwartungshorizont.cc/datenschutz/) beschreibt zusätzlich Hosting, Kontaktaufnahme und Betroffenenrechte.

EWH-Studio verarbeitet Arbeitsstände und Schülerdaten grundsätzlich lokal im Browser. Es gibt kein verpflichtendes Benutzerkonto, keine zentrale Schülerdatenbank und keine Telemetrie.

## Wo Daten liegen

| Daten | Speicherort |
| --- | --- |
| Klassenarbeiten, Archive und Schülerdaten | sql.js-Datenbank in IndexedDB des Browsers |
| Technische Vorgängerkopie | unveränderter früherer SQLite-Datenstand in derselben IndexedDB; kein separates Vollbackup |
| Historische Arbeitsstände aus älteren Installationen | gegebenenfalls weiterhin in `localStorage`; beim Übernehmen nicht automatisch gelöscht |
| Darstellung, Bedienpräferenzen (einschließlich Ko-fi-Hinweisen) und Backup-Status | `localStorage` des Browsers |
| Ausgewählte Sicherungs- und Nextcloud-Ordner | Browser-Ordnerfreigaben in IndexedDB; keine Datei- oder Zugangsdaten |
| Sicherungen | von dir heruntergeladene, verschlüsselte Datei |
| KI-Wartestand nach ZIP-Export | Arbeitsstandsmetadaten in der lokalen Datenbank und in verschlüsselten Vollbackups; ohne zusätzliche Gruppenverschlüsselung |
| Ausgewählte Klausurdateien, PDF-Prüfung und ungeprüfte KI-Ergebnisse | flüchtig für den laufenden QR-Ablauf; nicht in Datenbank oder Backups |
| Optionale Nextcloud-Ablage | ausschließlich eine neu erzeugte, verschlüsselte Backup-Datei im lokal synchronisierten und schulisch freigegebenen Nextcloud-Ordner |

Löscht du Browserdaten, verwendest ein privates Fenster oder wechselst das Gerät, können lokale Daten verloren gehen. Deshalb sind regelmäßige verschlüsselte Backups wichtig.

Produktiv-App und Demo verwenden getrennte Datenbanken und getrennte Bedienpräferenzen innerhalb derselben Website. Die Darstellungs-Themes verwenden teilweise gemeinsame ältere `localStorage`-Schlüssel. Die Trennung ist keine Zugriffssperre gegenüber anderem Code derselben Website. Ein Domainwechsel, ein anderes Browserprofil oder eine lokale Installation hat einen eigenen Speicherbereich. Es gibt keine automatische Übernahme oder Synchronisation. Beim Laden der gehosteten App fallen technische Zugriffsdaten beim Hosting-Anbieter GitHub an; die lokalen Inhalte werden dabei nicht übertragen. Ein vollständiger Offline-Neustart ist mangels Service Worker nicht garantiert.

## Was speichern, wann?

- **Automatisches Speichern:** während der Arbeit. Änderungen liegen direkt im aktuellen Browser und benötigen keinen zusätzlichen Klick.
- **EWH-Version:** vor größeren Änderungen an Aufgaben, Punkten oder Notenschlüssel. Sie stellt nur einen früheren Erwartungshorizont wieder her, keine Schülerpunkte.
- **Vollbackup:** regelmäßig, nach einer abgeschlossenen Korrektur und vor einem Geräte- oder Browserwechsel. Die verschlüsselte Datei enthält Arbeitsstände, EWH-Versionen, Archiv und Schülerdaten.

## Schutz geschützter Lerngruppen

Geschützte Lerngruppen speichern Namen verschlüsselt. Punkte, Kommentare, Unterschriften, Teilnahmestatus und Antwortbogencodes je Klassenarbeit liegen beim Speichern verschlüsselt vor. Für die aktive, entsperrte Gruppe werden diese Werte im JavaScript-Arbeitsspeicher bereitgestellt; beim Sperren werden sie dort entfernt und erneut verschlüsselt gespeichert. Nach 15 Minuten ohne Aktivität sperrt die Anwendung entsperrte Gruppen automatisch. Die globale Suche lädt Klarnamen nur für aktuell entsperrte Lerngruppen; beim Sperren oder automatischen Sitzungs-Timeout werden diese Suchdaten, der daraus abgeleitete flüchtige Volltextindex und die aktuelle Suchanfrage verworfen. Die Tippfehlersuche überträgt keine Anfragen oder Namen an externe Suchdienste. Gruppenpasswörter und Backup-Passwörter werden nicht dauerhaft gespeichert.

Auf einem gemeinsam genutzten Gerät: Gruppe nach der Korrektur sperren, Browser schließen und kein Passwort im Browser speichern.

**Die lokale Datenbank ist nicht vollständig verschlüsselt.** Gruppen-IDs, Fach, Klasse, Aliase, interne Kennungen, Zeitstempel, EWH-Texte und Klausurmetadaten bleiben im Klartext. Auch eine hinterlegte Gruppen-Standardunterschrift (`defaultSignatureDataUrl`) ist nicht gruppenverschlüsselt; individuell erfasste Bewertungsunterschriften geschützter Gruppen sind es. Namen in selbst eingegebenen Freitexten werden nicht automatisch erkannt oder verschlüsselt. Historische ungeschützte Gruppen können Klartextbewertungen enthalten. Ein verschlüsseltes Vollbackup schützt diese Inhalte im äußeren Backup-Container, ändert aber nichts an ihrem Schutz im Browser. Eine physisch sichere Löschung aller Klartextkopien im JavaScript-Arbeitsspeicher kann die Anwendung nicht garantieren.

Die Abschlussprüfung speichert pro Person die Bewertungsgrundlage sowie den zuletzt bestätigten Prüfstand. Diese Daten werden für geschützte Lerngruppen wie die übrigen Bewertungsdaten verschlüsselt gespeichert und beim Sperren aus dem Arbeitsspeicher entfernt. Sie erscheinen nicht im Schülerbogen.

### QR-Etiketten und freiwillige KI-Dateiübergabe

QR-Arbeitscodes sind zufällige Kennungen je Person und Klassenarbeit. Die Zuordnung bleibt in den lokalen Bewertungsdaten und ist für geschützte Lerngruppen verschlüsselt gespeichert. Etiketten und fertige Klausurbögen übernehmen keine Schülernamen oder Lösungen. Klausurbögen enthalten zusätzlich den Klausurtitel, einen Korrekturrand und Seitenzahlen; die Seitenzahl je Person und die Lineatur sind wählbar. Eine Zuordnungsliste mit lokal verfügbaren Namen bzw. Aliasen wird nur als getrenntes Dokument auf ausdrücklichen Wunsch gedruckt; sie darf nicht an eine KI weitergegeben werden.

Die KI-Dateiübergabe ist freiwillig, erst nach bewusster Wahl des KI-Wegs verfügbar und erfolgt in eigener Verantwortung und auf eigenes Risiko. EWH bindet keinen KI-Dienst an, speichert keine API-Schlüssel und lädt weder Pakete noch Scans automatisch hoch. Die lokale Kamera liest ausschließlich QR-Codes, ohne Aufnahmen zu speichern. Scans müssen außerhalb von EWH vorbereitet und vor jeder externen Verarbeitung geprüft werden; eine automatische Schwärzung oder Anonymisierung findet nicht statt.

Ein auf ausdrücklichen Wunsch gespeichertes KI-ZIP enthält ausgewählte EWH-Rubrikfelder, Arbeitscodes, eine Startanleitung, den KI-Auftrag, eine Ergebnisvorlage und eine Dateiliste mit Prüfsummen. Vor dem Export ist die Auswahl der vollständigen Originalklausur mit Aufgaben und Materialien erforderlich. Alle Schülerarbeiten lassen sich als eine Sammel-PDF mitgeben. EWH liest deren Seiten lokal mit PDF.js und erkennt QR-Codes oder Arbeits-IDs aus einer vorhandenen Textschicht. Die Seitenzuordnung wird mit PDF-Seitennummer und Arbeitscode in die Dateiliste des ZIP geschrieben. Unklare Seiten sperren den Export. Es erfolgt kein Upload zur Erkennung; Worker und Bibliotheksressourcen stammen aus derselben lokalen App-Auslieferung. Die Sammel-PDF darf bis zu 100 MB und 1.000 Seiten enthalten, Originalklausur und Materialien als PDF oder Bild bis zu 20 MB je Datei, das Paket insgesamt bis zu 120 MB. Dateien können lokal angesehen und entfernt, Originaldateien umgeordnet werden. Eine neue Sammel-PDF ersetzt die bisherige. Jede Auswahländerung erfordert eine erneute Bestätigung. Namen, Klassenlisten, Aliase, Klassenarbeits-Metadaten, vorhandene Bewertungen und Kommentare werden nicht automatisch aufgenommen. Die Originaldateinamen werden im ZIP durch neutrale Pfade ersetzt. Die ausgewählten Dateien einschließlich ihrer Inhalte und eingebetteten Metadaten werden unverändert kopiert. Sie und Rubrik-Freitext können daher trotzdem identifizieren. Pseudonymisierung garantiert keine Anonymität; schulische Freigabe und Datenschutzprüfung bleiben erforderlich. Der eigene Risiko-Hinweis ersetzt keine rechtliche Grundlage.

Nach erfolgreichem ZIP-Export speichert EWH je Klassenarbeit einen KI-Wartestand mit Paketkennung, EWH- und Gruppenreferenz, Rubrik-Fingerabdruck, Exportzeit, Korrekturprofil, Druckeinstellungen und Dateianzahlen. Er enthält keine Namen, Arbeitscodes, Originaldateinamen, Dateiinhalte oder KI-Texte. Diese Arbeitsstandsmetadaten sind lokal dauerhaft gespeichert und Teil verschlüsselter Vollbackups, ohne zusätzliche Gruppenverschlüsselung. Die Anzeige erfordert weiterhin das Entsperren der geschützten Lerngruppe. Beim nächsten Öffnen derselben Browserinstallation wird der Wartestand fortgesetzt. Abschluss oder bewusster Neustart beenden ihn. Die Paketkennung muss beim Ergebnisimport übereinstimmen; sie beweist keine fachliche Richtigkeit oder Echtheit.

Vor dem Export sind die Wizard-Eingaben flüchtig. Dateiauswahl, erkannte Seitenzuordnung, Paketvorschau, Ergebnisdatei und ungeprüfte Vorschläge bleiben auch danach flüchtig; Verlassen oder Sperren verwirft sie. Beim Wechsel der Wizard-Schritte bleiben sie erhalten. Das Korrekturprofil steuert Ton, Umfang und Schwerpunkt der Rückmeldung, gilt für das gesamte Paket und enthält keine personenbezogenen Freitextvorgaben. Ausgewählte Dateien werden nicht im Browserspeicher oder in Backups gespeichert. Objekt-URLs für die lokale Vorschau werden beim Entfernen oder Verlassen freigegeben; bereits geöffnete Vorschaufenster müssen selbst geschlossen werden. Ein noch in Vorbereitung befindlicher Export wird beim Schließen oder Sperren vor dem Speichern abgebrochen; eine bereits begonnene Dateispeicherung kann noch abschließen. Nur ausdrücklich geprüfte und übernommene Punkte sowie optional angehängtes Feedback werden im vorhandenen verschlüsselten Bewertungsformat gespeichert und gesichert. ZIP-Exportdateien, entpackte Unterlagen, Ergebnisdateien und gedruckte Zuordnungslisten sind unverschlüsselt und liegen anschließend in der Verantwortung der Lehrkraft. Eine manuelle Weitergabe an externe Dienste unterliegt deren Verarbeitung und lässt sich durch EWH nicht zurückrufen. Weitere Einzelheiten: [QR-Korrektur](qr-correction.md).

### Technische Einordnung der Verschlüsselung

Die Verschlüsselung findet im Browser mit Web Crypto statt: Aus dem Passwort wird mit PBKDF2-HMAC-SHA-256 (für neue V2-Daten 600.000, für historische V1-Daten unverändert 250.000 Iterationen und zufälliges 16-Byte-Salt) ein AES-256-GCM-Schlüssel abgeleitet. Jede Verschlüsselung verwendet zusätzlich einen zufälligen 12-Byte-Initialisierungsvektor. Das Verfahren schützt gespeicherte geschützte Gruppendaten und verschlüsselte Backups; es ersetzt keinen Schutz gegen ein kompromittiertes oder bereits entsperrtes Gerät.

## Backups und Wiederherstellung

Vollbackups enthalten Arbeitsstände, Archive und – falls vorhanden – Schülerdaten. Du verschlüsselst sie mit einem selbst gewählten Passwort. Die Anwendung prüft beim Import zuerst Datei, Passwort und Inhalt, zeigt eine Vorschau vor dem Ersetzen an und bietet eine Vorab-Sicherung an.

Ein Backup-Passwort kann nicht wiederhergestellt werden. Teste eine wichtige Sicherung gelegentlich in einem getrennten Browserprofil. Dateiname sowie Format, Version und Erstellzeit der Backup-Datei sind nicht verschlüsselt; wähle deshalb auch den Speicherort bewusst.

Neue Backups verwenden Crypto V2 und benötigen eine entsprechend aktuelle App; ältere Anwendungen können sie nicht lesen. Historische Backups bleiben grundsätzlich lesbar, unterliegen aber den dokumentierten [Kompatibilitäts- und Migrationsgrenzen](compatibility-matrix.md). Das Wiederherstellen eines Vollbackups ist derzeit nicht über alle Datenbereiche hinweg atomar: Einzelne Speicheraufträge sind abgesichert, ein Abbruch kann dennoch einen teilweise wiederhergestellten Gesamtstand hinterlassen. Deshalb die angebotene Vorab-Sicherung nutzen und den wiederhergestellten Stand prüfen. [Technische Grenzen und Rückweg](crypto-migration.md).

### Nextcloud-Ordner für freigegebene Speicherorte

Die optionale Nextcloud-Funktion verbindet einen lokalen Ordner, der bereits durch den Nextcloud-Desktop-Client synchronisiert wird. EWH-Studio legt dort nur neu erzeugte, lokal verschlüsselte Vollbackups ab. Der Desktop-Client der Schule übernimmt die Übertragung. EWH-Studio erhält und speichert weder WebDAV-Adresse noch Nextcloud-Benutzernamen oder -Passwörter; im Browser liegt nur die Ordnerfreigabe. Sie erlaubt das Lesen des Ordners für die lokale Backup-Übersicht; Schreibzugriff fragt der Browser erst beim ausdrücklichen Speichern ab.

Die Ordnerverbindung benötigt einen Browser mit Dateisystemzugriff (derzeit insbesondere Chromium-basierte Browser wie Edge oder Chrome). In anderen Browsern bleibt das verschlüsselte Download-Backup verfügbar. Auf einem weiteren Gerät muss der Nextcloud-Desktop-Client den Ordner zuerst lokal synchronisieren; anschließend wählst du ihn dort ebenfalls ausdrücklich aus.

Du bzw. deine Schule verantwortet die Freigabe des gewählten Cloud-Speichers, dessen Serverstandort, Zugriffsrechte, Auftragsverarbeitung, Verzeichnis der Verarbeitungstätigkeiten und die Datenschutzprüfung. Vor der Nutzung mit Schülerdaten muss der Speicher durch Schule oder Schulträger freigegeben sein. EWH-Studio übernimmt keine Gewähr für Verfügbarkeit oder Sicherheitskonfiguration fremder Cloud-Speicher.

Office 365, OneDrive und iCloud werden nicht angebunden.

Die Ko-fi-Einstellung wird als optionaler boolescher Wert in den vorhandenen, nach Demo und Produktivmodus getrennten Browserpräferenzen gespeichert. Ältere Einstellungen ohne diesen Wert behalten das bisherige Verhalten (Hinweise aktiv); ungültige Werte fallen auf diesen Standard zurück. Arbeitsstände und verschlüsselte Backups behalten ihr bestehendes Format. Erst das bewusste Öffnen des Ko-fi-Links führt zur externen Seite.


## Aktueller Verschlüsselungs- und Prüfstand

Neue Chiffrate haben einen expliziten Kryptografie-Umschlag und 128-Bit-GCM-Tag. Neue Namen und Bewertungsfelder sind zusätzlich an technische IDs und ihren Feldtyp gebunden. Beim erfolgreichen Entsperren werden historische Gruppenfelder schrittweise vorbereitet; gespeichert wird ein atomarer Schülerdatenbank-Snapshot. Neue Backups sind mit älteren App-Versionen nicht lesbar. Bestehende Passwörter werden nicht zurückgesetzt. Details: [Kompatibilität](compatibility-matrix.md), [Migration und Rollback](crypto-migration.md).

Die KI-Exportvorschau enthält jetzt eine [lokale Datenschutzprüfung](privacy-preflight.md). Sie untersucht lesbare PDFs und gleicht verfügbare lokale Vergleichsbegriffe ab. Nicht durchführbare Prüfungen werden angezeigt. Dateien einschließlich Metadaten bleiben unverändert; nur ZIP-Dateipfade werden neutralisiert. Namen und Vergleichslisten werden durch die Prüfung nicht an externe Dienste gesendet. Eine automatische PDF-/EXIF-Bereinigung oder vollständige Anonymisierung findet nicht statt.

Eine [rechtliche Einordnung mit amtlichen Quellen und Abrufgrenzen](security-legal-context.md) beschreibt Voraussetzungen externer KI-Verarbeitung. Verschlüsselung, lokale Verarbeitung und fachliche Bestätigung allein sind keine pauschale Datenschutz- oder schulrechtliche Freigabe.

## Aufbewahrung und Löschung

Arbeitsstände bleiben im Browser gespeichert, bis sie in der App oder über die Browserverwaltung gelöscht werden beziehungsweise der Browser den Speicher entfernt. Archivieren ist keine Löschung. Eine allgemeine automatische Löschfrist ist nicht eingerichtet; die Schule muss ihre Aufbewahrungsfristen festlegen.

Beim ersten Schreibvorgang mit bereits vorhandener SQLite-Datei wird deren damaliger Inhalt einmalig als technische Vorgängerkopie aufgehoben. Sie wird später nicht aktualisiert, nicht zusätzlich vollständig verschlüsselt und nicht automatisch gelöscht. Ihr Schutz entspricht den ursprünglichen Bytes; sie kann ungeschützte Altwerte und später gelöschte Datensätze enthalten. Reguläre logische Backups enthalten diese Kopie nicht. Eine Oberfläche zur gezielten Aufbewahrung oder Löschung fehlt noch. Übernommene historische Kerndaten in `localStorage` bleiben ebenfalls als Rückfallquelle erhalten und werden beim Löschen aktueller Einträge nicht automatisch mitgelöscht.

Für eine vollständige Entfernung des lokalen EWH-Bestands müssen nach dem Schließen aller App-Tabs die Website-Daten der verwendeten Adresse im Browser gelöscht werden, einschließlich IndexedDB und `localStorage`. Das entfernt bei der gehosteten Website auch den Demo-Bestand, Einstellungen und gespeicherte Ordnerfreigaben. Benötigte und weiterhin zulässig aufzubewahrende Arbeitsstände vorher verschlüsselt sichern. Das Löschen der Website-Daten entfernt keine Downloads, separat gespeicherten Backups, Ausdrucke, Cloud-Kopien oder an externe Dienste weitergegebenen Dateien. Diese müssen nach dem jeweiligen schulischen Löschkonzept separat behandelt werden. Eine bloße Gruppensperre löscht keine dauerhaft gespeicherten Daten.
