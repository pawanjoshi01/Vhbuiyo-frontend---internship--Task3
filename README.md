# WebClip — Mini Video Editor

A client-side mini video editor built with vanilla HTML, CSS and JavaScript.

## Run it
1. Extract `WebClip-Mini-Video-Editor.zip`.
2. Open the folder in VS Code.
3. Open `index.html` in a browser, or use the VS Code Live Server extension.
4. Import a video using **Import video**.

## Features
- Local video upload and preview with play, pause, seek and volume controls
- Timeline and trim start/end range
- Split markers and segment list
- Text overlays with font, size, color and position controls
- Brightness, contrast and grayscale filters
- Background audio upload and volume controls
- Undo/redo for editing changes
- WebM export using Canvas capture and MediaRecorder

## Browser notes
- Export is WebM and depends on browser MediaRecorder support.
- Large videos can use substantial memory and CPU.
- Browser codec support varies. Exported audio mixing is best-effort.
- Keep the tab open while exporting.
