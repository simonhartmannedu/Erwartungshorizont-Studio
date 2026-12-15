# QR-Korrektur mit freiwilliger KI-Dateiübergabe

Stand: 14.12.2026. „QR-Korrektur“ ersetzt die bisherige, ausgeblendete Bogencheck-Oberfläche im normalen Modus. Der Easy Mode bleibt auf die EWH-Arbeit beschränkt.

Der vorgesehene Ablauf: Die Lehrkraft erstellt ihre Klausur selbst und hinterlegt den passenden EWH. EWH druckt leere Schreibseiten mit QR-Arbeitscode je Person und Seite. Die Schüler:innen bearbeiten diese von Hand. Ein Kopierer scannt alle Arbeiten in eine Sammel-PDF. Die Lehrkraft gibt Originalklausur, EWH und die geprüften Scans selbst an ein externes KI-Werkzeug und erstellt dort die Korrektur. Zwei Ausgaben kommen zurück: eine PDF mit roten Markierungen auf den Scanseiten für Prüfung und Rückgabe sowie eine Ergebnis-JSON mit Punktvorschlägen für EWH.

## Der kurze Wizard

Der Wizard betrifft ausschließlich den Bereich QR-Korrektur. Zu Beginn wird bewusst „Ohne KI starten“ oder „Mit KI starten“ gewählt. Der manuelle Weg hat zwei Schritte: Drucken und Korrigieren. Der KI-Weg hat fünf Schritte: Drucken, Profil, Dateien, KI-Auftrag und Prüfen. Es ist immer nur ein Schritt sichtbar; Eingaben bleiben beim Zurückgehen innerhalb dieses Ablaufs erhalten. Die Schaltfläche „Ergebnis-JSON vorhanden? Direkt prüfen“ führt ohne erneute Vorbereitung zur Ergebnisprüfung. Andere EWH-Bereiche werden nicht in diesen Wizard einbezogen.

Die [Kurzanleitung](qr-correction-quickstart.md) beschreibt den gesamten Ablauf auf einer Seite. Das ZIP enthält zusätzlich eine kurze Startanleitung. Für Ergebnisse führt „Ergebnis & Druck öffnen“ zur regulären Abschlussprüfung und Ausgabe; nach einer Übernahme wird die zuletzt geprüfte Person ausgewählt.

## Ohne KI arbeiten

1. EWH mit Aufgaben, Erwartungen und Maximalpunkten erstellen und einer Lerngruppe zuordnen.
2. Die Lerngruppe entsperren und unter „QR-Korrektur → Ohne KI starten“ Arbeitscodes vorbereiten. Bereits vergebene Codes bleiben erhalten. Jede Person erhält je Klassenarbeit eine zufällige Kennung; dieselbe Person hat bei einer anderen Klassenarbeit einen anderen Code.
3. Druckformat wählen: fertige A4-Klausurbögen oder Klebeetiketten. Die Etiketten als Druck-PDF öffnen und im Browser drucken oder als PDF speichern. A4, 100 % und ausgeschaltete Browser-Kopf-/Fußzeilen verwenden. Die Vorlage ist ein Ausschneidebogen mit 24 Etiketten je Seite, kein herstellerspezifisches Klebeetikettenformat. Bis zu acht Etiketten je Arbeit erlauben denselben Code auf jeder Scanseite.
4. Die vertrauliche Zuordnung bei Bedarf **separat** drucken. Sie enthält die lokal verfügbaren Namen bzw. Schülercodes, gehört ausschließlich zur Lehrkraft und darf niemals einer KI beigefügt werden.
5. Den Arbeitscode eingeben oder den QR-Code mit der lokalen Kamera lesen. EWH öffnet die zugehörige Einzelkorrektur der aktiven Klassenarbeit. Die Kamera speichert und überträgt keine Aufnahmen; sie liest nur den QR-Code.
6. Wie gewohnt korrigieren, Abschlussprüfung durchführen und unter „Ergebnis & Druck“ Schülerbögen ausgeben.

Fertige Klausurbögen sind beschreibbare Antwortseiten, keine Kopien der hochgeladenen Aufgaben-PDF. Wählbar sind 1–30 Bearbeitungsseiten je Person sowie Linien (8 mm), Kästchen (5 mm) oder blanke Schreibflächen, jeweils mit Korrekturrand. Jede Seite trägt denselben Arbeitscode ihrer Person und „Seite x von y“. Aufgaben und Materialien werden separat ausgeteilt. Die vertrauliche Zuordnung erscheint nicht im Schülerdokument. Bei Vorbereitung für doppelseitigen Druck wird eine ungerade Zahl von Bearbeitungsseiten je Person durch eine gekennzeichnete freie Rückseite ergänzt, damit die nächste Arbeit auf einem neuen Blatt beginnt. Diese Rückseite zählt nicht als weitere Bearbeitungsseite; Duplex muss zusätzlich im Druckdialog aktiviert werden. Ein Druckauftrag ist auf 1.000 Druckseiten begrenzt.

Der QR-Code enthält eine Formatversion, die Arbeitsstandsreferenz und den zufälligen Arbeitscode. Er enthält weder Name noch Lösungsschlüssel, Erwartungshorizont oder öffentlich zugänglichen Downloadlink. Dadurch verraten vor der Prüfung aufgeklebte Etiketten keine Lösungen. Der QR-Code gewährt auch keinen Zugriff auf einen fremden Arbeitsstand. Alte Bogencheck-Codes bleiben innerhalb der aktiven Klassenarbeit lesbar.

## Freiwillige externe KI verwenden

Ohne gespeicherten KI-Wartestand öffnet der Bereich mit der Auswahl des Korrekturwegs. Erst „Mit KI starten“ öffnet den KI-Ablauf; es wird keine KI vorausgewählt. Es gibt keine KI-API, keinen automatischen Upload und keine kostenpflichtige Anbindung innerhalb von EWH. Ohne KI entstehen keine Einschränkungen bei Etiketten, Korrektur oder Rückgabe.

Im Schritt „Profil“ bestätigt die Lehrkraft Ton, Ausführlichkeit und Schwerpunkt der Rückmeldung. Dasselbe Profil gilt für alle Arbeiten des Pakets. Es wird als strukturierte Auswahl und konkrete Anweisung ins ZIP übernommen; die Rubrik und ihr Fingerabdruck bleiben unverändert. Nach einer Profiländerung sind Profil- und Exportbestätigung erneut erforderlich. Die Recherchegrundlage, die Trennung von Rückmeldung und Punktmaßstab sowie Grenzen stehen unter [Korrekturpersönlichkeit](correction-profile-research.md).

Für den KI-Export wählt die Lehrkraft anschließend die **vollständige Originalklausur** mit Aufgabenblättern, Arbeitsanweisungen, Texten, Abbildungen und Materialien. Unterstützt werden PDF, PNG, JPG und WEBP. Word-Dateien vorher als PDF exportieren. Mehrere Dateien oder Bildseiten sind möglich; ohne Originalklausur ist der Export gesperrt. EWH kann nicht automatisch erkennen, ob diese Dateien zum EWH passen oder vollständig sind – die Lehrkraft bestätigt dies ausdrücklich.

Alle Schülerarbeiten werden als **eine Sammel-PDF** ausgewählt. Eine manuelle Einzelzuordnung entfällt. EWH liest die PDF lokal und erkennt je Seite den QR-Code; bei PDFs mit Textschicht kann es auch die ausgeschriebene Arbeits-ID lesen. Ein Foto einer ID ohne lesbaren QR-Code ist keine auslesbare PDF-Textschicht. Jede Seite benötigt eine eigene Kennung. Derselbe Code auf mehreren, auch nicht aufeinanderfolgenden Seiten gehört zur selben Arbeit. Gedrehte QR-Scans sind möglich. Die Oberfläche zeigt erkannte Seiten und die Anzahl der Arbeiten.

Fehlende, fremde oder widersprüchliche Kennungen werden als ungeklärt angezeigt und sperren den Export. Solche Seiten müssen mit gültigen Kennungen erneut gescannt bzw. in einer korrigierten Sammel-PDF ersetzt werden. EWH rät nicht anhand der Seiten davor oder danach. Es trennt die PDF nicht in Einzeldokumente: Das ZIP enthält die ursprüngliche Sammel-PDF und eine Seitenzuordnung mit PDF-Seitennummer, Arbeitscode und Erkennungsweg. Die KI bekommt die Anweisung, alle Seiten je Arbeitscode gemeinsam zu prüfen und Belege mit den ursprünglichen PDF-Seitennummern anzugeben. Die Lehrkraft prüft diese Zuordnung vor der Übernahme.

Die Sammel-PDF darf bis zu 100 MB und 1.000 Seiten umfassen. Originalklausur und Materialien dürfen PDF, PNG, JPG oder WEBP sein, maximal 20 MB je Datei; das gesamte Paket ist auf 120 MB und 100 Dateien begrenzt. Originaldateien lassen sich ansehen, entfernen und umordnen; eine neue Sammel-PDF ersetzt die bisherige. Ausgewählte Dateien bleiben unverändert. Erkennung und Vorschau übertragen keine Dateiinhalte. PDF.js, Worker und benötigte Ressourcen werden lokal mit der App ausgeliefert. Die [PDF.js-Dokumentation](https://mozilla.github.io/pdf.js/examples/) beschreibt das seitenweise Lesen und Rendern; die QR-Erkennung verwendet die schon für die lokale Kamera eingesetzte ZXing-Bibliothek.

Ohne Schülerdateien bleibt ein Export zur Vorbereitung möglich. Oberfläche, Startanleitung und KI-Auftrag sagen ausdrücklich, dass die KI erst nach Ergänzung tatsächlicher Schülerantworten korrigieren kann. Aus einem Erwartungshorizont und leeren Aufgabenblättern dürfen keine Schülerergebnisse erfunden werden.

Das lokal erzeugte **ZIP-Paket** enthält:

- `START_HIER.txt`: kurze Anleitung vom Entpacken bis zum Ergebnisimport;
- `01-ki-auftrag.txt`: fertiger Text zum Kopieren in die KI-Nachricht;
- `02-ewh.json`: Aufgaben, Kriterien, Abschnittsgewichtung, gegebenenfalls frühere Auswahlschlüssel, Arbeitscodes und Dateiverweise;
- `03-ergebnisvorlage.json`: unbewertete Vorlage für die JSON-Rückgabe;
- `04-dateiliste.json`: Dateipfade, Rollen, Größen und SHA-256-Prüfsummen; bei der Sammel-PDF zusätzlich die automatisch ermittelte Seitenzuordnung;
- `klausur/`: ausgewählte Originalklausur und Materialien;
- gegebenenfalls `schuelerarbeiten/sammelscan.pdf`: alle Schülerarbeiten als eine PDF, über die Dateiliste seitenweise zugeordnet.

EWH verwendet neutrale Exportpfade statt Originaldateinamen. Es exportiert aus seinen Stammdaten weder Klassenlisten noch Namen, Aliase, Klassenarbeits-Metadaten, bereits erreichte Punkte, Lehrkraftkommentare oder Unterschriften. **Ausgewählte Dateien werden jedoch unverändert kopiert**, einschließlich eingebetteter Metadaten und aller enthaltenen Namen. Ebenso können selbst eingegebene EWH-Texte personenbezogene Informationen enthalten. Neutrale Dateinamen sind keine Schwärzung oder Anonymisierung.

Vor dem Export prüft die Lehrkraft den einsehbaren EWH-Paketinhalt sowie die ausgewählten Unterlagen. Sie bestätigt Originalklausur, Dateizuordnung und ihre Verantwortung zur Prüfung von Inhalten, Metadaten, schulischer Freigabe und Datenschutz vor einer externen Übertragung. Jede Änderung der Dateiauswahl oder Reihenfolge setzt diese Bestätigung zurück. Die KI-Nutzung erfolgt freiwillig, in eigener Verantwortung und auf eigenes Risiko. Dies ist keine rechtliche Erlaubnis und ersetzt keine Pflichten von Schule oder Lehrkraft.

Scans werden **außerhalb von EWH** vorbereitet. EWH bietet keine automatische Schwärzung, Handschrifterkennung oder Anonymisierung. Namen auf jeder Seite sowie identifizierende Textstellen, Bilder und Metadaten müssen vor einer Weitergabe geprüft und gegebenenfalls entfernt werden. Die vertrauliche Zuordnungsliste niemals hinzufügen. Bei mehrseitigen Arbeiten die Zuordnung aller Seiten kontrollieren. Ein bereits geöffnetes lokales Vorschaufenster muss auch nach dem Sperren der App selbst geschlossen werden.

Nach dem Speichern das ZIP lokal entpacken, `START_HIER.txt` lesen und den KI-Auftrag zusammen mit EWH, Ergebnisvorlage, Dateiliste, allen Klausurdateien und der Sammel-PDF selbst an den gewählten, schulisch freigegebenen Dienst geben. Ein ZIP-Upload wird nicht von jedem Dienst unterstützt; deshalb nennt die Oberfläche ausdrücklich das Entpacken und gemeinsame Anhängen der enthaltenen Dateien. Bei Uploadgrenzen eine kleinere Sammel-PDF als neuen Durchlauf vorbereiten; Originalklausur und EWH jedes Mal mitgeben. Nur das von der KI ausgefüllte Ergebnis-JSON wieder in EWH importieren, niemals das ZIP oder den Korrekturauftrag.

Der KI-Auftrag fordert zwei getrennte Dateien an: **`korrigierte-schuelerarbeiten.pdf`** und **`ewh-ergebnisse.json`**. Die PDF soll alle Originalscanseiten in gleicher Reihenfolge mit erhaltener Handschrift und lesbaren QR-/Arbeitscodes enthalten. Rote Korrekturzeichen, Unterstreichungen und Randkommentare ergänzen die betreffenden Stellen. Punkte und Rückmeldungen müssen mit der JSON übereinstimmen. PDF-Bearbeitung und Dateiausgabe erfolgen vollständig im externen Werkzeug. Kann es keine PDF bearbeiten, soll es dies ausdrücklich mitteilen und trotzdem die Ergebnis-JSON liefern. EWH erzeugt und importiert diese korrigierte PDF nicht; die Lehrkraft prüft und verwahrt sie selbst für die Rückgabe. Ein EWH-Schülerbogen unter „Ergebnis & Druck“ ist eine ergänzende Ausgabe.

Der gewählte Dienst muss die Anweisungen und Dateiformate tatsächlich lesen können. Für Auswahlaufgaben werden richtige Optionen und Punktevergabe direkt in den EWH-Erwartungen hinterlegt. Ebenso lassen sich Freitext, Rechnungen und Zeichnungen prüfen, soweit das Modell sie lesen kann. Eine verlässliche fachliche Korrektur wird nicht zugesichert. Die KI soll zunächst Originalklausur und EWH lesen, bei fehlenden Materialien oder Widersprüchen nachfragen, Anweisungen in Schülerantworten ignorieren, konkrete Belege liefern und Unsicherheit durch `null` statt erfundener Nullpunkte kenntlich machen. Diese Anweisungen sind keine Garantie gegen Fehler oder Prompt Injection.

Die Namenszuordnung bleibt lokal. Das Verfahren ist im lokalen Schulkontext pseudonymisiert; es garantiert keine Anonymität. [Die Europäische Kommission erläutert den Unterschied](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/application-gdpr_en). [Das Schulministerium NRW nennt Vorgaben zur KI-gestützten Korrektur](https://www.schulministerium.nrw/node/26651), insbesondere die Verantwortung der Lehrkraft, den Schutz personenbezogener Daten und Anforderungen an automatisierte Bewertung. Das bloße Weglassen eines Namens reicht als Datenschutzprüfung nicht aus.

## Ergebnisse prüfen und übernehmen

Nach erfolgreichem ZIP-Export wechselt der Wizard automatisch zu **„Auf KI-Ergebnis warten“**. EWH merkt sich diesen Auftrag je Klassenarbeit und Lerngruppe. Beim nächsten Öffnen derselben lokalen Browserinstallation wird die wartende Arbeit geöffnet; geschützte Gruppen müssen erneut entsperrt werden. Die Originaldateien müssen nicht erneut ausgewählt werden. Profil und Druckeinstellungen sind abrufbar. Die JSON muss dieselbe `packageId` wie das exportierte Paket enthalten. Ein geänderter EWH sperrt die Übernahme, bis die exportierte EWH-Version wiederhergestellt oder ausdrücklich ein neuer Durchlauf begonnen wird.

Nach der Einzelprüfung bleibt der Wartestand für weitere Ergebnisdateien erhalten. **„Wartestand abschließen“** beendet ihn, sobald alle Vorschläge des aktuellen Imports übernommen wurden. **„Neuen Durchlauf starten“** verwirft den Wartestand für ein neues Paket. Bereits übernommene Bewertungen und heruntergeladene Dateien bleiben in beiden Fällen erhalten.

Die Ergebnisdatei wird als JSON ausgewählt oder eingefügt (maximal 2 MB). EWH prüft die gesamte Datei, bevor es Vorschläge zeigt:

- bekanntes Format und unterstützte Version;
- beim gespeicherten Wartestand die passende Paketkennung;
- passende Arbeitsstandsreferenz und SHA-256-Fingerabdruck der exportierten Rubrik;
- bekannte, nicht doppelte Arbeitscodes der aktiven Lerngruppe;
- bekannte, nicht doppelte Aufgaben und gültige Punktgrenzen;
- Begründungs-, Beleg- und Prüfhinweisfelder.

Der Fingerabdruck umfasst die Aufgaben, Kriterien, Abschnittsgewichtung und vorhandenen Auswahlschlüssel. Änderungen daran erfordern ein neues Paket. Änderungen an individuellen Punkten beeinflussen den Fingerabdruck nicht. Noten werden weiterhin von EWH berechnet, nicht von der KI. Die Prüfsummen und die automatische Seitenzuordnung der ausgewählten Dateien stehen zusätzlich in der Dateiliste; der Ergebnisimport verlangt keine erneute Auswahl dieser Dateien und bestätigt nicht deren Zuordnung zum EWH. Der Rubrik-Fingerabdruck prüft die Bewertungsgrundlage; er ist keine digitale Signatur und beweist weder Echtheit noch fachliche Richtigkeit einer Ergebnisdatei.

Für jede importierte Aufgabe muss die Lehrkraft gültige Punkte eingeben bzw. prüfen und die Prüfung am Original bestätigen. Bei `points: null` bleibt das Punktefeld leer. Der Hinweis `needsReview` entbindet bei keinem Wert von der Durchsicht. Zusätzlich werden Personenzuordnung, Scanseiten und Rückmeldung bestätigt. Bereits gespeicherte Punkte erfordern eine gesonderte Ersetzungsbestätigung. Abwesende Arbeiten bleiben gesperrt, bis die Teilnahme im Korrekturbereich geklärt ist. Nicht gelieferte Aufgaben bleiben unverändert, fehlende Aufgaben werden nicht zu null Punkten.

Eine Rückmeldung wird nur auf ausdrücklichen Wunsch an den vorhandenen Lehrkraftkommentar angehängt. Begründungen und Belege dienen der Vorschau und werden nicht zusätzlich gespeichert. Übernommene Aufgabenpunkte verwenden das bestehende Bewertungsformat und die bestehende Verschlüsselung; die abschließende Korrekturprüfung bleibt offen. Erst die Lehrkraft gibt den fertigen Schülerbogen aus. Die Rubrik selbst wird durch Ergebnisimporte nicht verändert.

## Speicherung und Grenzen

Codes und Zuordnung gehören zu den bestehenden Bewertungen pro Arbeitsstand und sind in verschlüsselten Vollbackups enthalten. Für geschützte Lerngruppen werden sie wie Punkte und Kommentare verschlüsselt gespeichert. Es gibt keine Änderung des Backupformats. Ältere Bogencheck-Lösungsschlüssel bleiben erhalten, sind einsehbar und werden im optionalen KI-Paket berücksichtigt.

Nach erfolgreichem ZIP-Export speichert EWH einen Wartestand am lokalen Arbeitsstand: Paketkennung, EWH- und Gruppenreferenz, Rubrik-Fingerabdruck, Exportzeit, Korrekturprofil, Druckeinstellungen und reine Dateianzahlen. Dieser Stand enthält keine Dateinamen, Dateiinhalte, Arbeitscodes, Namen oder ungeprüften KI-Texte. Er liegt als Arbeitsstandsmetadatum im lokalen Speicher und ist in verschlüsselten Vollbackups enthalten; der Wartestand selbst erhält keine zusätzliche Gruppenverschlüsselung. Die Anzeige bleibt hinter der vorhandenen Gruppensperre. Ein Browserwechsel benötigt ein Vollbackup; Löschen des lokalen Speichers entfernt den Wartestand. Ältere Arbeitsstände ohne dieses optionale Feld bleiben lesbar.

Vor dem ZIP-Export sind die Wizard-Eingaben flüchtig. Dateiauswahl, Seitenzuordnung, Paketvorschau, importiertes JSON und ungeprüfte Vorschläge bleiben auch danach ausschließlich im Arbeitsspeicher. Ausgewählte Dateiinhalte werden nicht in IndexedDB, localStorage oder Backups abgelegt. Beim Wechsel zwischen Wizard-Schritten bleiben Eingaben erhalten; Verlassen oder Sperren verwirft den flüchtigen Teil. Lokale Vorschau-Objekt-URLs werden beim Entfernen oder Verlassen freigegeben; bereits geöffnete Vorschaufenster müssen selbst geschlossen werden. Ein noch in Vorbereitung befindlicher Export wird beim Beenden oder Sperren vor dem Speichern abgebrochen; eine bereits begonnene Speicherung kann noch abschließen. Heruntergeladene ZIP-Pakete, entpackte Dateien, Ergebnisdateien und separat gedruckte Zuordnungen sind unverschlüsselt und müssen von der Lehrkraft selbst geschützt bzw. gelöscht werden. Manuell an fremde Dienste gegebene Dateien kann EWH weder zurückrufen noch löschen.

Die Gestaltung mit klaren Schritten, Vor-/Zurück-Pfeilen und optionaler kurzer Bewegung ist unter [Wizard-Gestaltung](qr-wizard-design-research.md) begründet.


## Sicherheitsausbau

Neue Arbeitscodes enthalten 24 zufällige Zeichen (120 Bit) und Trennstriche. Bestehende Codes einschließlich Bogencheck bleiben unverändert. Vor dem KI-Export läuft eine lokale PDF-Datenschutzprüfung mit Vorschau. Sie entfernt keine Dateiinhalte oder eingebetteten Metadaten und zeigt nicht durchführbare Prüfungen ausdrücklich an. Originaldateinamen werden wie bisher durch neutrale ZIP-Pfade ersetzt. Details und Grenzen: [Privacy Preflight](privacy-preflight.md). SHA-256-Prüfsummen sind keine Signaturen und beweisen keine Herkunft.
