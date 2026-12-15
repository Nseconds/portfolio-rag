# AI Video Summarizer

Upload a video and get a written summary of what is said and shown: transcript, summary, key people/places/organisations, sentiment and the objects that appear on screen.
Built during my Machine Learning internship at Scanntek Creative Agency (Jan 2025).

## Pipeline
```
video ──► Whisper (base) ──► transcript ──► BART-large-CNN ──► summary
  │                              ├────────► spaCy NER ──────► people, places, organisations
  │                              └────────► sentiment model ─► overall tone
  └────► frames ──► YOLOv8n ──► objects on screen
```

## Run
Python 3.10–3.12, plus **ffmpeg** installed on the system (Whisper needs it).
```bash
git clone https://github.com/Nseconds/AI_video_summary.git
cd AI_video_summary/summary/summarizer
pip install -r requirements.txt      # includes the spaCy English model
python app.py                        # http://127.0.0.1:5000
```
The first run downloads the Whisper and BART models (about 2 GB). Videos up to 16 MB (mp4, avi, mov, mkv).

Optional settings: `SECRET_KEY` (random if unset), `FLASK_DEBUG=1` for debug mode.

## Project layout
```
summary/
├── yolov8n.pt                    # YOLOv8 nano weights (Ultralytics, AGPL-3.0)
└── summarizer/
    ├── app.py                    # Flask routes: upload, process, show result
    ├── config.py                 # upload folder, size limit, allowed types
    ├── utils/enhanced_summarizer.py   # Whisper + BART + sentiment + YOLO + spaCy
    ├── utils/video_processor.py       # earlier, simpler processor
    └── templates/, static/
```

## License
AGPL-3.0, because the project uses Ultralytics YOLO (AGPL-3.0). See [LICENSE](LICENSE).
