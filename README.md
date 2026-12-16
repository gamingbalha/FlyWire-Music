# FlyWire-Music

[Deutsch](README.de.md)

An offline browser app in which a simulation of a whole fruit fly brain listens to music.

The app runs a spiking model of all 139,255 neurons of the FlyWire connectome (snapshot 783) and feeds sound into the fly's real hearing neurons (Johnston's organ, types JO-A and JO-B). Every neuron glows at its real position, bars show how active each brain region is compared with rest, and a mood line interprets which circuits are active. The app is available in English and German.

The mood line is an interpretation of the active circuits, not measured feelings.

## Requirements

* Python 3.10 or newer
* A Chromium based browser with WebGL2 (Chrome or Edge)
* Node.js 24, only for the JavaScript tests

## Setup (Windows)

1. Create a virtual environment and install numpy and pytest:

```powershell
python -m venv .venv
```

```powershell
.venv\Scripts\python -m pip install -r prep\requirements.txt
```

2. Download the 5 FlyWire data files (about 59 MB, no account needed) into `flywire-data\783`:

```powershell
mkdir flywire-data\783; cd flywire-data\783
foreach ($f in "neurons","classification","consolidated_cell_types","connections","coordinates") { curl.exe -O "https://storage.googleapis.com/flywire-data/codex/data/fafb/783/$f.csv.gz" }
cd ..\..
```

3. Build the brain data for the app (about 20 seconds). It writes `app\data`:

```powershell
.venv\Scripts\python prep\build_data.py
```

4. Create a folder named `Music` next to `server.py` and copy songs into it. No songs are included. Without it the app still runs; you can drop a file onto the page or use the microphone.

5. Start the app (see the user guide below).

## User guide

### Start and stop

1. Double click `Start.bat`, or run `python server.py`.
2. The browser opens the app. Keep the black window open: it is the small local server, and the app does not run without it.
3. Wait a few seconds while "Measuring rest …" is shown. After that the app is ready.

No internet connection is needed. If you start `Start.bat` twice by accident, it simply opens the running app again.

**To stop:** close the browser tab and the black window.

### Add songs

* Copy an MP3 (or WAV, OGG, M4A, FLAC) into the `Music` folder and reload the page (F5). The file name is shown as the song name.
* Or drag a song onto the browser window, or click **Choose another file…**. The song then plays once and is not saved.

### Language

Click **EN** or **DE** at the top of the page. The app remembers your choice; on the first visit it follows the browser's language.

### What the buttons do

| Button | What happens |
|---|---|
| Song in the list | plays the song |
| **▶ Play / ⏸ Pause** | pause and resume |
| **Real fly** | The fly only gets tones between 100 and 400 Hz: as much as a real fly hears. |
| **Translated** | The whole song is shifted into the fly's hearing range. |
| **🎤 Microphone** | The laptop microphone becomes the fly's ear. Tip: hold a phone playing music close to the laptop. The browser asks for permission the first time. |
| **Measure rest again** | measures the resting activity again, for example when the bars look odd |
| **How does it work?** | a short explanation |

The bars show how much more active a brain region is than at rest (×1 means the same as at rest). The large line at the bottom is an interpretation of the active circuits, not measured feelings.

### Tips

* Plug in the charger: on battery the simulation can run slower. The top right should show about **2,000 steps/s**.
* Test the microphone once in the room where you use it.
* When a song plays from a file, the laptop volume does not change what the fly "hears": it gets the signal straight from the file. In microphone mode, the fly hears only what reaches the microphone, so how loud and how close the music is matters.

### Troubleshooting

| Problem | Fix |
|---|---|
| "Brain data missing" | The brain data has not been built yet. Open a command prompt in the project folder, run `.venv\Scripts\python prep\build_data.py` (about 20 seconds), then press F5. |
| "This browser can't draw the brain" | The browser has no WebGL2. Use a current Chrome or Edge, turn on hardware acceleration in its settings, then press F5. |
| "Something went wrong" | The app stopped. Press F5. If it happens again, the details are in the browser console (F12). |
| "No songs found in the Music folder" | Copy MP3 files into the `Music` folder, then press F5. |
| "Microphone not allowed" | Click the lock icon left of the address in the browser, allow the microphone, then press F5. |
| The black window says "python" was not found | Python is missing or not on the PATH. Install Python 3.10 or newer and tick "Add to PATH" during setup. |

## Tests

```powershell
.venv\Scripts\python -m pytest tests -q
```

```powershell
node --test "test-js/*.test.mjs"
```

## License

* **Code and documentation** in this repository: MIT, see `LICENSE`.
* **FlyWire connectome data:** not included. FlyWire releases it under `CC BY-NC 4.0` ([license](https://creativecommons.org/licenses/by-nc/4.0/)): you must give credit, and you may not use it commercially. The MIT license does not cover the data or the files built from it (`app/data`).
* **Music:** not included. Use only songs you have the right to play.

This project is not affiliated with or endorsed by FlyWire.

## Credits and citations

This project uses the FlyWire whole brain connectome, snapshot 783, downloaded from [Codex](https://codex.flywire.ai). FlyWire asks everyone who uses its data to cite Dorkenwald et al. and Schlegel et al. together, plus the papers for the parts of the data they use ([guidelines](https://flywire.ai/guidelines)).

* Dorkenwald et al. 2024: [10.1038/s41586-024-07558-y](https://doi.org/10.1038/s41586-024-07558-y) (connectome)
* Schlegel et al. 2024: [10.1038/s41586-024-07686-5](https://doi.org/10.1038/s41586-024-07686-5) (annotations and cell types)
* Zheng et al. 2018: [10.1016/j.cell.2018.06.019](https://doi.org/10.1016/j.cell.2018.06.019) (electron microscopy images)
* Matsliah, Yu et al. 2024: [10.1038/s41586-024-07981-1](https://doi.org/10.1038/s41586-024-07981-1) (cell types)
* Deutsch et al. 2025: [10.1101/2025.06.10.658788](https://doi.org/10.1101/2025.06.10.658788) (cell types)
* Eckstein, Bates et al. 2024: [10.1016/j.cell.2024.03.016](https://doi.org/10.1016/j.cell.2024.03.016) (neurotransmitter predictions)
* Synapse and neurotransmitter predictions: Buhmann et al. 2021 ([10.1038/s41592-021-01183-7](https://doi.org/10.1038/s41592-021-01183-7)) and Heinrich et al. 2018 ([10.1007/978-3-030-00934-2_36](https://doi.org/10.1007/978-3-030-00934-2_36)) for data before July 2025; Yu et al. 2025 ([10.1101/2025.07.11.664377](https://doi.org/10.1101/2025.07.11.664377)) for data from July 2025
* Codex: [10.13140/RG.2.2.35928.67844](https://doi.org/10.13140/RG.2.2.35928.67844)

The neuron model follows Shiu et al. 2024, Nature: [10.1038/s41586-024-07763-9](https://doi.org/10.1038/s41586-024-07763-9). It is reimplemented here in JavaScript from the published parameters; no code from that paper is copied.
