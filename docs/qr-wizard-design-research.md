# QR-Wizard: Gestaltung und Recherche

Stand: 15.11.2026. Ziel ist ein kurzer, geführter Arbeitsablauf für QR-Korrektur mit freiwilliger externer KI.

- [W3C WAI: Mehrseitige Formulare](https://www.w3.org/WAI/tutorials/forms/multi-page/) empfiehlt logische, überschaubare Schritte und eine erkennbare Fortschrittsanzeige. Umsetzung: je Schritt eine Hauptaufgabe, „Schritt x von y“, aktueller Schritt mit `aria-current`, besuchte Schritte zum Zurückspringen.
- [GOV.UK: Question pages](https://design-system.service.gov.uk/patterns/question-pages/) beschreibt fokussierte Seiten, klare Handlungsbuttons und eine Rückkehr ohne verlorene Eingaben. Umsetzung: beschriftete Pfeile, konkrete nächste Aktion und kurze Erklärung, wenn Voraussetzungen fehlen. Formularbereiche bleiben bei Schrittwechseln bestehen; Dateiauswahl und Profil gehen dabei nicht verloren.
- [W3C: Reduced motion, Technik C39](https://www.w3.org/WAI/WCAG22/Techniques/css/C39) beschreibt das Unterdrücken nicht notwendiger Bewegung anhand der Systempräferenz. Umsetzung: eine leichte Einblendung mit 12 px Versatz, 200 ms; bei `prefers-reduced-motion: reduce` keine Schrittanimation. Laufende Animation wird bei einer geänderten Präferenz abgebrochen. Dauer und Versatz sind eigene Gestaltungsentscheidungen, keine Vorgabe der Quellen.

Die Schrittüberschrift erhält nach einem Wechsel den Tastaturfokus. Pfeilsymbole ergänzen sichtbare Beschriftungen. Der Fortschritt beruht auf tatsächlich besuchten Schritten; beim Fortsetzen eines exportierten Pakets gelten die vorbereitenden Schritte als abgeschlossen. Es gibt keinen automatischen zeitgesteuerten Wechsel.

Der gespeicherte Wartestand kennzeichnet die Unterbrechung außerhalb der Anwendung: KI selbst nutzen, später passende JSON auswählen. Er wird erst nach erfolgreichem ZIP-Export und lokaler Speicherung angezeigt. Vorher bleiben Dateiauswahl und Eingaben flüchtig. Ein neues Paket erfordert einen bewussten Neustart; übernommene Bewertungen bleiben erhalten.

Prüfung: Browserabläufe für Vor/Zurück, erhaltene Eingaben, Tastaturfokus, Bewegungspräferenz, mobile Darstellung, Sperren/Entsperren, Schließen/Wiederöffnen, falsche Paketkennung und geänderten EWH. Diese Quellen und automatisierten Prüfungen ersetzen keine vollständige Barrierefreiheitsprüfung mit Nutzenden.
