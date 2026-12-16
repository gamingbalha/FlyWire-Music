# FlyWire-Music: „Fliegenhirn hört Musik“

[English](README.md)

Eine offline Browser App, in der eine Simulation des ganzen Gehirns einer Fruchtfliege Musik hört.

Die App simuliert alle 139.255 Neuronen des FlyWire Connectomes (Snapshot 783) als feuernde Nervenzellen und schickt den Ton in die echten Hörneuronen der Fliege (Johnston Organ, Typen JO-A und JO-B). Jedes Neuron leuchtet an seiner echten Position, Balken zeigen, wie aktiv jede Hirnregion im Vergleich zur Ruhe ist, und eine Stimmungszeile deutet, welche Schaltkreise gerade aktiv sind. Die App gibt es auf Deutsch und Englisch.

Die Stimmungszeile ist eine Deutung der aktiven Schaltkreise, keine gemessenen Gefühle.

## Voraussetzungen

* Python 3.10 oder neuer
* Ein Browser auf Chromium Basis mit WebGL2 (Chrome oder Edge)
* Node.js 24, nur für die JavaScript Tests

## Einrichten (Windows)

1. Eine virtuelle Umgebung anlegen und numpy und pytest installieren:

```powershell
python -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r prep\requirements.txt
```

2. Die 5 FlyWire Datendateien (etwa 59 MB, kein Konto nötig) nach `flywire-data\783` herunterladen:

```powershell
mkdir flywire-data\783; cd flywire-data\783
foreach ($f in "neurons","classification","consolidated_cell_types","connections","coordinates") { curl.exe -O "https://storage.googleapis.com/flywire-data/codex/data/fafb/783/$f.csv.gz" }
cd ..\..
```

3. Die Gehirndaten für die App erzeugen (etwa 20 Sekunden). Das schreibt `app\data`:

```powershell
.venv\Scripts\python prep\build_data.py
```

4. Neben `server.py` einen Ordner `Music` anlegen und Songs hineinkopieren. Es sind keine Songs dabei. Ohne den Ordner läuft die App trotzdem; dann einen Song auf die Seite ziehen oder das Mikrofon nutzen.

5. Die App starten (siehe Anleitung unten).

## Anleitung

### Starten und beenden

1. Doppelklick auf `Start.bat`, oder `python server.py` ausführen.
2. Der Browser öffnet die App. Das schwarze Fenster offen lassen: Das ist der kleine Server, ohne ihn läuft die App nicht.
3. Ein paar Sekunden warten, solange „Ruhe wird gemessen …“ angezeigt wird. Danach ist die App bereit.

Kein Internet nötig. Wenn du `Start.bat` aus Versehen zweimal startest, öffnet sich einfach die laufende App noch einmal.

**Beenden:** Browser Tab schließen und das schwarze Fenster schließen.

### Songs hinzufügen

* Eine MP3 (oder WAV, OGG, M4A, FLAC) in den Ordner `Music` kopieren und die Seite neu laden (F5). Der Dateiname wird als Songname angezeigt.
* Oder einen Song direkt aufs Browserfenster ziehen, oder auf **Andere Datei wählen…** klicken. Dann wird er nur einmal abgespielt und nicht gespeichert.

### Sprache

Oben auf der Seite auf **EN** oder **DE** klicken. Die App merkt sich die Wahl; beim ersten Besuch richtet sie sich nach der Sprache des Browsers.

### Was die Knöpfe machen

| Knopf | Was passiert |
|---|---|
| Song in der Liste | spielt den Song ab |
| **▶ Abspielen / ⏸ Pause** | Pause und weiter |
| **Echte Fliege** | Die Fliege bekommt nur Töne zwischen 100 und 400 Hz: so viel hört eine echte Fliege. |
| **Übersetzt** | Die ganze Musik wird in den Hörbereich der Fliege verschoben. |
| **🎤 Mikrofon** | Das Laptop Mikrofon ist das Ohr der Fliege. Tipp: Handy mit Musik nah ans Laptop halten. Der Browser fragt beim ersten Mal nach Erlaubnis. |
| **Ruhe neu messen** | misst die Ruheaktivität noch einmal, zum Beispiel wenn die Balken komisch aussehen |
| **Wie funktioniert das?** | eine kurze Erklärung |

Die Balken zeigen, wie viel aktiver eine Hirnregion gerade ist als in Ruhe (×1 heißt: wie in Ruhe). Die große Zeile unten ist eine Deutung der aktiven Schaltkreise, keine gemessenen Gefühle.

### Tipps

* Laptop ans Ladekabel: Im Akkubetrieb kann die Simulation langsamer laufen. Oben rechts sollten etwa **2.000 Schritte/s** stehen.
* Das Mikrofon einmal in dem Raum testen, in dem du es nutzt.
* Spielt ein Song aus einer Datei, ändert die Lautstärke des Laptops nichts an dem, was die Fliege „hört“: Sie bekommt das Signal direkt aus der Datei. Beim Mikrofon hört die Fliege nur, was am Mikrofon ankommt; dann zählt, wie laut und wie nah die Musik ist.

### Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| „Gehirndaten fehlen“ | Die Gehirndaten wurden noch nicht erzeugt. Im Projektordner eine Eingabeaufforderung öffnen, `.venv\Scripts\python prep\build_data.py` ausführen (etwa 20 Sekunden), dann F5. |
| „Dieser Browser kann das Gehirn nicht zeichnen“ | Dem Browser fehlt WebGL2. Einen aktuellen Chrome oder Edge nutzen, in den Einstellungen die Hardwarebeschleunigung einschalten, dann F5. |
| „Etwas ist schiefgelaufen“ | Die App ist stehen geblieben. F5 drücken. Passiert es wieder, stehen die Details in der Browserkonsole (F12). |
| „Keine Songs im Ordner Music gefunden“ | MP3 Dateien in den Ordner `Music` kopieren, dann F5. |
| „Mikrofon nicht erlaubt“ | Im Browser links neben der Adresse auf das Schloss klicken, das Mikrofon erlauben, dann F5. |
| Das schwarze Fenster meldet, dass „python“ nicht gefunden wurde | Python fehlt oder ist nicht im Pfad. Python 3.10 oder neuer installieren und bei der Installation „Add to PATH“ anhaken. |

## Tests

```powershell
.venv\Scripts\python -m pytest tests -q
```

```powershell
node --test "test-js/*.test.mjs"
```

## Lizenz

* **Code und Dokumentation** in diesem Repository: MIT, siehe `LICENSE`.
* **FlyWire Connectome Daten:** nicht enthalten. FlyWire veröffentlicht sie unter `CC BY-NC 4.0` ([Lizenz](https://creativecommons.org/licenses/by-nc/4.0/deed.de)): Du musst die Quelle nennen und darfst sie nicht kommerziell nutzen. Die MIT Lizenz gilt nicht für die Daten und nicht für die daraus erzeugten Dateien (`app/data`).
* **Musik:** nicht enthalten. Nur Songs nutzen, die du abspielen darfst.

Dieses Projekt gehört nicht zu FlyWire und wird nicht von FlyWire unterstützt.

## Quellen und Zitate

Dieses Projekt nutzt das FlyWire Connectome des ganzen Gehirns, Snapshot 783, heruntergeladen über [Codex](https://codex.flywire.ai). FlyWire bittet alle, die die Daten nutzen, Dorkenwald et al. und Schlegel et al. gemeinsam zu zitieren, dazu die Arbeiten zu den genutzten Teilen der Daten ([Richtlinien](https://flywire.ai/guidelines)).

* Dorkenwald et al. 2024: [10.1038/s41586-024-07558-y](https://doi.org/10.1038/s41586-024-07558-y) (Connectome)
* Schlegel et al. 2024: [10.1038/s41586-024-07686-5](https://doi.org/10.1038/s41586-024-07686-5) (Annotationen und Zelltypen)
* Zheng et al. 2018: [10.1016/j.cell.2018.06.019](https://doi.org/10.1016/j.cell.2018.06.019) (Elektronenmikroskop Bilder)
* Matsliah, Yu et al. 2024: [10.1038/s41586-024-07981-1](https://doi.org/10.1038/s41586-024-07981-1) (Zelltypen)
* Deutsch et al. 2025: [10.1101/2025.06.10.658788](https://doi.org/10.1101/2025.06.10.658788) (Zelltypen)
* Eckstein, Bates et al. 2024: [10.1016/j.cell.2024.03.016](https://doi.org/10.1016/j.cell.2024.03.016) (Vorhersage der Neurotransmitter)
* Vorhersage von Synapsen und Neurotransmittern: Buhmann et al. 2021 ([10.1038/s41592-021-01183-7](https://doi.org/10.1038/s41592-021-01183-7)) und Heinrich et al. 2018 ([10.1007/978-3-030-00934-2_36](https://doi.org/10.1007/978-3-030-00934-2_36)) für Daten vor Juli 2025; Yu et al. 2025 ([10.1101/2025.07.11.664377](https://doi.org/10.1101/2025.07.11.664377)) für Daten ab Juli 2025
* Codex: [10.13140/RG.2.2.35928.67844](https://doi.org/10.13140/RG.2.2.35928.67844)

Das Neuronenmodell folgt Shiu et al. 2024, Nature: [10.1038/s41586-024-07763-9](https://doi.org/10.1038/s41586-024-07763-9). Es ist hier in JavaScript nach den veröffentlichten Parametern neu geschrieben; kein Code aus dieser Arbeit wurde kopiert.
