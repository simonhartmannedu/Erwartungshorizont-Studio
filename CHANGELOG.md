# Änderungsprotokoll

Dieses Projekt verwendet [Semantic Versioning](https://semver.org/). „Unveröffentlicht“ bezeichnet Änderungen in `main`, die noch keinem neuen Versionsrelease zugeordnet sind.

## Unveröffentlicht

### Dokumentation – 15.12.2026

- Öffentliche Datenschutzerklärung, README, Sicherheitsrichtlinie und Datenhaltung an den aktuellen Quellstand angepasst: lokale PDF-Prüfung, Klartextgrenzen der Gruppenverschlüsselung, Crypto-V2-Backup-Kompatibilität und optionale lokale/Nextcloud-Sicherungen.
- Aufbewahrung und vollständige lokale Löschung einschließlich technischer Vorgängerkopie und historischer Browserdaten erklärt; Hosting-Quellen und Aufsichtskontakt aktualisiert.
- Bereits eingecheckten Sicherheitsausbau vom Versionsrelease unterschieden; frühere Testnachweise bleiben als solche gekennzeichnet. Die Paketversion bleibt unverändert bei `1.3.0`.

### Sicherheitsausbau

- Lerngruppenauswahl zusätzlich als zugängliches Dropdown in der Navigation; bisherige automatische Sperre beim Gruppenwechsel bleibt aktiv.
- Crypto V2: AES-256-GCM, PBKDF2-SHA-256 mit 600.000 Iterationen, explizite Formatparameter und kontextgebundene AAD. Historische V1-Passwörter und Chiffrate bleiben lesbar.
- Prüfung aller Namen/Bewertungsfelder vor Sitzungsfreigabe; Vorbereitung historischer Gruppen beim Entsperren, verifizierte Verschlüsselungen und atomarer SQLite-Snapshot mit Revisionsvergleich.
- Interne SQLite-Arbeitskopie verhindert die Übernahme fehlgeschlagener Schreibvorgänge in spätere Speicherungen. Eine unveränderte technische Vorgängerkopie unterstützt die Wiederherstellung; Aufbewahrungs-/Löschoberfläche noch offen.
- Kurzlebige Krypto-Schreib-/Lesebatches und sitzungsgebundene Namensauflösung vermeiden wiederholte Ableitungen. Leere Kommentare/Punktelisten bleiben nach erneutem Entsperren leer.
- Neue QR-Arbeitscodes mit 120 Bit Zufall; historische Kennungen bleiben bestehen.
- Lokale PDF-Datenschutzprüfung vor KI-ZIP-Export mit sichtbaren Hinweisen auf Metadaten, Texttreffer und nicht durchgeführte Prüfungen. Keine automatische Schwärzung, Metadatenbereinigung oder externe Verbindung.
- Neue Backups binden relevante Headerdaten kryptografisch und aktualisieren beim Export inneren Bewertungsschutz. Ältere Anwendungen können neue Chiffrate/Backups nicht lesen.
- Begrenzte lokale Ressourcen-CSP; strikte Script-CSP, Envelope Encryption, vollständig atomare Wiederherstellung und Offline-Neustart bleiben offen. Vollständige Bewertung im Sicherheitsbericht.

## 1.3.0 – 15.11.2026

- Nach erfolgreichem KI-ZIP-Export bleibt ein lokaler Wartestand je Klassenarbeit und Lerngruppe erhalten, einschließlich Profil und Druckeinstellungen. Beim Wiederöffnen führt EWH nach dem Entsperren zur Ergebnisdatei; Originaldateien müssen nicht erneut ausgewählt werden. Paketkennung und Rubrik schützen vor falschen Zuordnungen. Der Wartestand ist in Vollbackups enthalten, Dateiinhalte und ungeprüfte KI-Ergebnisse bleiben flüchtig.
- Der QR-Wizard zeigt einen klaren Fortschritt, beschriftete Vor-/Zurück-Pfeile und eine kurze Schrittanimation. Tastaturfokus folgt der Schrittüberschrift, Eingaben bleiben beim Zurückgehen erhalten und reduzierte Bewegung wird berücksichtigt.

- Ein kompakter Wizard führt ausschließlich durch die QR-Korrektur: Drucken, Korrekturprofil, Dateien, KI-Auftrag und Ergebnisprüfung. Ohne KI entfällt die Dateiübergabe; vorhandene Ergebnisse haben einen Direkteinstieg. Nur der aktuelle Schritt ist sichtbar. Kurzanleitung in der Anwendung und im ZIP.
- Fertige A4-Klausurbögen mit 1–30 Bearbeitungsseiten je Person, QR-Kopf auf jeder Seite, Seitenzahlen und Korrekturrand. Liniert, kariert oder blanko; optionale freie Rückseiten für Duplex. Klebeetiketten bleiben als zweite Druckoption erhalten.
- Vor dem KI-Auftrag wird eine gemeinsame Korrekturpersönlichkeit für Ton, Ausführlichkeit und Feedback-Schwerpunkt abgefragt und bestätigt. Profiländerungen erfordern erneute Bestätigung. EWH-Kriterien und Punkte bleiben davon unabhängig; Recherche und Grenzen sind dokumentiert.
- QR-Korrektur ersetzt Bogencheck: zufällige Arbeitscodes je Person und Klassenarbeit, A4-Ausschneidebogen als Druck-PDF und getrennte vertrauliche Zuordnung. Der Code enthält keine Namen oder Lösungen. Lokale Kamera oder Codeeingabe öffnen die manuelle Einzelkorrektur.
- Freiwillige, standardmäßig ausgeschaltete KI-Dateiübergabe für alle Aufgabentypen. Export mit vollständiger Vorschau und ausdrücklichem Hinweis auf eigene Verantwortung, eigenes Risiko, Datenschutz und schulische Freigabe. Keine KI-Anbindung, kein automatischer Upload und keine automatische Schwärzung.
- Das KI-ZIP erfordert die Auswahl der vollständigen Originalklausur und Materialien. Alle Schülerarbeiten werden als eine Sammel-PDF importiert und lokal seitenweise per QR-Code oder auslesbarer Arbeits-ID zugeordnet. Unklare Kennungen sperren den Export. Die ursprüngliche PDF und die Seitenzuordnung werden gemeinsam mitgegeben; Originaldateien lassen sich ansehen und umordnen, der Sammelscan lässt sich ersetzen. Startanleitung, KI-Auftrag, EWH, Ergebnisvorlage und Dateiliste mit Prüfsummen werden gemeinsam verpackt. Originaldateinamen werden durch neutrale Pfade ersetzt; Dateiinhalte und eingebettete Metadaten bleiben unverändert. Ohne Schülerantworten ist das Paket ausdrücklich als Vorbereitung gekennzeichnet.
- Ergebnisimport prüft Rubrik-Fingerabdruck, Arbeitscodes, Aufgaben und Punktgrenzen. Jede Aufgabe und die Zuordnung müssen vor der Übernahme geprüft werden; vorhandene Punkte werden nur nach gesonderter Bestätigung ersetzt. Fehlende Aufgaben bleiben unverändert. Rückmeldungen lassen sich ausdrücklich anhängen; die Abschlussprüfung bleibt offen.
- Codes und übernommene Bewertungen verwenden das vorhandene verschlüsselte Speicher- und Backupformat. Alte Bogencheck-Codes und Auswahlschlüssel bleiben lesbar. Ungeprüfte Vorschläge werden beim Sperren oder Verlassen des Bereichs verworfen.
- Zugeklappte Korrekturabschnitte zeigen in der Kopfzeile ein kompaktes Kästchen mit erreichten und maximalen Punkten. Die Werte folgen der aktuellen Korrektur und Schülerauswahl; gesperrte Bewertungen bleiben auch in den Abschnittsbadges verborgen.

## 1.2.0 – 15.11.2026

- Das vorhandene Favicon steht neben dem App-Titel. Kompakte, responsive Überschriftengrößen ordnen Übersicht, Vorlagenauswahl und Wizard unter dem App-Titel ein und lassen mehr Platz für die EWH-Arbeit.
- Neuer lokal gespeicherter Schalter „Ko-fi-Popups anzeigen“ in den Einstellungen, auch im Easy Mode: deaktiviert die Popups nach Export und Druck. Der Ko-fi-Hinweis im Footer bleibt immer sichtbar. Vollbackups behalten den Hinweis, einschließlich verwalteter und lokaler Nextcloud-Ordner. Bestehende Einstellungen behalten als Standard die bisher aktiven Hinweise.
- Gemeinsames kompaktes Einfügemenü im Klausur-Builder und EWH-Editor: erst Plus an der Zielstelle, dann Vorlagenbaustein oder leere Unteraufgabe wählen. Auf schmalen Ansichten erscheint eine Schublade.
- Der Klausuraufbau nutzt die Hauptfläche; die gemeinsame Bausteinbibliothek mit Suche und Filtern öffnet gezielt aus dem Menü. Einfügeorte bleiben über IDs erhalten, fehlende Anker werden abgewiesen.
- Rubrikänderungen durch Einfügen benötigen bei vorhandenen oder gesperrten Bewertungen eine Bestätigung mit Punktedifferenz. Neue Aufgaben bleiben unbewertet; bestehende Punkte und Bogencheck-Verknüpfungen behalten ihre IDs. Gezieltes Rückgängig schützt inzwischen bewertete oder verknüpfte Aufgaben.
- Die lokale Vorlagen-, Baustein- und globale Suche gewichtet Titel und Namen, toleriert kleinere Tippfehler und unterstützt Wortanfänge, mehrere Begriffe, genaue Wortgruppen und ausgeschlossene Begriffe. Klarnamen bleiben auf entsperrte Sitzungen begrenzt; die globale Suche unterstützt Pfeiltasten und Escape. Keine zusätzlichen Dienste oder Abhängigkeiten.

## 1.1.0 – 07.11.2026

- Vorlagen und Bibliotheksaufgaben enthalten keine vorformulierten Antworten oder Bewertungserwartungen mehr. Titel, Antwort, eigene Bewertungskriterien und Punkte sind bereits im Zusammensteller editierbar.
- „Leerer EWH“ öffnet mit einem Klick einen zusätzlichen, leeren Arbeitsstand zur manuellen Bearbeitung, auch ohne Lerngruppe.
- Die Moduswahl mit zwei dezenten Pills für Einzelkorrektur und Korrektur-Tisch steht oben rechts in der Reiterzeile. Die Rubrik ist direkt in der Einzelkorrektur bearbeitbar. Große Erklärungskarten entfallen. Die rechte Spalte mit individueller Auswertung und Inhaltsverzeichnis bleibt beim Korrigieren sichtbar; die Abschlussprüfung steht unter „Ergebnis & Druck“.
- Die drei Spalten der Korrekturansicht beginnen auf gleicher Höhe; ausgeblendete Vorbereitungsfelder erzeugen keinen Leerraum über der mittleren Spalte.
- Druck-PDF, Schülerbogen und Word-Export enthalten ein freies Feld für Datum und Unterschrift der Eltern.
- Die Abschlussprüfung bündelt fehlende Punkte, ungültige Werte, geänderte Bewertungsgrundlagen und widersprüchliche Teilnahme. Offene Stellen sind direkt erreichbar; Prüfvermerke und eine zweite Durchsicht werden für geschützte Gruppen verschlüsselt gespeichert.
- Das bloße Verlassen eines unberührten Punktefelds erfasst keine null Punkte.
- Bei raschen Bewertungsänderungen überspringt die Speicherung überholte, noch wartende Zwischenstände vor der Verschlüsselung und speichert den aktuellen Stand.
- Vor dem Pages-Upload prüfen Chromium und Firefox das vollständige Hosting-Artefakt mit Landingpage, `/app/`, `/demo/`, WASM und lokaler Speicherung.
- Aufgeklappte Aufgaben passen sich beim Korrigieren an die verfügbare Abschnittsbreite an. Schmale Bereiche verwenden Karten; Tabellen und Aktionshilfen erzeugen auch in Firefox keine horizontale Scrollleiste mehr.

## 1.0.0 – 03.11.2026

- Word-Exporte verwenden nun ein platzsparendes, drucknahes Tabellenlayout mit wiederholten Kopfzeilen und klaren Spaltenbreiten.
- Word- und Druck-PDF respektieren gleichermaßen, ob Erwartungen und Lehrkraftkommentare ausgegeben werden.
- Release-Tags prüfen nun Lint, Typen, Unit- und Regressionstests, Produktions- und Demo-Build sowie Browser-Tests vor dem Erzeugen eines Release-Artefakts.
- Nicht mehr vorhandene PDF-Importfunktionen werden nicht länger in Oberfläche und Datenschutzhinweisen angekündigt.

## 0.9.1 – 25.10.2026

- Die lokale Sicherungsprüfung führt nun sichtbar durch Passwort, Entschlüsselung und Wiederherstellungsvorschau. Während der Prüfung bleibt der Dialog geöffnet; bei falschem Passwort oder einer beschädigten Datei kann direkt erneut versucht werden.
- Neue Installationen erhalten im Backup-Bereich einen neutralen Hinweis zum ersten Backup. Ein fehlgeschlagener Sicherungsversuch wird erst dann dauerhaft als Status hervorgehoben, wenn bereits ein erfolgreiches Backup existiert.

## 0.9.0 – 13.10.2026

- Der Korrektur-Tisch ergänzt die Einzelkorrektur: Eine Aufgabe wird für die ganze Lerngruppe zeilenweise bewertet. Mit Enter springt der Fokus zur nächsten Eingabe; Abwesenheiten bleiben gesperrt.
- Die Einzelkorrektur bleibt unverändert verfügbar und kann direkt über den Korrekturmodus wieder gewählt werden.
- Die Notenübersicht kann zusätzlich als einfache CSV-Datei ausgegeben werden.

## 0.8.2 – 13.10.2026

- Klassenlisten werden aus Sicherheitsgründen ausschließlich noch als CSV- oder TXT-Datei importiert.
- Excel- und ODS-Tabellenimporte sowie Tabellenexporte sind entfernt. Als schlanke Ausnahme steht die Notenübersicht zusätzlich als CSV bereit; verfügbar bleiben außerdem Druck-PDF, Word-Dokumente und verschlüsselte JSON-Backups.
- Die betroffene Tabellenbibliothek wurde aus dem Produktionsbundle entfernt. Der Produktions-Audit sperrt nun bereits bei Sicherheitslücken der Stufe `high`.
- Das Inhaltsverzeichnis im EWH-Editor erklärt bei leeren Klassenarbeiten seinen Zustand und lässt sich einklappen.

## 0.8.1 – 10.10.2026

- Easy-Mode trennt das Überarbeiten eines Erwartungshorizonts klar von der individuellen Korrektur: Aufgaben, Erwartungen und Maximalpunkte lassen sich ohne Lerngruppe oder Schüler:in bearbeiten.
- Der Easy-Mode druckt und exportiert ausschließlich den anonymen EWH; individuelle Punkte, Schülercodes und Kommentare werden nicht angezeigt oder ausgegeben.
- Druckansichten stellen ihren manuellen Druckknopf sofort bereit. Verzögerte Bilder können die Ausgabe nicht mehr blockieren; die Druckabläufe wurden in Chromium und Firefox geprüft.
- Die doppelte Pflege der Rahmendaten entfällt im Vorlagen-, Struktur- und Zusammenstellungsweg. Rahmendaten werden anschließend zentral im EWH-Editor vorbereitet.
- Der Browser-Test für konkurrierende Tabs berücksichtigt die absichtlich rechenintensive lokale Passwortableitung und bleibt damit unter CI-Last stabil.

## 0.8.0 – 08.10.2026

- Der geführte Klausur-Builder bündelt Aufgabenbibliothek und Gliederung in einer ruhigen Seitenleiste; der Klausuraufbau erhält mehr Platz und bleibt der klare Arbeitsfokus.
- Aufgaben lassen sich per Maus, Touch oder Tastatur zwischen Teilen sortieren. Hinzufügen, Verschieben, Duplizieren und Entfernen bleiben zusätzlich ohne Drag & Drop erreichbar.
- Rahmendaten, Lerngruppe und Ziel der Klassenarbeit erscheinen erst im Schritt „Vorschau & erstellen“ statt dauerhaft neben dem Aufbau.
- Die mobile Aufgabenbibliothek öffnet als Bottom Drawer; der Vorlageneinstieg nutzt einen kompakten Fachfilter.
- „EWH erstellen“ bleibt als hervorgehobene Aktion dauerhaft in der Hauptnavigation erreichbar.
- Neue Browserprofile starten mit der Darstellung „Erklärvideo bei 1,25×“; bereits gewählte Darstellungen bleiben gespeichert.

## 0.7.0 – 07.10.2026

- Arbeitsbereiche, Klassenarbeitskontext und Korrekturansicht klarer gegliedert.
- Teilnahmeschalter bündelt Korrektur, Klassendurchschnitt und Klassendruck; nicht teilnehmende Schüler:innen werden in diesen Abläufen ausgelassen.
- Sperrstatus und Backup-Bereich vereinfacht; Schuljahr-Aktionen sind nicht mehr als eigene Einstiegspunkte sichtbar.
- Erwartungshorizonte erhalten bei strukturellen Änderungen weiterhin automatisch eine lokale Version.
- Optionale Nextcloud-Ablage nutzt nun einen lokal synchronisierten, schulisch freigegebenen Ordner statt Browser-WebDAV: keine CORS-Konfiguration und keine Speicherung von Nextcloud-Zugangsdaten in EWH-Studio.

## 0.6.0 – 18.08.2026

- Abschnittsgewichtungen entfernt: Gesamtnoten werden wieder ausschließlich aus den erreichten Rohpunkten gebildet.
- Im EWH-Editor und Ausdruck wird je Abschnitt der automatisch aus den Maximalpunkten berechnete Anteil an der Gesamtpunktzahl angezeigt.
- Vorlagen, geführter Aufbau und PDF-Import übernehmen nur noch Abschnitts- und Aufgabenpunkte; alte Gewichtungswerte aus Backups werden beim Laden ignoriert.
- PDF-Import verlangt die Einwilligung vor der Dateiauswahl; Uploads sind auf 8 MB begrenzt.
- Der lokale PDF-Dienst begrenzt Anfragegröße, Parallelität und Laufzeit externer PDF-Werkzeuge.
- Die lokale Speicherung erkennt konkurrierende Tabs und verhindert das Überschreiben eines neueren Datenstands.
- README und Wartungsdokumentation wurden für Lehrkräfte und eine Einzelwartung vereinfacht und eingedeutscht.
- Teilnahme wird nun pro Klassenarbeit statt global pro Schüler:in geführt; verfügbar sind anwesend, abwesend, entschuldigt und „schreibt nach“.
- Teilnahmestatus sind Teil der verschlüsselten Bewertungsdaten, werden beim Sperren aus dem Klartext-Arbeitsspeicher entfernt und in verschlüsselte Backups übernommen.

## 0.5.0 – 06.08.2026

- Linting, Typprüfung, Unit-, Regression- und Browser-Tests ergänzt.
- Versionierte Speicher- und Backupformate mit Migrationen und Validierung eingeführt.
- Verschlüsselte Backups, kontrollierte Wiederherstellung und Backup-Status ergänzt.
- Lokale Fachlogik und Workspace-Controller klarer getrennt.
- AGPL-3.0-only, Sicherheitsrichtlinie und Hinweise zu Drittmaterial ergänzt.
