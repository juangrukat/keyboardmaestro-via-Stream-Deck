# Debugging Notes: Keyboard Maestro Stream Deck Plugin

## Key Findings (January 2026)

### 1. Robust Interaction using JXA 
The biggest breakthrough was switching from "Parsing Command Output" to "Structured Data Streams".
*   **Old Way:** `AppleScript` -> `Comma-separated string` -> `Regex Parsing`
    *   *Problem:* Failed if macro names contained commas. Fragile.
*   **New Way:** `JXA (JavaScript for Automation)` -> `JSON Stream` -> `JSON.parse()`
    *   *Solution:* We execute JXA embedded in `osascript`. The JXA natively serializes the macro list to JSON. The plugin receives a valid JSON string, which handles all special characters perfectly.

### 2. Log Locations
Since "Debug Mode" is disabled for production (to hide the "Open Developer Tools" menu), logs are sent to the standard macOS Stream Deck logs.
*   **Path:** `~/Library/Logs/StreamDeck/StreamDeck0.log` (or similar)
*   **Search for:** `[com.kat.keyboardmaestro-kat]`

### 3. Display Logic & "Checkmark" Issues
*   **Checkmark vs Alert**: Stream Deck shows a checkmark (✅) by default if the plugin returns success. It shows an alert (⚠️) only if `ev.action.showAlert()` is called.
*   **The Issue**: If `showAlert` is called but the plugin memory state is stale (old code running), you might still see a checkmark.
*   **The Fix**:
    1.  Strict validation in `onKeyDown` (check for empty strings).
    2.  **RESTARTING** the Stream Deck app is non-negotiable after a build. The `streamdeck restart` CLI command is flaky; manual Quit & Open is reliable.

### 4. Build System
*   **Bundling**: We use Rollup to bundle the code.
*   **Dynamic Require**: Cannot use `require()` dynamically. All imports must be static at the top of the file.
*   **Manifest JSON**: Trailing commas are NOT allowed in `manifest.json`. This causes the packaging step to fail with a cryptic `SyntaxError`.

## Common Issues & Solutions

| Symptom | Cause | Solution |
| :--- | :--- | :--- |
| **"Open Developer Tools" menu visible** | `Debug: "enabled"` in manifest | Remove the line or set to disabled in `manifest.json`. |
| **Checkmark ✅ instead of Alert ⚠️** | Stale code or lax validation | Restart Stream Deck app. Check `onKeyDown` validation logic. |
| **Macros not loading** | JXA/AppleScript failure | Check permissions (Automation). Check logs for JXA errors. |
| **Packaging Fails (`SyntaxError`)** | JSON Syntax in manifest | Check for trailing commas in `manifest.json`. |

## Manual Verification Steps
1.  **Build**: `npm run build`
2.  **Install/Update**: Copy binary OR use `./package.sh` and install.
3.  **Restart**: Quit Stream Deck app. Re-open.
4.  **Test**: Open Property Inspector. Verify list loads. Press key. Verify action.