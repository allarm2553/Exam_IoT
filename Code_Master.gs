// =========================================================================
// Code_Master.gs - ศูนย์กลางระบบแบบทดสอบวิชา Internet of Things (ESP32)
// ระบบรวมศูนย์ (Master Backend) ควบคุมแบบทดสอบทุกหน่วยใน Google Sheet เดียวกัน
// รองรับการสอบแบบ ก่อนเรียน (Pre-test) และ หลังเรียน (Post-test) ด้วยข้อสอบชุดเดียวกัน
// โครงสร้างรวมแถวเดี่ยวต่อนักเรียน 1 คน (Consolidated Single-Row Architecture: 39 Columns)
// พร้อมระบบวิเคราะห์สถิติวินัยในชั้นเรียน Paired Samples t-test (T_Test_วิจัย)
// =========================================================================

// ⚠️ ID ของ Google Sheets (ระบบจะดึงจากตัวแปรนี้ หรือดึงจากชีตปัจจุบันอัตโนมัติ)
const SPREADSHEET_ID = "1sZSBl5eu_7g8EsL7Qh3k1Uokpe4KYkgw9RE23jnq-hY";

// แผนผังชื่อแท็บของแต่ละหน่วยใน Google Sheet เดียวกัน (เรียงตามลำดับโมดูลใหม่ 1-7 + ระบบ IoT)
const TAB_NAMES = {
  "Install_Setting": "Unit1_IDE_PlatformIO",
  "exam_digitalpin_digitalsensor": "Unit2_DigitalPin_Sensor",
  "exam_analogpin_analogsensor": "Unit3_AnalogPin_ADC",
  "exam_display": "Unit4_OLED_LCD_I2C",
  "exam_wifi": "Unit5_WiFi_ESP32",
  "exam_webserver": "Unit6_WebServer_LittleFS",
  "exam_mqtt": "Unit7_MQTT_Protocol",
  "exam_iot_system": "Unit_IoT_System",
  "cheatLogs": "Cheat_Logs"
};

// =========================================================================
// 0. ฟังก์ชันตรวจสอบการเชื่อมต่อและการอนุญาตเข้าถึง Google Sheet (Connection & Permissions Check)
// =========================================================================
/**
 * 🔍 ฟังก์ชันสำคัญ: สำหรับตรวจสอบการเชื่อมต่อและเปิดสิทธิ์การเข้าถึง (Authorization / Permission Check)
 * -------------------------------------------------------------------------
 * วิธีใช้งานสำหรับครูผู้สอน:
 * 1. เปิด Google Apps Script Editor (ส่วนขยาย > Apps Script)
 * 2. ที่แถบเมนูด้านบน เลือกฟังก์ชัน "checkConnectionAndPermissions"
 * 3. กดปุ่ม "▶ เรียกใช้" (Run)
 * 4. หากมีหน้าต่างแจ้งเตือนสิทธิ์ (Review permissions):
 *    - กด "ตรวจสอบสิทธิ์" (Review permissions)
 *    - เลือกบัญชี Google ของท่าน
 *    - กด "ขั้นสูง" (Advanced) -> กด "ไปที่ ... (ไม่ปลอดภัย)" (Go to ... (unsafe))
 *    - กด "อนุญาต" (Allow)
 * 5. ฟังก์ชันนี้จะทำการเปิดสิทธิ์ พร้อมสร้าง/ตรวจสอบแท็บทั้ง 10 แท็บให้อัตโนมัติทันที
 */
function checkConnectionAndPermissions() {
  var diag = {
    timestamp: new Date().toISOString(),
    success: false,
    spreadsheetId: SPREADSHEET_ID,
    spreadsheetName: "",
    spreadsheetUrl: "",
    tabsStatus: {},
    readyCount: 0,
    totalRequiredTabs: 10,
    message: "",
    instructions: ""
  };

  try {
    Logger.log("==================================================");
    Logger.log("🔍 เริ่มต้นตรวจสอบการเชื่อมต่อและสิทธิ์การเข้าถึง Google Sheet...");
    Logger.log("📌 Target Spreadsheet ID: " + SPREADSHEET_ID);

    var ss = getTargetSpreadsheet();

    if (!ss) {
      throw new Error("ไม่สามารถเปิด Google Spreadsheet ได้ กรุณาตรวจสอบว่า SPREADSHEET_ID ถูกต้องและบัญชี Google นี้มีสิทธิ์เปิดไฟล์ดังกล่าว");
    }

    diag.spreadsheetName = ss.getName();
    diag.spreadsheetUrl = ss.getUrl();
    Logger.log("✅ เชื่อมต่อ Google Spreadsheet สำเร็จ: \"" + diag.spreadsheetName + "\"");
    Logger.log("🔗 Spreadsheet URL: " + diag.spreadsheetUrl);

    // ตรวจสอบและเตรียมแท็บของแต่ละหน่วยการเรียนรู้ (Unit 1 - Unit 8 + Cheat_Logs)
    for (var key in TAB_NAMES) {
      var tabName = TAB_NAMES[key];
      var sheet = ss.getSheetByName(tabName);
      if (!sheet) {
        if (key === "cheatLogs") {
          sheet = ss.insertSheet("Cheat_Logs");
          sheet.appendRow(["วัน-เวลา", "หน่วยที่สอบ/โหมด", "รหัสประจำตัว", "ห้อง", "ชื่อ-นามสกุล", "พฤติกรรมที่ตรวจพบ", "จำนวนครั้งสะสม"]);
          sheet.getRange(1, 1, 1, 7).setFontWeight("bold").setBackground("#fee2e2");
        } else {
          sheet = ss.insertSheet(tabName);
          createUnitSheetHeaders(sheet);
        }
        diag.tabsStatus[tabName] = "สร้างแท็บใหม่และหัวตารางเรียบร้อย";
        Logger.log("➕ สร้างแท็บ: " + tabName);
      } else {
        if (key !== "cheatLogs") {
          checkAndMigrateSheetFormat(sheet);
        }
        diag.tabsStatus[tabName] = "พร้อมใช้งาน (" + sheet.getLastRow() + " แถว)";
        Logger.log("✔️ แท็บพร้อมใช้งาน: " + tabName + " (" + sheet.getLastRow() + " แถว)");
      }
      diag.readyCount++;
    }

    // ตรวจสอบแท็บ T_Test_วิจัย
    var tTestSheet = ss.getSheetByName("T_Test_วิจัย");
    if (!tTestSheet) {
      setupTTestSheet(ss);
      diag.tabsStatus["T_Test_วิจัย"] = "สร้างแท็บวิจัยเรียบร้อย";
      Logger.log("➕ สร้างแท็บ: T_Test_วิจัย");
    } else {
      diag.tabsStatus["T_Test_วิจัย"] = "พร้อมใช้งาน";
      Logger.log("✔️ แท็บพร้อมใช้งาน: T_Test_วิจัย");
    }
    diag.readyCount++;

    diag.success = true;
    diag.message = "🎉 การเชื่อมต่อและสิทธิ์การเข้าถึงสมบูรณ์ 100%! แท็บทั้ง 10 แท็บพร้อมรับข้อมูลจาก Netlify และทุกแบบทดสอบแล้ว";
    diag.instructions = "การขอสิทธิ์สำเร็จ หากใช้งานบน Netlify กรุณาตรวจสอบว่า Deploy Web App เป็น 'ผู้มีสิทธิ์เข้าถึง: ทุกคน (Anyone)' แล้ว";

    Logger.log("--------------------------------------------------");
    Logger.log(diag.message);
    Logger.log("==================================================");

    return diag;
  } catch (err) {
    diag.success = false;
    diag.message = "❌ เกิดข้อผิดพลาดในการเข้าถึง Google Sheet: " + err.toString();
    diag.instructions = "หากมีหน้าต่างเตือนสิทธิ์ ให้กด 'ตรวจสอบสิทธิ์' (Review permissions) แล้วกดอนุญาต (Allow)";
    Logger.log("❌ ข้อผิดพลาด: " + diag.message);
    Logger.log("💡 คำแนะนำ: " + diag.instructions);
    return diag;
  }
}

// เฉลยข้อสอบทั้ง 8 หน่วย (15 ข้อ ต่อหน่วย)
const ALL_ANSWER_KEYS = {
  "exam_wifi": {
    "title": "หน่วยที่ 1: การใช้งาน Wi-Fi บน ESP32",
    "keys": {
      "q_0": "Station (STA)",
      "q_1": "192.168.4.1",
      "q_2": "WiFi.begin(ssid, password)",
      "q_3": "ความเข้มของสัญญาณวิทยุที่ได้รับ",
      "q_4": "-30 dBm",
      "q_5": "เป็นหมายเลขประจำตัวฮาร์ดแวร์ที่ไม่ซ้ำกัน",
      "q_6": "espressif",
      "q_7": "WiFi.config()",
      "q_8": "WL_CONNECTED",
      "q_9": "ไม่ต้องเขียนโค้ดตรวจสอบสถานะใน loop() ตลอดเวลา",
      "q_10": "WiFi.reconnect()",
      "q_11": "ARDUINO_EVENT_WIFI_STA_DISCONNECTED",
      "q_12": "8 ตัวอักษร",
      "q_13": "WiFi.h",
      "q_14": "อ่านค่า IP Address ที่ได้รับจาก Router"
    }
  },
  "exam_websocket": {
    "title": "หน่วยที่ 2: ESP32 Web Server & WebSocket",
    "keys": {
      "q_0": "เป็นการสื่อสารที่ค้างไว้ตลอดเวลา ทำให้ส่งข้อมูลสวนกันได้สองทาง",
      "q_1": "WebSocket อัปเดตข้อมูลได้เรียลไทม์โดยไม่ต้องรีเฟรชหน้าจอ",
      "q_2": "HTTP",
      "q_3": "ทั้ง Client และ Server รับส่งข้อมูลพร้อมกันได้ทุกเมื่อ",
      "q_4": "Flash Memory (PROGMEM)",
      "q_5": "AsyncTCP.h",
      "q_6": "ws://",
      "q_7": "สร้างภาระ (Overhead) ให้เซิร์ฟเวอร์และโหลดทรัพยากรซ้ำซ้อน",
      "q_8": "ลบ Client ที่ไม่ทำงานแล้วเพื่อคืนทรัพยากร",
      "q_9": "WS_EVT_CONNECT",
      "q_10": "<meta http-equiv='refresh' content='1'>",
      "q_11": "อัปเดตเฉพาะส่วนที่ต้องการโดยไม่ต้องโหลดหน้าใหม่ทั้งหมด",
      "q_12": "JSON String",
      "q_13": "80",
      "q_14": "การแสดงข้อมูลเซนเซอร์แบบกราฟเรียลไทม์"
    }
  },
  "exam_digitalpin_digitalsensor": {
    "title": "หน่วยที่ 3: Digital Pin, Switch, Relay & DHT Sensor",
    "keys": {
      "q_0": "pinMode(GPIO, OUTPUT);",
      "q_1": "GPIO 34, 35, 36, 39",
      "q_2": "เชื่อมต่อกับหน่วยความจำ SPI Flash ภายในชิป",
      "q_3": "digitalRead(GPIO);",
      "q_4": "LOW (0V / GND)",
      "q_5": "สถานะ LOW",
      "q_6": "10k Ohm (10,000 Ohm)",
      "q_7": "COM, NO, NC",
      "q_8": "หน้าสัมผัสต่อกัน (ปิดวงจร) กระแสไฟฟ้าไหลผ่านได้",
      "q_9": "จ่ายไฟเลี้ยงขดลวดแม่เหล็กไฟฟ้าของรีเลย์ (Relay Electromagnet)",
      "q_10": "Optocoupler",
      "q_11": "DHT22 มีความแม่นยำสูงกว่า และช่วงการวัดกว้างกว่า DHT11",
      "q_12": "10k Ohm",
      "q_13": "dht.readTemperature();",
      "q_14": "isnan()"
    }
  },
  "exam_analogpin_analogsensor": {
    "title": "หน่วยที่ 4: Analog Pin, ADC, Sensors และการแปลงสัญญาณอนาล็อก",
    "keys": {
      "q_0": "แปลงสัญญาณแรงดันอนาล็อกเป็นค่าตัวเลขดิจิทัลที่ไมโครคอนโทรลเลอร์ประมวลผลได้",
      "q_1": "12-bit (อ่านค่าได้ 0 - 4095)",
      "q_2": "1 พิน (พิน A0) ความละเอียด 10-bit (0 - 1023)",
      "q_3": "analogRead(pin)",
      "q_4": "ไม่สามารถใช้งานอ่านค่า ADCได้ เมื่อมีการเปิดใช้งาน Wi-Fi",
      "q_5": "เทียบสัดส่วนแปลงค่า val จากช่วง 0-4095 ให้เป็นช่วงเปอร์เซ็นต์ 0-100",
      "q_6": "map(val, 0, 1023, 0, 100)",
      "q_7": "เมื่อความเข้มแสงสูงขึ้น ค่าความต้านทานจะลดลง ส่งผลให้แรงดันเอาต์พุตในวงจรแบ่งแรงดันเปลี่ยนแปลง",
      "q_8": "วัดความต้านทานไฟฟ้า (Resistance) ระหว่างแท่งโลหะผ่านน้ำและแร่ธาตุในดิน",
      "q_9": "เกิดการกัดกร่อนของแท่งโลหะ (Corrosion) จากปฏิกิริยาอิเล็กโทรลิซิสเมื่อมีกระแสไหลผ่าน",
      "q_10": "วงจรและแผ่นอิเล็กโทรดถูกเคลือบฉนวน ไม่สัมผัสเนื้อดินและน้ำโดยตรง จึงทนต่อการกัดกร่อน",
      "q_11": "ให้ระดับแรงดันไฟฟ้าเปลี่ยนแปลงต่อเนื่องตามระดับความเข้มข้นของก๊าซที่ตรวจจับได้",
      "q_12": "ค่าแรงดันไฟ/ค่า ADC มักจะลดต่ำลง (หรือเข้าใกล้ 0) เนื่องจากดินมีความต้านทานต่ำลง",
      "q_13": "Vin = (adcValue / 4095.0) * 3.3",
      "q_14": "อ่านค่าจาก ADC หลายๆ ครั้งติดต่อกันแล้วนำมาหาค่าเฉลี่ย (Averaging / Oversampling)"
    }
  },
  "Install_Setting": {
    "title": "หน่วยที่ 5: การติดตั้งใช้งาน Arduino IDE, VS Code PlatformIO และการอัปโหลดโค้ด",
    "keys": {
      "q_0": "ล่ามแปลงภาษา C/C++ ให้เป็นภาษาเครื่อง (.hex/binary)",
      "q_1": "PlatformIO IDE",
      "q_2": "Python (เวอร์ชัน 3.5 ขึ้นไป)",
      "q_3": "File > Preferences ในช่อง \"Additional Boards Manager URLs\"",
      "q_4": "ไปที่เมนู Tools > Board > Boards Manager แล้วค้นหาคำว่า \"esp32\" เพื่อกด Install",
      "q_5": "platformio.ini",
      "q_6": "โฟลเดอร์ src ไฟล์ main.cpp",
      "q_7": "#include <Arduino.h>",
      "q_8": "ตรวจสอบความถูกต้องของโค้ดและคอมไพล์เป็นภาษาเครื่องโดยยังไม่อัปโหลดลงบอร์ด",
      "q_9": "กดปุ่ม BOOT (หรือ IO0) บนบอร์ดค้างไว้ขณะที่โปรแกรมเริ่มการอัปโหลด (Connecting...)",
      "q_10": "ไอคอนรูปเครื่องหมายถูก (Checkmark)",
      "q_11": "Tools > Port",
      "q_12": "ต้องทำการติดตั้งไดรเวอร์ (Driver) เพื่อให้คอมพิวเตอร์มองเห็นพอร์ตสื่อสาร (COM Port)",
      "q_13": "เพื่อให้แสดงผลข้อความออกทางหน้าจอ Serial Monitor ได้อย่างถูกต้อง อ่านไม่เป็นขยะตัวอักษร",
      "q_14": "monitor_speed = 115200"
    }
  },
  "exam_display": {
    "title": "หน่วยที่ 6: OLED, LCD, Library, คำสั่ง และการเชื่อมต่อ",
    "keys": {
      "q_0": "128x64 พิกเซล",
      "q_1": "พิกเซลสามารถเปล่งแสงได้เองโดยไม่ต้องมีหลอด Backlight",
      "q_2": "GPIO 21 (SDA), GPIO 22 (SCL)",
      "q_3": "0x3C และ 0x27",
      "q_4": "Adafruit_SSD1306 และ Adafruit_GFX",
      "q_5": "จอแสดงผลไม่มีขา Reset แยกต่างหาก (ใช้ขารีเซ็ตร่วมกับไมโครคอนโทรลเลอร์)",
      "q_6": "display.display();",
      "q_7": "lcd.backlight();",
      "q_8": "ย้ายเคอร์เซอร์ไปที่คอลัมน์แรก แถวที่สอง",
      "q_9": "8 ตัว",
      "q_10": "display.startscrollright(0x00, 0x0F);",
      "q_11": "ตัวต้านทานปรับค่าได้ (Potentiometer / Trimpot)",
      "q_12": "display.clearDisplay();",
      "q_13": "LCD Image Converter",
      "q_14": "I2C_Scanner"
    }
  },
  "exam_webserver": {
    "title": "หน่วยที่ 7: ESP32/ESP8266 Web Server, WebSocket & LittleFS",
    "keys": {
      "q_0": "WebSocket",
      "q_1": "LittleFS",
      "q_2": "GET ส่งคำขอ/รับข้อมูลผ่าน URL ส่วน POST ส่งข้อมูลภายใน Request Body",
      "q_3": "สร้างภาระ (Overhead) ให้เซิร์ฟเวอร์และโหลดทรัพยากรซ้ำซ้อน",
      "q_4": "ESPAsyncWebServer",
      "q_5": "ช่วยให้โค้ดสะอาด เป็นระเบียบ และจัดการทรัพยากรเว็บได้ง่ายขึ้น",
      "q_6": "data",
      "q_7": "เริ่มต้นส่งคำขอผ่าน HTTP Request เพื่อยกระดับการเชื่อมต่อเป็น WebSocket",
      "q_8": "Server-Sent Events (SSE)",
      "q_9": "กระจายการเขียนข้อมูลเพื่อยืดอายุการใช้งานของ Flash Memory",
      "q_10": "LittleFS.exists()",
      "q_11": "JSON หรือ URL-encoded",
      "q_12": "AsyncTCP.h",
      "q_13": "LittleFS Filesystem Uploader Plugin (.vsix)",
      "q_14": "ws://"
    }
  },
  "exam_mqtt": {
    "title": "หน่วยที่ 8: หลักการและการใช้งาน MQTT",
    "keys": {
      "q_0": "Message Queuing Telemetry Transport - โปรโตคอลสื่อสารน้ำหนักเบาสำหรับอุปกรณ์ IoT",
      "q_1": "Publish / Subscribe",
      "q_2": "ข้อความจะถูกส่งอย่างมากที่สุด 1 ครั้ง โดยไม่มีการตอบรับการรับข้อความ (No Acknowledgment)",
      "q_3": "QoS 1 รับประกันส่งอย่างน้อย 1 ครั้ง (อาจมีข้อความซ้ำ) ส่วน QoS 2 รับประกันส่งสำเร็จเพียงครั้งเดียวแน่นอน",
      "q_4": "MQTT Broker ทำหน้าที่รับ กรอง และส่งต่อข้อความไปยัง Subscriber ที่สนใจ",
      "q_5": "เป็นได้ทั้ง Publisher และ Subscriber (MQTT Client)",
      "q_6": "ให้ Broker บันทึกข้อความล่าสุดของ Topic นั้นไว้ เพื่อส่งให้ Client ใหม่ที่กด Subscribe ทันทีที่เชื่อมต่อ",
      "q_7": "1883",
      "q_8": "เครื่องหมายสแลช (/)",
      "q_9": "esp32/dht/temperature และ esp32/dht/humidity",
      "q_10": "ทำการ Subscribe Topic นั้นเพื่อรอรับข้อความสั่งงาน (\"on\"/\"off\")",
      "q_11": "เป็นข้อความสตริงที่ใช้ระบุหมวดหมู่ช่องทางข้อมูล เพื่อให้ Broker กรองและกระจายข้อความได้ถูกต้อง",
      "q_12": "Mosquitto MQTT Broker",
      "q_13": "sudo apt install -y mosquitto mosquitto-clients",
      "q_14": "mosquitto_sub -h localhost -t testTopic -u user -P pass"
    }
  },
  "exam_iot_system": {
    "title": "แบบทดสอบเรื่อง ระบบ Internet of Things (IoT)",
    "keys": {
      "q_0": "Kevin Ashton",
      "q_1": "RFID (Radio Frequency Identification)",
      "q_2": "เทคโนโลยี 5G",
      "q_3": "การทำให้สิ่งต่างๆ ฝังเซ็นเซอร์และซอฟต์แวร์สามารถเชื่อมต่อและแลกเปลี่ยนข้อมูลผ่านอินเทอร์เน็ตได้",
      "q_4": "การรวบรวมข้อมูลจากสภาวะแวดล้อม ส่งผ่านเครือข่าย ประมวลผล และแสดงผลสั่งการเพื่อการตัดสินใจ",
      "q_5": "เพิ่มความสะดวกสบาย ความรวดเร็ว และช่วยลดต้นทุนในการดำเนินงาน",
      "q_6": "เซ็นเซอร์และอุปกรณ์, การเชื่อมต่อเครือข่าย, การประมวลผลข้อมูล, และแอปพลิเคชัน",
      "q_7": "Data Processing / Cloud Layer (การประมวลผลข้อมูล)",
      "q_8": "ข้อมูลจะไม่สามารถถูกส่งไปยังระบบประมวลผลหรือคลาวด์ได้ หรือส่งได้ล่าช้า",
      "q_9": "ตรวจวัดและจัดเก็บค่าพารามิเตอร์ทางกายภาพจากสิ่งแวดล้อมรอบตัว",
      "q_10": "Application Layer",
      "q_11": "MQTT",
      "q_12": "Sensors ทำหน้าที่ตรวจจับค่า ส่วน Actuators ทำหน้าที่ตอบสนองเชิงกลหรือสั่งการทำงานตามคำสั่ง",
      "q_13": "มีหน่วยประมวลผล Dual-core และรองรับทั้ง Wi-Fi และ Bluetooth (Classic & BLE) ในชิปเดียว",
      "q_14": "Single Board Computer (SBC) ที่สามารถทำงานได้สมบูรณ์เสมือนเครื่องคอมพิวเตอร์"
    }
  }
};

// =========================================================================
// 1. ฟังก์ชันตัวช่วยดึง Spreadsheet
// =========================================================================
function getTargetSpreadsheet() {
  if (SPREADSHEET_ID && SPREADSHEET_ID.trim() !== "") {
    try {
      return SpreadsheetApp.openById(SPREADSHEET_ID.trim());
    } catch (e) {
      Logger.log("ไม่สามารถเปิด Spreadsheet ตาม ID ได้ ลองใช้ ActiveSpreadsheet: " + e.toString());
    }
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

// สร้างหัวตารางมาตรฐาน 39 คอลัมน์ สำหรับแบบรวมแถวเดี่ยว (Consolidated)
function createUnitSheetHeaders(sheet) {
  var headers = [
    "Timestamp ล่าสุด",
    "รหัสประจำตัว",
    "ชื่อ-นามสกุล",
    "ห้อง",
    "ก่อนเรียน (Pre-test)",
    "หลังเรียน (Post-test)",
    "คะแนนเต็ม",
    "พัฒนาการ (Gain Score)",
    "ร้อยละพัฒนาการ (% Gain)"
  ];
  for (var i = 1; i <= 15; i++) {
    headers.push("ข้อ " + i + " (Pre)");
  }
  for (var j = 1; j <= 15; j++) {
    headers.push("ข้อ " + j + " (Post)");
  }
  
  sheet.appendRow(headers);
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setFontWeight("bold").setFontColor("#ffffff").setBackground("#1e293b");
  
  // ไฮไลต์สีให้สังเกตง่าย
  sheet.getRange(1, 5).setBackground("#0284c7"); // สีฟ้า ก่อนเรียน
  sheet.getRange(1, 6).setBackground("#059669"); // สีเขียว หลังเรียน
  sheet.getRange(1, 8, 1, 2).setBackground("#d97706"); // สีส้ม พัฒนาการ
  
  sheet.setFrozenRows(1);
}

// ตรวจสอบโครงสร้างชีต หากเป็นแบบเก่าหรือยังไม่มีหัวตาราง ให้สร้าง/แปลงอัตโนมัติ
function checkAndMigrateSheetFormat(sheet) {
  if (!sheet) return;
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 1) {
    createUnitSheetHeaders(sheet);
    return;
  }
  var colEHeader = sheet.getRange(1, 5).getValue().toString().trim();
  if (colEHeader.indexOf("ก่อนเรียน") === -1 && colEHeader.indexOf("Pre-test") === -1) {
    migrateSingleUnitSheet(sheet);
  }
}

// แปลงข้อมูลโครงสร้างเดิมเป็นโครงสร้างใหม่ (รวมแถว Pre & Post ของนักเรียนคนเดียวกัน)
function migrateSingleUnitSheet(sheet) {
  if (!sheet) return;
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2) {
    sheet.clear();
    createUnitSheetHeaders(sheet);
    return;
  }

  // 🛡️ ป้องกันการเขียนทับข้อมูลหากชีตเป็นโครงสร้างใหม่ (39 คอลัมน์) อยู่แล้ว
  var colEHeader = sheet.getRange(1, 5).getValue().toString().trim();
  if (colEHeader.indexOf("ก่อนเรียน") !== -1 || colEHeader.indexOf("Pre-test") !== -1) {
    Logger.log("⏭️ ข้ามแท็บ " + sheet.getName() + " เนื่องจากเป็นโครงสร้างใหม่ (Pre/Post แยกคอลัมน์) อยู่แล้ว");
    return;
  }
  
  var allData = sheet.getRange(2, 1, lastRow - 1, Math.max(lastCol, 22)).getValues();
  var studentMap = {};
  var studentOrder = [];
  
  for (var i = 0; i < allData.length; i++) {
    var row = allData[i];
    var sId = String(row[1]).trim();
    if (!sId) continue;
    
    var time = row[0];
    var sName = row[2];
    var sRoom = row[3];
    var typeStr = String(row[4] || "").toLowerCase();
    var isPre = (typeStr.indexOf("pre") !== -1 || typeStr.indexOf("ก่อน") !== -1);
    var score = (typeof row[5] === 'number') ? row[5] : parseInt(row[5], 10);
    var answers = row.slice(7, 22);
    
    if (!studentMap[sId]) {
      studentMap[sId] = {
        timestamp: time,
        id: sId,
        name: sName,
        room: sRoom,
        preScore: "",
        postScore: "",
        total: 15,
        preAnswers: new Array(15).fill(""),
        postAnswers: new Array(15).fill("")
      };
      studentOrder.push(sId);
    }
    
    studentMap[sId].timestamp = time;
    if (sName && sName !== "ไม่ได้ระบุชื่อ") studentMap[sId].name = sName;
    if (sRoom && sRoom !== "ไม่ได้ระบุห้อง") studentMap[sId].room = sRoom;
    
    if (isPre) {
      studentMap[sId].preScore = isNaN(score) ? "" : score;
      if (answers.length > 0) studentMap[sId].preAnswers = answers;
    } else {
      studentMap[sId].postScore = isNaN(score) ? "" : score;
      if (answers.length > 0) studentMap[sId].postAnswers = answers;
    }
  }
  
  sheet.clear();
  createUnitSheetHeaders(sheet);
  
  var newRows = [];
  for (var j = 0; j < studentOrder.length; j++) {
    var idKey = studentOrder[j];
    var item = studentMap[idKey];
    var rNum = j + 2;
    var rowArr = [
      item.timestamp,
      item.id,
      item.name,
      item.room,
      item.preScore,
      item.postScore,
      item.total,
      "=IF(AND(ISNUMBER(E" + rNum + "),ISNUMBER(F" + rNum + ")), F" + rNum + "-E" + rNum + ", \"\")",
      "=IF(AND(ISNUMBER(E" + rNum + "),ISNUMBER(F" + rNum + ")), IF(G" + rNum + ">E" + rNum + ", ROUND((F" + rNum + "-E" + rNum + ")/(G" + rNum + "-E" + rNum + ")*100, 2), IF(F" + rNum + ">=G" + rNum + ", 100, 0)), \"\")"
    ].concat(item.preAnswers).concat(item.postAnswers);
    newRows.push(rowArr);
  }
  
  if (newRows.length > 0) {
    sheet.getRange(2, 1, newRows.length, newRows[0].length).setValues(newRows);
  }
}

// =========================================================================
// 2. ฟังก์ชันตรวจสอบว่านักเรียนเคยส่งข้อสอบหรือไม่
// =========================================================================
function checkStudentSubmitted(studentId, examType, examMode) {
  try {
    var ss = getTargetSpreadsheet();
    if (!ss) return { submitted: false, hasPre: true };
    
    var tabName = TAB_NAMES[examType] || "Unit5_WiFi_ESP32";
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) return { submitted: false, hasPre: true };
    
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return { submitted: false, hasPre: true };
    
    var targetId = String(studentId).trim();
    var data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
    
    var hasPre = false;
    var hasPost = false;
    
    for (var i = 0; i < data.length; i++) {
      var row = data[i];
      var sId = String(row[1]).trim();
      if (sId === targetId) {
        var preScoreVal = row[4];
        var postScoreVal = row[5];
        if (preScoreVal !== "" && typeof preScoreVal !== 'undefined') hasPre = true;
        if (postScoreVal !== "" && typeof postScoreVal !== 'undefined') hasPost = true;
        break;
      }
    }
    
    var isSubmitted = (examMode === 'post') ? hasPost : hasPre;
    var effectiveHasPre = (examMode === 'pre') ? true : hasPre;
    return {
      submitted: isSubmitted,
      hasPre: effectiveHasPre,
      message: isSubmitted ? "รหัสนี้เคยส่งแบบทดสอบรอบนี้ไปแล้ว (ไม่อนุญาตให้ส่งซ้ำ)" : (!effectiveHasPre && examMode === 'post' ? "⚠️ ยังไม่ได้ทำแบบทดสอบรอบก่อนเรียน" : "")
    };
  } catch (err) {
    return { submitted: false, hasPre: true, error: err.toString() };
  }
}

// =========================================================================
// 3. ฟังก์ชันประมวลผลคำตอบ (บันทึกคะแนนรวมแถวเดี่ยว 39 คอลัมน์)
// =========================================================================
function processQuiz(params) {
  try {
    var examType = params.examType || "exam_wifi";
    var examMode = (params.examMode === 'post') ? 'post' : 'pre';
    var modeLabel = (examMode === 'post') ? 'หลังเรียน (Post-test)' : 'ก่อนเรียน (Pre-test)';
    
    var unitConfig = ALL_ANSWER_KEYS[examType] || ALL_ANSWER_KEYS["exam_wifi"];
    var answerKeys = unitConfig.keys;
    var tabName = TAB_NAMES[examType] || "Unit5_WiFi_ESP32";

    var studentId = params.studentId ? String(params.studentId).trim() : "ไม่ระบุ ID";
    var studentName = params.studentName ? String(params.studentName).trim() : "ไม่ได้ระบุชื่อ";
    var studentRoom = params.studentRoom ? String(params.studentRoom).trim() : "ไม่ได้ระบุห้อง";
    var timestamp = new Date();

    var totalQuestions = 15;
    var score = 0;
    var answersRow = [];

    for (var i = 0; i < totalQuestions; i++) {
      var key = "q_" + i;
      var userAnswer = params[key] || "ไม่ได้ตอบ";
      answersRow.push(userAnswer);
      if (userAnswer && answerKeys[key] && String(userAnswer).trim() === String(answerKeys[key]).trim()) {
        score++;
      }
    }

    var ss = getTargetSpreadsheet();
    var preScore = null;
    var postScore = null;
    var scoreGain = null;

    if (ss) {
      var sheet = ss.getSheetByName(tabName);
      if (!sheet) {
        sheet = ss.insertSheet(tabName);
        createUnitSheetHeaders(sheet);
      } else {
        checkAndMigrateSheetFormat(sheet);
      }

      var lastRow = sheet.getLastRow();
      var foundRowIndex = -1;

      if (lastRow > 1) {
        var idValues = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
        for (var r = 0; r < idValues.length; r++) {
          if (String(idValues[r][0]).trim() === studentId) {
            foundRowIndex = r + 2;
            break;
          }
        }
      }

      if (foundRowIndex > -1) {
        // อัปเดตข้อมูลบนแถวเดิม
        sheet.getRange(foundRowIndex, 1).setValue(timestamp);
        if (studentName && studentName !== "ไม่ได้ระบุชื่อ") {
          sheet.getRange(foundRowIndex, 3).setValue(studentName);
        }
        if (studentRoom && studentRoom !== "ไม่ได้ระบุห้อง") {
          sheet.getRange(foundRowIndex, 4).setValue(studentRoom);
        }

        if (examMode === 'pre') {
          sheet.getRange(foundRowIndex, 5).setValue(score);
          preScore = score;
          sheet.getRange(foundRowIndex, 10, 1, totalQuestions).setValues([answersRow]);
          var postVal = sheet.getRange(foundRowIndex, 6).getValue();
          if (typeof postVal === 'number') {
            postScore = postVal;
            scoreGain = postScore - preScore;
          }
        } else {
          sheet.getRange(foundRowIndex, 6).setValue(score);
          postScore = score;
          sheet.getRange(foundRowIndex, 25, 1, totalQuestions).setValues([answersRow]);
          var preVal = sheet.getRange(foundRowIndex, 5).getValue();
          if (typeof preVal === 'number') {
            preScore = preVal;
            scoreGain = postScore - preScore;
          }
        }

        // อัปเดตสูตรพัฒนาการ
        sheet.getRange(foundRowIndex, 8).setFormula("=IF(AND(ISNUMBER(E" + foundRowIndex + "),ISNUMBER(F" + foundRowIndex + ")), F" + foundRowIndex + "-E" + foundRowIndex + ", \"\")");
        sheet.getRange(foundRowIndex, 9).setFormula("=IF(AND(ISNUMBER(E" + foundRowIndex + "),ISNUMBER(F" + foundRowIndex + ")), IF(G" + foundRowIndex + ">E" + foundRowIndex + ", ROUND((F" + foundRowIndex + "-E" + foundRowIndex + ")/(G" + foundRowIndex + "-E" + foundRowIndex + ")*100, 2), IF(F" + foundRowIndex + ">=G" + foundRowIndex + ", 100, 0)), \"\")");

      } else {
        // เพิ่มแถวใหม่
        var targetRowIndex = lastRow + 1;
        var emptyAnswers = new Array(totalQuestions).fill("");

        var preValToSet = (examMode === 'pre') ? score : "";
        var postValToSet = (examMode === 'post') ? score : "";
        var preAnsToSet = (examMode === 'pre') ? answersRow : emptyAnswers;
        var postAnsToSet = (examMode === 'post') ? answersRow : emptyAnswers;

        var rowData = [
          timestamp,
          studentId,
          studentName,
          studentRoom,
          preValToSet,
          postValToSet,
          totalQuestions,
          "=IF(AND(ISNUMBER(E" + targetRowIndex + "),ISNUMBER(F" + targetRowIndex + ")), F" + targetRowIndex + "-E" + targetRowIndex + ", \"\")",
          "=IF(AND(ISNUMBER(E" + targetRowIndex + "),ISNUMBER(F" + targetRowIndex + ")), IF(G" + targetRowIndex + ">E" + targetRowIndex + ", ROUND((F" + targetRowIndex + "-E" + targetRowIndex + ")/(G" + targetRowIndex + "-E" + targetRowIndex + ")*100, 2), IF(F" + targetRowIndex + ">=G" + targetRowIndex + ", 100, 0)), \"\")"
        ].concat(preAnsToSet).concat(postAnsToSet);

        sheet.appendRow(rowData);

        if (examMode === 'pre') preScore = score;
        if (examMode === 'post') postScore = score;
      }

      ensureTTestTabExists(ss);
    }

    var maxGain = (totalQuestions - preScore);
    var gainPct = (scoreGain !== null && preScore !== null && maxGain > 0) ? Math.round((scoreGain / maxGain) * 100) : ((postScore >= totalQuestions) ? 100 : 0);

    return {
      success: true,
      score: score,
      total: totalQuestions,
      studentName: studentName,
      studentRoom: studentRoom,
      examType: examType,
      examMode: examMode,
      modeLabel: modeLabel,
      preScore: preScore,
      postScore: postScore,
      scoreGain: scoreGain,
      diffScore: scoreGain,
      gainPercent: gainPct,
      tabName: tabName
    };
  } catch (error) {
    return { success: false, message: error.toString() };
  }
}

// 4. บันทึกพฤติกรรมหลุดโฟกัส / ต้องสงสัย
function logSuspiciousBehavior(params) {
  try {
    var ss = getTargetSpreadsheet();
    if (!ss) return { success: false, message: "No Spreadsheet configured" };
    
    var examType = params.examType || "exam_wifi";
    var examMode = (params.examMode === 'post') ? 'หลังเรียน' : 'ก่อนเรียน';
    var tabName = (TAB_NAMES[examType] || examType) + " (" + examMode + ")";
    var logSheet = ss.getSheetByName("Cheat_Logs");
    if (!logSheet) {
      logSheet = ss.insertSheet("Cheat_Logs");
      logSheet.appendRow(["วัน-เวลา", "หน่วยที่สอบ/โหมด", "รหัสประจำตัว", "ห้อง", "ชื่อ-นามสกุล", "พฤติกรรมที่ตรวจพบ", "จำนวนครั้งสะสม"]);
      logSheet.getRange(1, 1, 1, 7).setFontWeight("bold").setBackground("#fee2e2");
    }
    logSheet.appendRow([
      new Date(),
      tabName,
      params.studentId || "ไม่ระบุ",
      params.studentRoom || "ไม่ระบุ",
      params.studentName || "ไม่ระบุ",
      params.actionType || "สลับหน้าจอ/เปิดแอปอื่น",
      params.count || 1
    ]);
    return { success: true };
  } catch (e) {
    return { success: false, error: e.toString() };
  }
}

// =========================================================================
// 5. แท็บสถิติวิจัยในชั้นเรียน: Paired Samples t-test (Dependent t-test)
// =========================================================================
function setupTTestSheet(optionalSs) {
  var ss = optionalSs || getTargetSpreadsheet();
  if (!ss) return;
  
  var sheet = ss.getSheetByName("T_Test_วิจัย");
  if (!sheet) {
    sheet = ss.insertSheet("T_Test_วิจัย");
  } else {
    sheet.clear();
  }
  
  // หัวตารางรายงานวิจัย
  sheet.getRange("A1").setValue("ตารางวิเคราะห์การทดสอบค่าที (Paired Samples t-test) เพื่อเปรียบเทียบผลสัมฤทธิ์ทางการเรียนก่อนเรียนและหลังเรียน");
  sheet.getRange("A1").setFontSize(14).setFontWeight("bold").setFontColor("#1e293b");
  sheet.getRange("A2").setValue("รายวิชา: การประยุกต์ใช้งาน Internet of Things (ESP32 IoT Examination Suite) | งานวิจัยในชั้นเรียน (Classroom Action Research: CAR)");
  sheet.getRange("A2").setFontSize(11).setFontColor("#64748b");
  
  var headers = [
    "หน่วยที่",
    "ชื่อหน่วยการเรียนรู้ (Unit Name)",
    "จำนวนนักเรียน (N)",
    "คะแนนเต็ม",
    "ก่อนเรียน (Mean: X̄_pre)",
    "S.D. ก่อนเรียน",
    "หลังเรียน (Mean: X̄_post)",
    "S.D. หลังเรียน",
    "ผลต่างเฉลี่ย (D̄)",
    "ค่าสถิติ t (t-stat)",
    "df (N-1)",
    "p-value (Sig.)",
    "การแปลผลทางสถิติ (Interpretation)"
  ];
  
  sheet.getRange(4, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(4, 1, 1, headers.length).setFontWeight("bold").setFontColor("#ffffff").setBackground("#1e293b");
  sheet.getRange(4, 5, 1, 2).setBackground("#0284c7"); // สีฟ้า ก่อนเรียน
  sheet.getRange(4, 7, 1, 2).setBackground("#059669"); // สีเขียว หลังเรียน
  sheet.getRange(4, 9, 1, 4).setBackground("#334155"); // สีเทาเข้ม ค่าสถิติ
  sheet.getRange(4, 13).setBackground("#d97706"); // สีส้ม การแปลผล
  
  var units = [
    { id: "Unit 1", tab: "Unit1_IDE_PlatformIO", title: "Arduino IDE & VS Code PlatformIO" },
    { id: "Unit 2", tab: "Unit2_DigitalPin_Sensor", title: "Digital Pin, Switch, Relay & DHT Sensor" },
    { id: "Unit 3", tab: "Unit3_AnalogPin_ADC", title: "Analog Pin, ADC & Sensors" },
    { id: "Unit 4", tab: "Unit4_OLED_LCD_I2C", title: "OLED SSD1306, LCD & I2C Commands" },
    { id: "Unit 5", tab: "Unit5_WiFi_ESP32", title: "การใช้งาน Wi-Fi บน ESP32" },
    { id: "Unit 6", tab: "Unit6_WebServer_LittleFS", title: "ESP32 Web Server, WebSocket & LittleFS" },
    { id: "Unit 7", tab: "Unit7_MQTT_Protocol", title: "หลักการและการใช้งาน MQTT" },
    { id: "IoT System", tab: "Unit_IoT_System", title: "ระบบ Internet of Things (IoT)" }
  ];
  
  var rows = [];
  for (var u = 0; u < units.length; u++) {
    var r = u + 5; // แถว 5 ถึง 12
    var item = units[u];
    var tab = item.tab;
    var pairedFilterE = "FILTER('" + tab + "'!$E$2:$E, ISNUMBER('" + tab + "'!$E$2:$E), ISNUMBER('" + tab + "'!$F$2:$F))";
    var pairedFilterF = "FILTER('" + tab + "'!$F$2:$F, ISNUMBER('" + tab + "'!$E$2:$E), ISNUMBER('" + tab + "'!$F$2:$F))";
    var pairedFilterH = "FILTER('" + tab + "'!$F$2:$F - '" + tab + "'!$E$2:$E, ISNUMBER('" + tab + "'!$E$2:$E), ISNUMBER('" + tab + "'!$F$2:$F))";
    rows.push([
      item.id,
      item.title,
      "=COUNTIFS('" + tab + "'!$E$2:$E, \">=0\", '" + tab + "'!$F$2:$F, \">=0\")",
      15,
      "=IF(C" + r + ">0, ROUND(AVERAGEIFS('" + tab + "'!$E$2:$E, '" + tab + "'!$E$2:$E, \">=0\", '" + tab + "'!$F$2:$F, \">=0\"), 2), 0)",
      "=IF(C" + r + ">1, IFERROR(ROUND(STDEV(" + pairedFilterE + "), 2), 0), 0)",
      "=IF(C" + r + ">0, ROUND(AVERAGEIFS('" + tab + "'!$F$2:$F, '" + tab + "'!$E$2:$E, \">=0\", '" + tab + "'!$F$2:$F, \">=0\"), 2), 0)",
      "=IF(C" + r + ">1, IFERROR(ROUND(STDEV(" + pairedFilterF + "), 2), 0), 0)",
      "=IF(C" + r + ">0, ROUND(G" + r + "-E" + r + ", 2), 0)",
      "=IF(C" + r + ">1, IFERROR(ROUND(I" + r + " / (STDEV(" + pairedFilterH + ") / SQRT(C" + r + ")), 3), 0), 0)",
      "=IF(C" + r + ">1, C" + r + "-1, 0)",
      "=IF(C" + r + ">1, IFERROR(ROUND(T.TEST(" + pairedFilterF + ", " + pairedFilterE + ", 2, 1), 4), IFERROR(ROUND(T.DIST.2T(ABS(J" + r + "), K" + r + "), 4), \"-\")), \"-\")",
      "=IF(C" + r + "<2, \"รอข้อมูลนักเรียนสอบครบทั้งสองครั้ง (N>=2)\", IF(ISNUMBER(L" + r + "), IF(L" + r + "<0.01, \"หลังเรียนสูงกว่าก่อนเรียน อย่างมีนัยสำคัญที่ระดับ .01 (**)\", IF(L" + r + "<0.05, \"หลังเรียนสูงกว่าก่อนเรียน อย่างมีนัยสำคัญที่ระดับ .05 (*)\", \"ผลสัมฤทธิ์ไม่แตกต่างกันอย่างมีนัยสำคัญ\")), \"รอข้อมูล\"))"
    ]);
  }
  
  sheet.getRange(5, 1, rows.length, headers.length).setValues(rows);
  
  // แถวสรุปภาพรวม (แถวที่ 13) — เฉลี่ยเฉพาะหน่วยที่มีนักเรียนสอบครบแล้ว (C > 0)
  var summaryRow = [
    "รวมเฉลี่ย",
    "ภาพรวมทุกหน่วยที่มีผลการสอบ (Unit 1 - 7 + IoT)",
    "=MAX(C5:C12)",
    15,
    "=IFERROR(ROUND(AVERAGEIFS(E5:E12, C5:C12, \">0\"), 2), 0)",
    "=IFERROR(ROUND(AVERAGEIFS(F5:F12, C5:C12, \">0\"), 2), 0)",
    "=IFERROR(ROUND(AVERAGEIFS(G5:G12, C5:C12, \">0\"), 2), 0)",
    "=IFERROR(ROUND(AVERAGEIFS(H5:H12, C5:C12, \">0\"), 2), 0)",
    "=ROUND(G13-E13, 2)",
    "=IF(AND(C13>1, F13>0), ROUND(I13 / (SQRT((F13^2 + H13^2)/2) / SQRT(C13)), 3), 0)",
    "=IF(C13>1, C13-1, 0)",
    "=IF(C13>1, IFERROR(ROUND(T.DIST.2T(ABS(J13), K13), 4), \"-\"), \"-\")",
    "=IF(I13>0, \"ผลสัมฤทธิ์ทางการเรียนหลังเรียนมีพัฒนาการเพิ่มขึ้นในภาพรวม\", \"-\")"
  ];
  sheet.getRange(13, 1, 1, headers.length).setValues([summaryRow]);
  sheet.getRange(13, 1, 1, headers.length).setFontWeight("bold").setBackground("#f1f5f9");
  sheet.getRange(13, 1).setBackground("#cbd5e1");
  
  // คำอธิบายสถิติ
  sheet.getRange("A15").setValue("📌 คำอธิบายสถิติและเกณฑ์การแปลผลสำหรับงานวิจัยในชั้นเรียน (CAR):").setFontWeight("bold").setFontColor("#1e293b");
  sheet.getRange("A16").setValue("1. Paired Samples t-test (Dependent t-test) เป็นการทดสอบเปรียบเทียบคะแนนก่อนเรียนและหลังเรียนของกลุ่มตัวอย่างเดียวกัน").setFontColor("#475569");
  sheet.getRange("A17").setValue("2. ** หมายถึง มีนัยสำคัญทางสถิติที่ระดับ .01 (p < .01 หรือระดับความเชื่อมั่น 99%)").setFontColor("#475569");
  sheet.getRange("A18").setValue("3. * หมายถึง มีนัยสำคัญทางสถิติที่ระดับ .05 (p < .05 หรือระดับความเชื่อมั่น 95%)").setFontColor("#475569");
  sheet.getRange("A19").setValue("4. ช่อง N (จำนวนนักเรียน) จะคำนวณอัตโนมัติเฉพาะนักเรียนที่ส่งข้อสอบครบทั้ง Pre-test และ Post-test ในหน่วยนั้นๆ").setFontColor("#475569");
  sheet.getRange("A20").setValue("5. ค่าสถิติ t และ p-value จะคำนวณอัตโนมัติแบบ Real-time เมื่อมีนักเรียนทำข้อสอบครบ 2 คนขึ้นไป").setFontColor("#475569");
  
  sheet.setFrozenRows(4);
}

function ensureTTestTabExists(ss) {
  if (!ss) return;
  var sheet = ss.getSheetByName("T_Test_วิจัย");
  if (!sheet) {
    setupTTestSheet(ss);
  }
}

// ปรับปรุงทุกชีตให้เป็นโครงสร้างใหม่และสร้างแท็บ t-test
function migrateAndFormatAllUnitSheets() {
  var ss = getTargetSpreadsheet();
  if (!ss) return;
  for (var key in TAB_NAMES) {
    if (key === "cheatLogs") continue; // ห้ามแปลงแท็บ Cheat_Logs
    var tabName = TAB_NAMES[key];
    var sheet = ss.getSheetByName(tabName);
    if (sheet) {
      checkAndMigrateSheetFormat(sheet);
    }
  }
  setupTTestSheet(ss);
}

// เปลี่ยนชื่อแท็บเดิมและจัดเรียงลำดับแท็บตามโมดูลใหม่ (Unit1-Unit7 + IoT System) โดยไม่ลบข้อมูลคะแนนเดิม
function renameAndReorderTabsToNewModules() {
  var ss = getTargetSpreadsheet();
  if (!ss) return;

  var renameMap = [
    { oldName: "Unit5_IDE_PlatformIO", newName: "Unit1_IDE_PlatformIO" },
    { oldName: "Unit3_DigitalPin_Sensor", newName: "Unit2_DigitalPin_Sensor" },
    { oldName: "Unit4_AnalogPin_ADC", newName: "Unit3_AnalogPin_ADC" },
    { oldName: "Unit6_OLED_LCD_I2C", newName: "Unit4_OLED_LCD_I2C" },
    { oldName: "Unit1_WiFi_ESP32", newName: "Unit5_WiFi_ESP32" },
    { oldName: "Unit7_WebServer_LittleFS", newName: "Unit6_WebServer_LittleFS" },
    { oldName: "Unit8_MQTT_Protocol", newName: "Unit7_MQTT_Protocol" },
    { oldName: "Unit2_WebSocket_ESP32", newName: "Archive_WebSocket_Old" }
  ];

  var renamedList = [];
  for (var i = 0; i < renameMap.length; i++) {
    var item = renameMap[i];
    var oldSheet = ss.getSheetByName(item.oldName);
    var newSheet = ss.getSheetByName(item.newName);
    if (oldSheet && !newSheet) {
      oldSheet.setName(item.newName);
      renamedList.push(item.oldName + " ➜ " + item.newName);
    }
  }

  // สร้างแท็บที่ยังขาด (เช่น Unit_IoT_System) โดยไม่แตะข้อมูลเดิม
  for (var key in TAB_NAMES) {
    var tName = TAB_NAMES[key];
    if (!ss.getSheetByName(tName)) {
      var created = ss.insertSheet(tName);
      if (key === "cheatLogs") {
        created.appendRow(["วัน-เวลา", "หน่วยที่สอบ/โหมด", "รหัสประจำตัว", "ห้อง", "ชื่อ-นามสกุล", "พฤติกรรมที่ตรวจพบ", "จำนวนครั้งสะสม"]);
        created.getRange(1, 1, 1, 7).setFontWeight("bold").setBackground("#fee2e2");
      } else {
        createUnitSheetHeaders(created);
      }
    }
  }

  // อัปเดตแท็บ T_Test_วิจัย ให้ชี้สูตรไปยังชื่อแท็บใหม่
  setupTTestSheet(ss);

  // จัดเรียงลำดับแท็บด้านล่างให้เรียบร้อยจากซ้ายไปขวา
  var desiredOrder = [
    "Unit1_IDE_PlatformIO",
    "Unit2_DigitalPin_Sensor",
    "Unit3_AnalogPin_ADC",
    "Unit4_OLED_LCD_I2C",
    "Unit5_WiFi_ESP32",
    "Unit6_WebServer_LittleFS",
    "Unit7_MQTT_Protocol",
    "Unit_IoT_System",
    "T_Test_วิจัย",
    "Cheat_Logs",
    "Archive_WebSocket_Old"
  ];

  var pos = 1;
  for (var j = 0; j < desiredOrder.length; j++) {
    var s = ss.getSheetByName(desiredOrder[j]);
    if (s) {
      ss.setActiveSheet(s);
      ss.moveActiveSheet(pos);
      pos++;
    }
  }

  try {
    var msg = "✅ เปลี่ยนชื่อและจัดเรียงแท็บตามโมดูลใหม่ (Unit1 - Unit7) เรียบร้อยแล้ว!\n"
            + "ข้อมูลคะแนนเดิมทุกแถวอยู่ครบ 100%\n\n"
            + (renamedList.length > 0 ? "รายการที่เปลี่ยนชื่อ:\n- " + renamedList.join("\n- ") : "ชื่อแท็บทั้งหมดเป็นเวอร์ชันใหม่อยู่แล้ว (จัดเรียงลำดับและรีเฟรชสูตร t-test ให้แล้ว)");
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {
    Logger.log("Rename & reorder complete: " + renamedList.join(", "));
  }
}

// 1-Click All Setup
function setupAllResearchTools() {
  migrateAndFormatAllUnitSheets();
}

// =========================================================================
// 6. เมนูคำสั่งใน Google Sheets
// =========================================================================
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('🎯 ระบบวิจัยในชั้นเรียน (CAR)')
      .addItem('🔍 ตรวจสอบการเชื่อมต่อและสิทธิ์เข้าถึง Sheet', 'checkConnectionAndPermissions')
      .addItem('🏷️ เปลี่ยนชื่อ & เรียงแท็บตามโมดูลใหม่ (Unit1-Unit7)', 'renameAndReorderTabsToNewModules')
      .addSeparator()
      .addItem('1. ปรับโครงสร้างชีตแยก Pre/Post & รวมแถวนักเรียนทุกหน่วย', 'migrateAndFormatAllUnitSheets')
      .addItem('2. สร้าง / รีเฟรชแท็บ t-test (Paired t-test)', 'setupTTestSheet')
      .addSeparator()
      .addItem('🔄 จัดการระบบทั้งหมด (1-Click Setup)', 'setupAllResearchTools')
      .addToUi();
  } catch (e) {}
}

// =========================================================================
// 7. รองรับการรับข้อมูลผ่าน HTTP POST (สำหรับส่งจาก Netlify / Cloud หรือเว็บภายนอก)
// =========================================================================
function doPost(e) {
  try {
    var contents = e.postData ? e.postData.contents : "";
    var data = contents ? JSON.parse(contents) : {};

    // ตรวจสอบการเชื่อมต่อและสิทธิ์เข้าถึงชีต
    if (data.action === "checkConnection" || data.action === "testConnection") {
      var checkResult = checkConnectionAndPermissions();
      return ContentService.createTextOutput(JSON.stringify(checkResult))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (data.action === "checkStudent") {
      var check = checkStudentSubmitted(data.studentId, data.examType, data.examMode);
      return ContentService.createTextOutput(JSON.stringify(check))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (data.action === "logBehavior") {
      var logResult = logSuspiciousBehavior(data);
      return ContentService.createTextOutput(JSON.stringify(logResult))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var result = processQuiz(data);
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// =========================================================================
// 8. รองรับการเปิดหน้าเว็บ หรือตรวจเช็คสถานะการเชื่อมต่อผ่าน Apps Script Web App
// =========================================================================
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "";
  var format = (e && e.parameter && e.parameter.format) ? e.parameter.format : "";

  // รันการตรวจสอบการเชื่อมต่อและสิทธิ์
  var checkResult = checkConnectionAndPermissions();

  if (format === "json" || action === "check" || action === "ping" || action === "test") {
    return ContentService.createTextOutput(JSON.stringify(checkResult))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // แสดงหน้า HTML Diagnostic Status Page สำหรับเปิดดูบนบราวเซอร์
  var statusColor = checkResult.success ? "#10b981" : "#ef4444";
  var statusText = checkResult.success ? "🟢 เชื่อมต่อและได้รับอนุญาตสมบูรณ์ (ONLINE & AUTHORIZED)" : "🔴 เกิดข้อผิดพลาดในการเชื่อมต่อ (ERROR)";

  var html = "<!DOCTYPE html><html lang='th'><head><meta charset='utf-8'>"
    + "<title>สถานะระบบ Master Backend - IoT Examination</title>"
    + "<meta name='viewport' content='width=device-width, initial-scale=1.0'>"
    + "<style>"
    + "body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; background: #0f172a; color: #e2e8f0; line-height: 1.6; margin: 0; }"
    + ".card { background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 28px; max-width: 720px; margin: 30px auto; box-shadow: 0 10px 30px rgba(0,0,0,0.4); }"
    + "h1 { margin-top: 0; font-size: 1.4rem; color: #f8fafc; display: flex; align-items: center; gap: 10px; }"
    + ".badge { display: inline-block; background: " + (checkResult.success ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)") + "; color: " + statusColor + "; border: 1px solid " + statusColor + "; padding: 6px 14px; border-radius: 20px; font-weight: bold; font-size: 0.9rem; margin-bottom: 20px; }"
    + "table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 0.92rem; }"
    + "th, td { padding: 10px 12px; border-bottom: 1px solid #334155; text-align: left; }"
    + "th { background: #0f172a; color: #94a3b8; font-weight: 600; }"
    + "code { background: #090d16; padding: 2px 6px; border-radius: 4px; color: #38bdf8; font-size: 0.88rem; }"
    + ".btn { display: inline-block; background: #0284c7; color: white; padding: 8px 16px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 0.9rem; margin-top: 10px; }"
    + "</style></head><body>"
    + "<div class='card'>"
    + "<h1>⚡ สถานะ Master Backend - ESP32 IoT Exam</h1>"
    + "<div class='badge'>" + statusText + "</div>"
    + "<p>📊 <strong>Google Sheet:</strong> " + (checkResult.spreadsheetName || "-") + "</p>"
    + "<p>🆔 <strong>Spreadsheet ID:</strong> <code>" + checkResult.spreadsheetId + "</code></p>"
    + "<p>💬 <strong>ผลการตรวจสอบ:</strong> " + checkResult.message + "</p>"
    + (checkResult.spreadsheetUrl ? "<p><a href='" + checkResult.spreadsheetUrl + "' target='_blank' class='btn'>↗️ เปิดดู Google Sheet</a></p>" : "")
    + "<h3 style='margin-top:24px; color:#f1f5f9;'>📑 สถานะแท็บใน Sheet (" + checkResult.readyCount + "/" + checkResult.totalRequiredTabs + " แท็บ)</h3>"
    + "<table><tr><th>ชื่อแท็บ</th><th>สถานะ</th></tr>";

  for (var tab in checkResult.tabsStatus) {
    html += "<tr><td><strong>" + tab + "</strong></td><td style='color:#34d399;'>✔ " + checkResult.tabsStatus[tab] + "</td></tr>";
  }

  html += "</table>"
    + "<p style='margin-top:20px;font-size:0.85rem;color:#94a3b8;'>💡 สำหรับทดสอบผ่าน API แบบ JSON ให้ส่งคำขอ GET มาที่ URL นี้พร้อมพารามิเตอร์ <code>?format=json</code></p>"
    + "</div></body></html>";

  return HtmlService.createHtmlOutput(html)
      .setTitle("สถานะการเชื่อมต่อ: Master Backend IoT")
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag("viewport", "width=device-width, initial-scale=1.0");
}
