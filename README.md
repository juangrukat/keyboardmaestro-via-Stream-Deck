# Keyboard Maestro Stream Deck Plugin

A robust, efficient Stream Deck plugin for triggering Keyboard Maestro macros on macOS.

## Features
*   **🚀 Direct Integration**: Triggers macros directly using the Keyboard Maestro Engine.
*   **🛡️ Robust Communication**: Uses JSON-over-JXA to safely handle macro names with special characters (commas, quotes, emojis).
*   **⚡ Efficient**: No background polling. Fetches macro lists only when you need them (Open Property Inspector).
*   **🔍 Searchable**: Filter your macros instantly in the Stream Deck UI.

## Installation

1.  Download the latest release (`com.kat.keyboardmaestro-kat.streamDeckPlugin`). Folder [dist] (https://github.com/juangrukat/keyboardmaestro-via-Stream-Deck/blob/main/dist/com.kat.keyboardmaestro-kat.streamDeckPlugin)
2.  Double-click the file to install it into Stream Deck.
3.  **Permissions**: When you first run it, macOS may ask for permission to control "Keyboard Maestro Engine" or "System Events". Click **Allow**.

## Usage

1.  Drag the **Keyboard Maestro Macro** action to a key.
2.  Click the key to open the Property Inspector.
3.  Select a macro from the dropdown list.
    *   *Tip: Type in the search box to filter long lists.*
4.  (Optional) Enter a **Parameter** if your macro expects one (accessible via `%TriggerValue%` in KM).

## Troubleshooting

### "No Macros Found"
*   Make sure Keyboard Maestro is running.
*   Check macOS **System Settings > Privacy & Security > Automation**. Ensure `Stream Deck` has permission to control `Keyboard Maestro`.

### The Key Shows an Alert (⚠️)
*   This means the execution failed. Common reasons:
    *   You haven't selected a macro yet.
    *   The selected macro was deleted in Keyboard Maestro.
    *   Permissions are denied.

### Where are the logs?
Logs are written to the standard Stream Deck log file:
`~/Library/Logs/StreamDeck/StreamDeck0.log`
Search for `[com.kat.keyboardmaestro-kat]`.

## Development

Build the plugin from source:
```bash
npm install
npm run build
./package.sh
```
The packaged plugin will be in the `dist/` folder.
