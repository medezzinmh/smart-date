# Smart Date

Type a date in plain language in any Oracle APEX date item, in English or French. **No AI, no server call: everything runs in the browser.**

![Smart Date](./smartdate.png)

Type *"next friday"*, *"+3d"* or *"fin du mois"*: a preview shows the understood date while typing, and the text becomes a real date in the item's format mask when the user presses **Enter** or leaves the field.

---

## ✨ Features

- Works with the native **Date Picker** and with plain text items
- **English and French**, in the same field: *tomorrow* or *demain*, *next friday* or *vendredi prochain*
- Short offsets for power users: `+3d`, `-2w`, `+1m`, `+1y` (also `j`, `s`, `a` in French)
- Live preview under the field: *→ Fri 1 Jan 2027 · tomorrow*
- Respects the item's **format mask** (`DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY-MM-DD`…)
- Regular dates typed by hand keep working exactly as before
- **Private by design**: nothing leaves the browser
- Small: one JavaScript file (~350 lines) and a few lines of CSS, no dependency

---

## 🗣️ What Users Can Type

| Kind | English | Français |
|---|---|---|
| Keywords | today, tomorrow, yesterday, day after tomorrow | aujourd'hui, demain, hier, après-demain, avant-hier |
| Offsets | `+3d` `-2w` `+1m` `+1y`, `3d` | `+3j` `-2s` `+1m` `+1a`, `3j` |
| Relative | in 2 weeks, in two days, 3 days ago | dans 3 jours, il y a 2 mois |
| Next / last period | next week, next month, next year, last month | la semaine prochaine, le mois prochain, l'année dernière |
| Weekdays | friday, next friday, last monday | vendredi, vendredi prochain, lundi dernier |
| Start / end | end of month, start of next month, end of year, end of week | fin du mois, début du mois prochain, fin de l'année |
| Day and month | 15 march, march 15th, march 15 2027 | 15 mars, 1er mai, le 3 juin 2027 |
| Numbers | 15/03 (order follows the format mask) | 15/03 |

Good to know:

- **next week / next month / next year** add one week, month or year to today.
- **end of week** is the Friday of the current working week; **start of week** is the Monday.
- **friday** is today if today is a Friday; **next friday** is always after today.
- A day and month without a year (*15 march*, *15/03*) uses the **current year**.
- Month arithmetic keeps the last day of short months: 31 January `+1m` is 28 February.

---

## ⚠️ Requirements

- Oracle APEX **26.2** to import `dynamic_action_plugin_mem_smartdate.sql` (an APEX export cannot be imported into an older version)
- For older versions, rebuild the plug-in from the sources in [`src/`](./src) (see below)
- A Date Picker or text item on the page

---

## 🚀 Installation

1. Import `dynamic_action_plugin_mem_smartdate.sql` into your application
   (**Shared Components > Plug-ins > Import**)
2. Create a Dynamic Action:
   - Event: **Page Load**
   - Action: **MEM Smart Date**
3. Set **Affected Elements** to your date items (or a jQuery selector)
4. Optionally choose the language and turn the preview off (see below)

### Older APEX versions (not tested)

Create the plug-in manually from [`src/`](./src):

| File | Where it goes |
|---|---|
| `mem_smart_date.pls` | **Source > PL/SQL Code** of a new Dynamic Action plug-in (internal name `MEM.SMARTDATE`) |
| `mem-smart-date.js` | **Files**, as `mem-smart-date/js/mem-smart-date.js`, referenced in **JavaScript > File URLs** |
| `mem-smart-date.css` | **Files**, as `mem-smart-date/css/mem-smart-date.css`, referenced in **CSS > File URLs** |

Then set **Callbacks**: Render `mem_smart_date_render`; **Standard Attributes**: *For Item*, *For jQuery Selector*, *Affected Element Required*; and add the 2 custom attributes listed in the Configuration table (static IDs `language` and `preview`).

> Tested on APEX 26.2 only. The manual installation on older versions is provided as is.

---

## ⚙️ Configuration

| Setting | Description | Default |
|---|---|---|
| Language | `Automatic` (application language), `English` or `Français`. Changes the preview and hints only: users can always type in both languages | Automatic |
| Show Preview | Shows the understood date under the field while typing | Yes |

---

## 🧠 How It Works

```
 "15 mars 2027" ─► Parser (browser) ──► JavaScript Date ──► Item format mask ──► "15/03/2027"
                   English + French      or "not understood"  (apex.date.format)
```

1. **Listen**: the plug-in listens to the affected items (typing, Enter, leaving the field).
2. **Parse**: the text is normalized (lower case, accents removed) and matched against the patterns above.
3. **Fallback**: if the text is not natural language, it is left to APEX, so a date typed in the normal format works as usual.
4. **Convert**: the date is written back in the item's format mask with `apex.date.format`, so validations and the session state receive a normal date.

The parser is also available as a JavaScript function, for your own code:

```js
memSmartDate.parse( "next friday" );                       // Date or null
memSmartDate.parse( "03/15", { dayFirst: false } );        // month first
memSmartDate.parse( "+3d", { now: new Date( 2027, 0, 1 ) } ); // fixed reference day
```

---

## 🧪 Tests

The parser has unit tests (Node.js 18 or later, no dependency):

```
node --test
```

---

## 🔒 Privacy

- **No AI and no server call**: the text is parsed in the browser and never sent anywhere.
- The plug-in only changes the value of the affected items, like a user typing the date.

---

## 📸 Demo

👉 [Live Demo](https://medezzinmh.com/sites/r/byteapex/apex-dev-hub/smart-date)

---

## 🐛 Issues & Support

Use GitHub Issues:
👉 https://github.com/medezzinmh/smart-date/issues

---

## 📄 License

MIT License

---

## 👤 Author

**Mahmoudi Mohamed Ezzin**  
Oracle APEX Developer
