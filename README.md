# Gemini Retro Reskin Extension

A Chrome extension that transforms Gemini (gemini.google.com) into a grayscale retro-computing UI with quality-of-life improvements including chat width control, compact density, CRT effects, and more.

## Features

### Layout & Readability
- **Chat width slider** (45%–95% of viewport)
- Min/max width clamps (configurable)
- Safe and aggressive layout modes
- Compact density toggle
- Better code block styling

### Retro Styling
- Grayscale palette with terminal-ish contrast
- Monospace font option
- Optional CRT effects (scanlines, vignette)
- High contrast mode

### Accessibility
- Reduce motion toggle
- High contrast mode
- Clear focus indicators

## Installation & Testing

### 1. Load the Extension in Chrome

1. **Open Chrome Extensions Page**
   - Navigate to `chrome://extensions/`
   - Or: Menu → Extensions → Manage Extensions

2. **Enable Developer Mode**
   - Toggle "Developer mode" in the top-right corner

3. **Load Unpacked Extension**
   - Click "Load unpacked"
   - Select the `/Users/Peter/GitHub/Gemini-RetroSkin-Extension` folder
   - The extension should now appear in your extensions list

4. **Verify Installation**
   - You should see "Gemini Retro Reskin" in your extensions
   - The extension icon should appear in your toolbar (puzzle piece icon → pin it)

### 2. Test the Extension

#### Basic Functionality Test

1. **Navigate to Gemini**
   - Go to [https://gemini.google.com](https://gemini.google.com)
   - The page should immediately transform to grayscale retro theme

2. **Test the Popup Controls**
   - Click the extension icon in your toolbar
   - You should see the "Gemini Retro" popup with all controls

3. **Test Enable/Disable Toggle**
   - Uncheck "Enabled" in the popup
   - The Gemini page should return to normal colors
   - Re-check "Enabled" to reapply the theme

#### Width Control Test

1. **Adjust Chat Width**
   - In the popup, move the "Width (% of viewport)" slider
   - Watch the input area on Gemini change width in real-time
   - Try values from 45% to 95%

2. **Test Min/Max Clamps**
   - Resize your browser window while the extension is active
   - The chat should respect min/max width settings
   - Try changing Min (px) and Max (px) values

3. **Test Aggressive Width Mode**
   - Toggle "Aggressive width mode"
   - This should widen more of the conversation layout
   - Note: May need adjustment based on current Gemini layout

#### Visual Features Test

1. **Monospace UI**
   - Toggle "Monospace UI"
   - All text should switch to monospace font

2. **Compact Density**
   - Toggle "Compact density"
   - Padding and spacing should tighten

3. **High Contrast**
   - Toggle "High contrast"
   - Background should become pure black, text pure white

4. **Reduce Motion**
   - Toggle "Reduce motion"
   - Animations and transitions should be disabled

5. **CRT Effects**
   - Toggle "Scanlines" to see subtle horizontal lines
   - Toggle "Vignette" to see edge darkening effect

#### Advanced Testing

1. **Test Persistence**
   - Set custom settings in the popup
   - Close and reopen Chrome
   - Navigate to Gemini - settings should be preserved

2. **Test SPA Navigation**
   - While on Gemini, navigate between conversations
   - The theme should persist across navigation
   - No flickering or loss of styles

3. **Test Code Blocks**
   - Ask Gemini to generate code
   - Code blocks should have:
     - Monospace font
     - Grayscale background
     - Clear borders
     - Better readability

4. **Test Responsiveness**
   - Resize browser window from narrow to wide
   - Chat width should respond appropriately
   - Min/max clamps should work correctly

### 3. Debugging Issues

If the extension doesn't work:

1. **Check Console for Errors**
   - Right-click on Gemini page → Inspect
   - Go to Console tab
   - Look for any red errors

2. **Verify Extension is Active**
   - Go to `chrome://extensions/`
   - Ensure "Gemini Retro Reskin" is enabled
   - Check that it has permission for `https://gemini.google.com/*`

3. **Inspect Injected Styles**
   - On Gemini page, open DevTools (F12)
   - In Elements tab, select `<html>` element
   - Check for these data attributes:
     - `data-gr-enabled="true"`
     - `data-gr-mono-font="true"` (if enabled)
     - etc.
   - Look for `<style id="gemini-retro-style">` in the `<head>`

4. **Check Storage**
   - In DevTools, go to Application tab
   - Expand "Storage" → "Extension Storage"
   - Find your extension ID
   - Verify settings are being saved

5. **Force Reload**
   - On `chrome://extensions/`, click the refresh icon on the extension
   - Hard reload Gemini (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)

### 4. Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Styles not applying | Check DevTools console for fetch errors; ensure retro.css is in the root folder |
| Settings not persisting | Check chrome.storage permissions in manifest.json |
| Width not changing | Inspect element and check CSS variables are being set on `:root` |
| Theme flickers on navigation | Normal for SPAs; the resilience observer should catch it within milliseconds |
| Some UI elements not styled | Gemini may have updated their markup; need to add new selectors to retro.css |

### 5. Testing Checklist

- [ ] Extension loads without errors
- [ ] Gemini turns grayscale when enabled
- [ ] Enable/disable toggle works
- [ ] Chat width slider changes layout
- [ ] Min/max width clamps work
- [ ] Aggressive width mode applies
- [ ] Monospace font toggle works
- [ ] Compact density reduces spacing
- [ ] High contrast mode works
- [ ] Reduce motion disables animations
- [ ] Scanlines overlay appears
- [ ] Vignette effect appears
- [ ] Settings persist after browser restart
- [ ] Theme persists during SPA navigation
- [ ] Code blocks are properly styled
- [ ] No console errors
- [ ] Popup UI is functional

## Next Steps

After testing, you may want to:

1. **Refine Selectors**: As you use Gemini, note which elements need better targeting
2. **Add Conversation Width**: Inspect the chat transcript container and add selectors for it
3. **Custom Font**: Add a retro monospace font (VT323, IBM Plex Mono, etc.) to the `fonts/` folder
4. **Keyboard Shortcuts**: Add command shortcuts for quick toggle/width adjustment
5. **Export/Import Settings**: Add buttons to save/load configuration presets

## File Structure

```
Gemini-RetroSkin-Extension/
├── manifest.json          # Extension configuration
├── content.js            # Content script (injects CSS, applies settings)
├── retro.css             # Main stylesheet with retro theme
├── popup.html            # Popup interface
├── popup.css             # Popup styling
├── popup.js              # Popup logic
├── LICENSE               # License file
└── README.md             # This file
```

## Development

To modify the extension:

1. Edit the relevant files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension
4. Reload the Gemini page to see changes

For CSS changes, you can also edit `retro.css` and the changes will apply on the next page reload without refreshing the extension.

## License

See LICENSE file for details.
