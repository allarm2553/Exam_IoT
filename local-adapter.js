/**
 * local-adapter.js - Universal Bridge & Polyfill for google.script.run
 * รายวิชา: การประยุกต์ใช้งาน Internet of Things (ESP32 IoT Examination Suite)
 * - รองรับทั้ง Offline Local Node.js Server (Port 8888 / LAN IP)
 * - รองรับ Online Cloud / Netlify โดยเชื่อมต่อตรงกับ Google Apps Script Web App
 * - มีระบบตรวจคำตอบจริงแบบ Real Scoring Engine (ALL_ANSWER_KEYS) ฝังในตัว
 */
(function() {
    // If native google.script.run is provided by Google Apps Script runtime, do not override
    if (typeof window.google !== 'undefined' && window.google.script && window.google.script.run) {
        return;
    }

    // เฉลยข้อสอบทั้ง 8 หน่วยสำหรับการตรวจคำตอบจริง (Real Scoring Engine)
    var ALL_ANSWER_KEYS = {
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
                "q_3": "WebSocket",
                "q_4": "ESPAsyncWebServer",
                "q_5": "ช่วยให้โค้ดสะอาด เป็นระเบียบ และจัดการทรัพยากรเว็บได้ง่ายขึ้น",
                "q_6": "data",
                "q_7": "เริ่มต้นส่งคำขอผ่าน HTTP Request เพื่อยกระดับการเชื่อมต่อเป็น WebSocket",
                "q_8": "Server-Sent Events (SSE)",
                "q_9": "กระจายการเขียนข้อมูลเพื่อยืดอายุการใช้งานของ Flash Memory",
                "q_10": "LittleFS.exists()",
                "q_11": "JSON หรือ URL-encoded",
                "q_12": "การเลือกใช้อุปกรณ์ที่มี Optical Isolation (Optocoupler) เพื่อแยกวงจรกำลังไฟสูงออกจากไมโครคอนโทรลเลอร์",
                "q_13": "LittleFS Filesystem Uploader Plugin (.vsix)",
                "q_14": "วงจรจะเปิด (ตัดกระแสไฟ) ในสถานะปกติ และจะต่อวงจรเมื่อมีสัญญาณสั่งงาน"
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

    // ระบุคีย์ข้อสอบปัจจุบันจาก Path หรือตัวแปร Global
    var path = window.location.pathname.toLowerCase();
    var examType = 'exam_wifi';
    if (typeof window.CURRENT_EXAM_KEY !== 'undefined' && window.CURRENT_EXAM_KEY) {
        examType = window.CURRENT_EXAM_KEY;
    } else if (path.indexOf('webserver') !== -1 || path.indexOf('littlefs') !== -1) {
        examType = 'exam_webserver';
    } else if (path.indexOf('websocket') !== -1) {
        examType = 'exam_websocket';
    } else if (path.indexOf('wifi') !== -1) {
        examType = 'exam_wifi';
    } else if (path.indexOf('digital') !== -1) {
        examType = 'exam_digitalpin_digitalsensor';
    } else if (path.indexOf('analog') !== -1) {
        examType = 'exam_analogpin_analogsensor';
    } else if (path.indexOf('install') !== -1 || path.indexOf('setting') !== -1) {
        examType = 'Install_Setting';
    } else if (path.indexOf('display') !== -1 || path.indexOf('oled') !== -1 || path.indexOf('lcd') !== -1) {
        examType = 'exam_display';
    } else if (path.indexOf('mqtt') !== -1) {
        examType = 'exam_mqtt';
    } else if (path.indexOf('iot_system') !== -1 || path.indexOf('iot-system') !== -1) {
        examType = 'exam_iot_system';
    }

    // ระบุโหมดการสอบ (?mode=pre หรือ ?mode=post)
    var urlParams = new URLSearchParams(window.location.search);
    var examMode = (urlParams.get('mode') === 'post') ? 'post' : 'pre';
    window.CURRENT_EXAM_MODE = examMode;

    // โหลดการตั้งค่าล่าสุดจาก Local Server API เพื่อให้ทุกเครื่องในวง LAN ได้รับ Web App URL เดียวกันเสมอ
    try {
        fetch('/api/settings')
            .then(function(res) { return res.json(); })
            .then(function(settings) {
                if (settings && settings.gasWebAppUrl) {
                    window.EXAM_CONFIG = window.EXAM_CONFIG || {};
                    window.EXAM_CONFIG.gasWebAppUrl = settings.gasWebAppUrl;
                }
            })
            .catch(function() {});
    } catch(e) {}

    function getGasWebAppUrl() {
        var fromStorage = localStorage.getItem('gas_webapp_url');
        if (fromStorage && fromStorage.trim() !== '') return fromStorage.trim();
        if (window.EXAM_CONFIG && window.EXAM_CONFIG.gasWebAppUrl) return window.EXAM_CONFIG.gasWebAppUrl.trim();
        return '';
    }

    function calculateRealScore(payload, exType) {
        var unitConfig = ALL_ANSWER_KEYS[exType] || ALL_ANSWER_KEYS['exam_wifi'];
        var keys = (unitConfig && unitConfig.keys) ? unitConfig.keys : {};
        var score = 0;
        for (var i = 0; i < 15; i++) {
            var k = 'q_' + i;
            if (payload[k] && String(payload[k]).trim() === String(keys[k]).trim()) {
                score++;
            }
        }
        return score;
    }

    function LocalScriptRunner() {
        this._successHandler = function() {};
        this._failureHandler = function(err) { console.error("ScriptRunner Error:", err); };
    }

    LocalScriptRunner.prototype.withSuccessHandler = function(handler) {
        this._successHandler = handler;
        return this;
    };

    LocalScriptRunner.prototype.withFailureHandler = function(handler) {
        this._failureHandler = handler;
        return this;
    };

    LocalScriptRunner.prototype.checkStudentSubmitted = function(studentId, modeParam) {
        var self = this;
        var mode = (modeParam || examMode || 'pre').toLowerCase() === 'post' ? 'post' : 'pre';
        var bypass = sessionStorage.getItem('teacher_bypass_pre') === 'true';
        var gasUrl = getGasWebAppUrl();

        // 1. ถ้ามี Google Apps Script Web App URL ให้ส่งตรวจสอบกับ Google Sheet โดยตรง
        if (gasUrl) {
            fetch(gasUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ action: 'checkStudent', studentId: studentId, examType: examType, examMode: mode })
            })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                if (data && mode === 'pre') {
                    data.hasPre = true;
                }
                self._successHandler(data);
            })
            .catch(function(err) {
                console.warn("GAS checkStudent failed, trying local fallback:", err);
                self._fallbackLocalCheck(studentId, mode, bypass);
            });
            return;
        }

        // 2. ถ้าไม่มี GAS URL ให้ตรวจสอบผ่าน Local Server API
        self._fallbackLocalCheck(studentId, mode, bypass);
    };

    LocalScriptRunner.prototype._fallbackLocalCheck = function(studentId, mode, bypass) {
        var self = this;
        fetch('/api/check-student', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId: studentId, examType: examType, examMode: mode, bypassPreCheck: bypass })
        })
        .then(function(res) {
            if (!res.ok) throw new Error('HTTP error ' + res.status);
            return res.json();
        })
        .then(function(data) { self._successHandler(data); })
        .catch(function(err) {
            // โหมด Offline Standalone (ตรวจสอบแยกตามรหัสนักเรียน เพื่อไม่ให้ล็อกรหัสอื่นที่ยังไม่ได้สอบ)
            var cleanId = String(studentId || '').trim();
            var storageKey = 'exam_submitted_' + examType + '_' + mode + (cleanId ? '_' + cleanId : '');
            var isSubmitted = cleanId ? (localStorage.getItem(storageKey) === 'true') : false;
            var preKey = 'exam_submitted_' + examType + '_pre' + (cleanId ? '_' + cleanId : '');
            var hasPre = mode !== 'post' || bypass || (cleanId ? (localStorage.getItem(preKey) === 'true' || localStorage.getItem('exam_prescore_' + examType + '_' + cleanId) !== null) : true);
            self._successHandler({
                submitted: isSubmitted,
                hasPre: hasPre,
                message: isSubmitted ? 'รหัสประจำตัวนี้เคยส่งแบบทดสอบรอบนี้ไปแล้ว (ไม่อนุญาตให้ส่งซ้ำ)' : (!hasPre ? '⚠️ ยังไม่ได้ทำรอบก่อนเรียน' : '')
            });
        });
    };

    LocalScriptRunner.prototype.processQuiz = function(params) {
        var self = this;
        var mode = (params.examMode || examMode || 'pre').toLowerCase() === 'post' ? 'post' : 'pre';
        var bypass = sessionStorage.getItem('teacher_bypass_pre') === 'true';
        var gasUrl = getGasWebAppUrl();

        // คำนวณคะแนนจริง client-side เพื่อความแม่นยำ 100% ในทุกสถานการณ์
        var calculatedScore = calculateRealScore(params, examType);

        var payload = Object.assign({}, params, {
            examType: examType,
            examMode: mode,
            bypassPreCheck: bypass,
            calculatedScore: calculatedScore
        });

        var cleanId = String(payload.studentId || params.studentId || '').trim();

        // 1. ถ้ามี Google Apps Script Web App URL ให้ส่งเข้า Google Sheet โดยตรง
        if (gasUrl) {
            var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
            var timeoutId = controller ? setTimeout(function() { controller.abort(); }, 9000) : null;

            fetch(gasUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload),
                signal: controller ? controller.signal : undefined
            })
            .then(function(res) {
                if (timeoutId) clearTimeout(timeoutId);
                return res.json();
            })
            .then(function(data) {
                // บันทึกสถานะลงเครื่อง (แยกตามรหัสนักเรียน)
                if (cleanId) {
                    localStorage.setItem('exam_submitted_' + examType + '_' + mode + '_' + cleanId, 'true');
                    if (mode === 'pre') {
                        localStorage.setItem('exam_prescore_' + examType + '_' + cleanId, calculatedScore);
                    }
                }
                localStorage.setItem('exam_submitted_' + examType + '_' + mode, 'true');
                if (mode === 'pre') {
                    localStorage.setItem('exam_prescore_' + examType, calculatedScore);
                }
                if (data) {
                    if (data.score === undefined || data.score === null) data.score = calculatedScore;
                    if (data.diffScore === undefined && data.scoreGain !== undefined) data.diffScore = data.scoreGain;
                    if (data.scoreGain === undefined && data.diffScore !== undefined) data.scoreGain = data.diffScore;
                    if (data.gainPercent === undefined && data.diffScore !== undefined && data.preScore !== null && (15 - data.preScore) > 0) {
                        data.gainPercent = Math.round((data.diffScore / (15 - data.preScore)) * 100);
                    }
                }
                // ซิงค์บันทึกสำรองลง Local Server หากทำงานบนเครือข่ายภายใน
                try {
                    fetch('/api/process-quiz', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    }).catch(function() {});
                } catch(e) {}
                self._successHandler(data);
            })
            .catch(function(err) {
                if (timeoutId) clearTimeout(timeoutId);
                console.warn("GAS processQuiz failed or timed out (fallback to reliable local scoring):", err);
                self._fallbackLocalProcess(payload, calculatedScore, mode);
            });
            return;
        }

        // 2. ส่งเข้า Local Server API
        self._fallbackLocalProcess(payload, calculatedScore, mode);
    };

    LocalScriptRunner.prototype._fallbackLocalProcess = function(payload, calculatedScore, mode) {
        var self = this;
        var cleanId = String(payload.studentId || '').trim();

        fetch('/api/process-quiz', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(function(res) {
            if (!res.ok) throw new Error('HTTP error ' + res.status);
            return res.json();
        })
        .then(function(data) {
            if (cleanId) {
                localStorage.setItem('exam_submitted_' + examType + '_' + mode + '_' + cleanId, 'true');
                if (mode === 'pre') {
                    localStorage.setItem('exam_prescore_' + examType + '_' + cleanId, calculatedScore);
                }
            }
            localStorage.setItem('exam_submitted_' + examType + '_' + mode, 'true');
            if (mode === 'pre') {
                localStorage.setItem('exam_prescore_' + examType, calculatedScore);
            }
            if (data) {
                if (data.score === undefined || data.score === null) data.score = calculatedScore;
                if (data.diffScore === undefined && data.scoreGain !== undefined) data.diffScore = data.scoreGain;
                if (data.scoreGain === undefined && data.diffScore !== undefined) data.scoreGain = data.diffScore;
                if (data.gainPercent === undefined && data.diffScore !== undefined && data.preScore !== null && (15 - data.preScore) > 0) {
                    data.gainPercent = Math.round((data.diffScore / (15 - data.preScore)) * 100);
                }
            }
            self._successHandler(data);
        })
        .catch(function(err) {
            // Fallback สิ้นสุด: ทำงานออฟไลน์แบบสมบูรณ์พร้อมคะแนนจริง
            console.warn("Server API not reached (Offline/Static Mode). Using accurate real scoring engine:", err);
            
            if (cleanId) {
                localStorage.setItem('exam_submitted_' + examType + '_' + mode + '_' + cleanId, 'true');
            }
            localStorage.setItem('exam_submitted_' + examType + '_' + mode, 'true');
            var preScore = null;
            var postScore = null;
            var scoreGain = null;
            var gainPercent = null;

            if (mode === 'pre') {
                preScore = calculatedScore;
                if (cleanId) localStorage.setItem('exam_prescore_' + examType + '_' + cleanId, calculatedScore);
                localStorage.setItem('exam_prescore_' + examType, calculatedScore);
            } else {
                postScore = calculatedScore;
                var savedPre = (cleanId ? localStorage.getItem('exam_prescore_' + examType + '_' + cleanId) : null) || localStorage.getItem('exam_prescore_' + examType);
                if (savedPre !== null && !isNaN(parseInt(savedPre, 10))) {
                    preScore = parseInt(savedPre, 10);
                    scoreGain = postScore - preScore;
                    var maxGain = 15 - preScore;
                    if (maxGain > 0) {
                        gainPercent = Math.round((scoreGain / maxGain) * 100);
                    } else {
                        gainPercent = postScore >= 15 ? 100 : 0;
                    }
                }
            }

            self._successHandler({
                success: true,
                score: calculatedScore,
                total: 15,
                studentName: payload.studentName || 'ผู้สอบ',
                studentRoom: payload.studentRoom || '',
                examType: examType,
                examMode: mode,
                modeLabel: mode === 'post' ? 'หลังเรียน (Post-test)' : 'ก่อนเรียน (Pre-test)',
                preScore: preScore,
                postScore: postScore,
                scoreGain: scoreGain,
                diffScore: scoreGain,
                gainPercent: gainPercent
            });
        });
    };

    LocalScriptRunner.prototype.logBehavior = function(studentId, studentName, studentRoom, actionType, count) {
        var self = this;
        var gasUrl = getGasWebAppUrl();
        var logPayload = {
            action: 'logBehavior',
            studentId: studentId,
            studentName: studentName,
            studentRoom: studentRoom,
            actionType: actionType,
            count: count,
            examType: examType,
            examMode: examMode
        };

        if (gasUrl) {
            fetch(gasUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(logPayload)
            }).catch(function() {});
        }

        fetch('/api/log-behavior', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(logPayload)
        })
        .then(function(res) { return res.json(); })
        .then(function(data) { self._successHandler(data); })
        .catch(function(err) { self._failureHandler(err); });
    };

    window.google = {
        script: {
            get run() {
                return new LocalScriptRunner();
            }
        }
    };

    // ฟังก์ชันช่วยคัดลอกลิงก์ข้อสอบชุดนี้สำหรับผู้เรียนจากในหน้าข้อสอบ
    function copyStudentExamLinkFromPage(btn) {
        function doCopy(text) {
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(function() {
                    notify(text);
                }).catch(function() {
                    fallback(text);
                });
            } else {
                fallback(text);
            }
        }
        function fallback(text) {
            var ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.left = "-9999px";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            notify(text);
        }
        function notify(text) {
            if (btn) {
                var oldText = btn.innerHTML;
                btn.innerHTML = '<span>✅ คัดลอกแล้ว!</span>';
                btn.style.background = '#059669';
                setTimeout(function() {
                    btn.innerHTML = oldText;
                    btn.style.background = '#0284c7';
                }, 2200);
            }
            alert("📋 คัดลอกลิงก์สำหรับผู้เรียนเรียบร้อยแล้ว:\n" + text);
        }

        fetch('/api/server-info').then(function(res) {
            return res.json();
        }).then(function(info) {
            var url = window.location.href;
            if (info && info.primaryIp && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
                var port = window.location.port ? ':' + window.location.port : '';
                url = window.location.protocol + '//' + info.primaryIp + port + window.location.pathname;
            }
            doCopy(url);
        }).catch(function() {
            doCopy(window.location.href);
        });
    }

    window.copyStudentExamLinkFromPage = copyStudentExamLinkFromPage;

    function injectCopyButton() {
        var teacherBtn = document.querySelector('button[onclick*="toggleTeacherPanel"]');
        if (teacherBtn && teacherBtn.parentNode && !document.getElementById('btnCopyExamPageLink')) {
            var btn = document.createElement('button');
            btn.id = 'btnCopyExamPageLink';
            btn.type = 'button';
            btn.style.cssText = 'background: #0284c7; color: #ffffff; border: 1px solid #38bdf8; padding: 5px 12px; border-radius: 6px; font-size: 0.85em; font-weight: bold; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; font-family: inherit; margin-right: 6px; transition: background 0.2s;';
            btn.innerHTML = '<span>📋 คัดลอกลิงก์ให้นักเรียน</span>';
            btn.onclick = function() {
                copyStudentExamLinkFromPage(btn);
            };
            teacherBtn.parentNode.insertBefore(btn, teacherBtn);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectCopyButton);
    } else {
        injectCopyButton();
    }

    console.log("⚡ [Local Adapter] Active with Real Scoring Engine & GAS Cloud Bridge (" + examType + ")");
})();
