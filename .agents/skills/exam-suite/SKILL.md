---
name: exam-suite
description: >-
  Standard operating procedures, blueprints, and templates for creating, modifying, and maintaining
  secure vocational/academic examination modules with dual backend (Local Node.js Server & Google Apps Script),
  15-minute countdown timers, auto-submit on expiration, anti-cheat screen blur locks, and teacher PIN protection.
---

# Exam Suite Blueprint & Development Skill (ESP32 IoT Edition)

This skill provides the architectural guidelines, standardized components, and procedural workflows for creating and maintaining online examination modules across any vocational or academic subjects, adapted specifically from the proven architecture of `Exam_Elec_Analysis`.

---

## 1. System Architecture

```
                      +-----------------------------+
                      |     Student Client (Web)    |
                      |  15m Timer | Anti-Cheat UI  |
                      |   Pre-test vs Post-test     |
                      +--------------+--------------+
                                     |
               +---------------------+---------------------+
               | (Offline / In-School)                     | (Cloud / Remote / Netlify)
               v                                           v
    +----------------------+                    +----------------------+
    |   Local Node Server  |                    |  Google Apps Script  |
    |     (server.js)      |                    |   (Code_Master.gs)   |
    |      Port 8888       |                    |    Google Sheets     |
    +----------+-----------+                    +----------+-----------+
               |                                           |
               v                                           v
    +----------------------+                    +----------------------+
    |  data/submissions    |                    |  Multi-Unit Tabs:    |
    |  data/behavior_logs  |                    |  Unit 1-8 & Logs     |
    +----------------------+                    +----------------------+
```

### Communication Bridge (`local-adapter.js` & `config.js`)
The exam suite transparently bridges between Local Server and Google Apps Script:
- **Offline / Local Server (`http://localhost:8888` or LAN IP)**: `local-adapter.js` intercepts calls to `google.script.run` and routes them to Node.js REST endpoints (`/api/process-quiz`, `/api/check-student`, `/api/log-behavior`).
- **Static Cloud / Netlify (`https://*.netlify.app` / custom domain)**: Automatically dispatches POST requests to the centralized Google Apps Script Web App (`gasWebAppUrl`) defined in `config.js` or `localStorage`.
- **Accurate Real Scoring Engine**: `local-adapter.js` contains the official answer keys for all units (`ALL_ANSWER_KEYS`) and executes `calculateRealScore(payload, exType)` client-side. This guarantees that student scores on screen and recorded in Google Sheet/database are 100% synchronized and never fall back to placeholder counts.

---

## 2. Core Pillars of Each Exam Module

Every exam module consists of standardized components (e.g. `exam_wifi/index.html` and `exam_wifi/Code.gs`):

### 1. Pre-test & Post-test Dual Mode & Consolidated Single-Row Architecture
- **URL Parameter Routing**: Differentiated by `?mode=pre` (ก่อนเรียน) and `?mode=post` (หลังเรียน).
- **Consolidated Single-Row Storage (Google Sheets & Local Database)**:
  - Each student occupies a **single row per unit** regardless of whether they take Pre-test or Post-test first.
  - **Column Layout (39 columns)**:
    - Col A (1): `Timestamp ล่าสุด`
    - Col B (2): `Student ID`
    - Col C (3): `ชื่อ-นามสกุล`
    - Col D (4): `ห้อง`
    - Col E (5): `ก่อนเรียน (Pre-test)` (Score)
    - Col F (6): `หลังเรียน (Post-test)` (Score)
    - Col G (7): `คะแนนเต็ม` (15)
    - Col H (8): `พัฒนาการ (Gain Score)` Formula: `=IF(AND(ISNUMBER(E2),ISNUMBER(F2)), F2-E2, "")`
    - Col I (9): `ร้อยละพัฒนาการ (% Gain)` Formula: `=IF(AND(ISNUMBER(E2),ISNUMBER(F2)), IF(G2>E2, ROUND((F2-E2)/(G2-E2)*100, 2), IF(F2>=G2, 100, 0)), "")`
    - Col J–X (10–24): `ข้อ 1 (Pre)` ถึง `ข้อ 15 (Pre)`
    - Col Y–AM (25–39): `ข้อ 1 (Post)` ถึง `ข้อ 15 (Post)`
- **Classroom Action Research (CAR) Paired Samples t-test Tab (`T_Test_วิจัย`)**:
  - Automatically compares Pre-test and Post-test scores across Units 1–8.
  - Dynamic formulas for: $N$ (`COUNTIFS`), $\bar{X}_{pre}$, $S.D._{pre}$, $\bar{X}_{post}$, $S.D._{post}$, $\bar{D}$, $t$-statistic, $df = N - 1$, $p$-value (`=T.TEST(post, pre, 2, 1)`), and statistical significance interpretation text (`** p < .01`, `* p < .05`).
  - Google Sheets menu `🎯 ระบบวิจัยในชั้นเรียน (CAR)` provides 1-click auto-migration of old separate rows into consolidated rows and generates the `T_Test_วิจัย` tab.
- **Independent Storage Isolation**:
  - Timer Start: `exam_timer_start_${examKey}_${mode}`
  - Submission Status: `exam_submitted_${examKey}_${mode}`
  Allows students to take the Pre-test, attend class, and take the Post-test later on the exact same workstation without browser cache interference.

### 2. Countdown Timer & Auto-Submit (15 นาที)
- **Duration**: Constant `EXAM_DURATION_MINUTES = 15;` (1 minute per question for 15 questions).
- **Reload-Safe**: Stores initial start epoch in `localStorage.getItem('exam_timer_start_' + CURRENT_EXAM_KEY + '_' + CURRENT_EXAM_MODE)`. Page reload preserves exact elapsed time.
- **Visual Alert Thresholds**:
  - Time > 3 mins: Slate/Cyan badge (`#38bdf8`)
  - Time ≤ 3 mins: Amber warning badge (`#f59e0b`)
  - Time ≤ 1 min: Red flashing border (`#ef4444`) with alarm icon 🚨
- **Auto-Submit on Expiry (00:00)**:
  - Halts countdown interval and locks all radio buttons (`disabled = true`).
  - Injects auto-identifying student ID (`หมดเวลา-xxxx`) if fields were left blank.
  - Automatically fills unselected choices with `"ไม่ได้ตอบ"`.
  - Sends submission silently with badge: `⏰ บังคับส่งคำตอบอัตโนมัติเนื่องจากครบเวลา 15 นาที`.

### 3. Anti-Cheat Sentinel
- **Blur / Visibility Loss**: Detects window blur and tab switching (`document.hidden`, `window.onblur`). Displays immediate modal warning.
- **Shortcut & Context Protection**: Blocks `PrintScreen`, `Ctrl+P`, `Cmd+Shift+3/4`, text selection (`user-select: none`), and right-click context menus.
- **3-Strike Lock**: On 3 detected infractions, permanently locks the screen (`#lockScreen`) requiring Teacher PIN to unlock, and posts infraction telemetry to `data/behavior_logs.json` and `Cheat_Logs` sheet.
- **Forensic Watermark**: Injects student ID and timestamp watermark diagonally across the exam background.

### 4. Sequential Lock & Teacher PIN Protection
- **Sequential Lock**: When in Post-test mode (`?mode=post`), student ID input triggers real-time check (`checkStudentSubmitted`). If no completed Pre-test is found:
  - Form submit is blocked.
  - A red notice banner is displayed with a 1-click shortcut: `[👉 คลิกที่นี่เพื่อไปทำแบบทดสอบก่อนเรียน (Pre-Test) ทันที]`.
- **Teacher PIN Bypass**: Standardized `TEACHER_PIN = "1234"`. In Teacher Panel, clicking `🔓 อนุญาตสอบทันที (ครูกด)` grants `teacher_bypass_pre` in `sessionStorage`, allowing students to test directly without Pre-test if permitted.
- **Critical Architecture Rule on `verifyTeacherAuth`**:
  ```javascript
  function verifyTeacherAuth(callback) {
      if (sessionStorage.getItem('teacher_auth') === 'true') {
          return true; // MUST return true immediately WITHOUT calling callback() here!
      }
      openTeacherPinModal(callback);
      return false;
  }
  ```
  > [!CAUTION]
  > **Never call `callback()` synchronously when `teacher_auth` is already true!** If the callback is the caller itself (e.g. `verifyTeacherAuth(resetExamTimerForTest)`), calling `callback()` causes an infinite recursive loop (`RangeError: Maximum call stack size exceeded`), freezing the reset button. The callback must ONLY be dispatched inside `submitTeacherPin()` upon fresh PIN validation.

- **Deep Timer & Submission Reset Procedure (`resetExamTimerForTest`)**:
  Clears all combinations of legacy and mode-specific keys, plus cleans up related keys with a reverse loop:
  ```javascript
  function resetExamTimerForTest() {
      if (!verifyTeacherAuth(resetExamTimerForTest)) return;
      if (confirm('คุณต้องการรีเซ็ตตัวจับเวลา 15 นาที และสถานะการส่งข้อสอบสำหรับเครื่องนี้เพื่อเริ่มทำแบบทดสอบใหม่หรือไม่?')) {
          const keysToRemove = [
              TIMER_STORAGE_KEY,
              SUBMITTED_STORAGE_KEY,
              'exam_timer_start_' + CURRENT_EXAM_KEY,
              'exam_submitted_' + CURRENT_EXAM_KEY,
              'exam_timer_start_' + CURRENT_EXAM_KEY + '_pre',
              'exam_submitted_' + CURRENT_EXAM_KEY + '_pre',
              'exam_timer_start_' + CURRENT_EXAM_KEY + '_post',
              'exam_submitted_' + CURRENT_EXAM_KEY + '_post'
          ];
          keysToRemove.forEach(k => localStorage.removeItem(k));
          for (let i = localStorage.length - 1; i >= 0; i--) {
              const key = localStorage.key(i);
              if (key && (key.includes(CURRENT_EXAM_KEY) && (key.includes('timer') || key.includes('submit')))) {
                  localStorage.removeItem(key);
              }
          }
          alert('✅ รีเซ็ตเวลาสอบเรียบร้อยแล้ว กำลังโหลดหน้าใหม่...');
          location.reload();
      }
  }
  ```

---

## 3. Centralized Google Sheets Multi-Tab Backend (`Code_Master.gs`)

Instead of deploying separate Google Spreadsheets for every unit, all units report to a single Master Spreadsheet with segregated tabs:

```javascript
const TAB_NAMES = {
    "exam_wifi":                     "Unit1_WiFi_ESP32",
    "exam_websocket":                "Unit2_WebSocket_ESP32",
    "exam_digitalpin_digitalsensor": "Unit3_DigitalPin_Sensor",
    "exam_analogpin_analogsensor":   "Unit4_AnalogPin_ADC",
    "Install_Setting":               "Unit5_IDE_PlatformIO",
    "exam_display":                  "Unit6_OLED_LCD_I2C",
    "exam_webserver":                "Unit7_WebServer_LittleFS",
    "exam_mqtt":                     "Unit8_MQTT_Protocol",
    "cheatLogs":                     "Cheat_Logs"
};
```

- If a tab does not exist in the spreadsheet, `Code_Master.gs` automatically creates it and styles the header row with color `#e0e7ff` and bold font.
- Appends `[Timestamp, Student ID, ชื่อ-นามสกุล, ห้อง, ก่อนเรียน, หลังเรียน, คะแนนเต็ม, Gain, %Gain, ข้อ 1 ... ข้อ 15 (Pre), ข้อ 1 ... ข้อ 15 (Post)]`.

---

## 4. Master Portal Dashboard (`index.html`)

The root `index.html` functions as the teacher control hub and student portal:
1. **Mode Switcher**: Global toggle for Pre-test (`?mode=pre`) and Post-test (`?mode=post`).
2. **Student Link & Projector QR Code**:
   - Generates dynamic QR codes for in-lab LAN testing or online Netlify/Cloud.
   - Dynamic origin detection ensures links match the current hosting environment automatically.
   - One-click copy formatted announcement message for LINE and Google Classroom.
3. **Live Scoreboard & Analytics**:
   - Filterable by Unit and Student Room.
   - Pre-test vs Post-test comparative score gain charts.
4. **Master Emergency Reset (`resetAllExamsTestData`)**:
   - Clears all timer and submission flags across Units 1–8 in one operation for lab workstations.

---

## 5. Development Checklist for New Units

When creating a new unit (e.g., `exam_ble`):
- [ ] Create folder `exam_ble/` with `index.html` and `Code.gs`.
- [ ] Include `<script src="../config.js"></script>` and `<script src="../local-adapter.js"></script>`.
- [ ] Set `CURRENT_EXAM_KEY = 'exam_ble'`.
- [ ] Register answer keys in:
  - `server.js` (`QUIZ_ANSWER_KEYS`)
  - `Code_Master.gs` (`ALL_ANSWER_KEYS`)
  - `local-adapter.js` (`ALL_ANSWER_KEYS`)
- [ ] Register tab name in `Code_Master.gs` and `config.js` (`sheetTabs`).
- [ ] Add unit card and modal entry in root `index.html`.
- [ ] Test locally on `http://localhost:8888`.
- [ ] **Commit and only push to GitHub when explicitly instructed by the user.**

---

## 6. Dual Backend Sync, Dynamic LAN Discovery & Retroactive Sheet Sync

### 1. Dynamic LAN Discovery (`local-adapter.js`)
- **Problem**: When students connect over Wi-Fi/LAN (e.g. `http://172.16.10.34:8888`), browser `localStorage` is origin-scoped (`172.16.10.34` != `localhost`). Settings saved on the teacher's browser do not propagate to student devices automatically.
- **Solution**:
  - `local-adapter.js` fetches `/api/settings` on startup to dynamically synchronize `window.EXAM_CONFIG.gasWebAppUrl`.
  - When submitting answers, if client direct POST to GAS times out or fails (e.g. strict firewall or expired URL), it transparently falls back to Node server `/api/process-quiz`.
  - Node server (`server.js`) writes to `data/submissions.json` AND immediately forwards the payload to `globalSettings.gasWebAppUrl` in the background with detailed logs.

### 2. Auto-Save on Test Connection
- In Teacher Dashboard (`index.html`), clicking **"🔍 ทดสอบการเชื่อมต่อ & สิทธิ์เข้าถึง Sheet"** triggers `action=check&format=json`.
- When Google Apps Script responds with `data.success: true`:
  - Automatically saves `gasUrl` to `localStorage` ('gas_webapp_url').
  - Posts to `/api/settings` which automatically rewrites `data/settings.json` and updates `config.js`.
  - Displays a green confirmation box with a 1-click button to sync any existing pending scores.

### 3. Retroactive Sheet Sync (1-Click Sync)
- **API Endpoint**: `POST /api/sync-to-sheet`
- **UI Trigger**: Dual prominent buttons:
  1. On the **Local Scoreboard Header** (`#scoreboard`) next to Refresh.
  2. In the **Teacher Panel** under Card 2 (Web App URL).
- Reads all records from `data/submissions.json` and iterates through them, forwarding each student's score and answers (`q_0`..`q_14`) to Google Apps Script.
- If `gasWebAppUrl` is unset or corrupted, the UI pops up a prompt dialog allowing the teacher to paste the active Web App URL instantly.

---

## 7. Google Apps Script Web App Deployment & Permissions SOP

When deploying `Code_Master.gs` to a target Google Spreadsheet:
1. Open Google Sheet > **ส่วนขยาย (Extensions)** > **Apps Script**.
2. Replace all code in `Code.gs` with the latest `Code_Master.gs` content.
3. Verify that `SPREADSHEET_ID` matches the spreadsheet ID (or leave it to use `SpreadsheetApp.getActiveSpreadsheet()`).
4. **Grant Permissions (Crucial First Step)**:
   - At the top function dropdown, select `checkConnectionAndPermissions`.
   - Click **▶ เรียกใช้ (Run)**.
   - Click **ตรวจสอบสิทธิ์ (Review permissions)** > Select Google Account > **ขั้นสูง (Advanced)** > **ไปที่... (ไม่ปลอดภัย) (Go to ... (unsafe))** > **อนุญาต (Allow)**.
   - This automatically creates and formats all 10 tabs (Unit 1–8, Cheat_Logs, and T_Test_วิจัย).
5. **Deploy as Web App**:
   - Click **ทำให้ใช้งานได้ (Deploy)** > **การทำให้ใช้งานได้รายการใหม่ (New deployment)**.
   - Select type: **เว็บแอป (Web app)**.
   - Description: `IoT Exam Master Backend`.
   - Execute as: **ฉัน (Me / your Google account)**.
   - Who has access: **ทุกคน (Anyone)**. *(Required so Netlify students and local servers can submit scores without Google OAuth prompts).*
   - Click **ทำให้ใช้งานได้ (Deploy)** and copy the resulting Web App URL (ending with `/exec`).
6. Paste the URL into Teacher Dashboard on `http://localhost:8888` and click **"🔍 ทดสอบการเชื่อมต่อ & สิทธิ์เข้าถึง Sheet"**.

---

## 8. Common Pitfalls & Operational Gotchas

1. **Pre-test Lock Bypass**:
   - In frontend exam `index.html`: `hasPre === false` check MUST ONLY trigger when `EXAM_MODE === 'post'`, NEVER on Pre-test (`?mode=pre`).
   - In `Code_Master.gs`: `checkStudentSubmitted` must always return `hasPre: true` when `examMode === 'pre'` to avoid blocking first-time students on empty sheets.
2. **Local Server Network Access**:
   - When running `node server.js` as background process, always ensure it has network access (`BypassSandbox: true`) so that Node.js DNS resolution (`script.google.com`) succeeds when forwarding submissions to Google Apps Script.
3. **Never Push Git Automatically**:
   - Strictly follow the workspace rule: **Never run `git push` automatically**. Only push when explicitly requested by the user.

