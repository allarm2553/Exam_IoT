/**
 * config.js - การตั้งค่าระบบแบบทดสอบกลาง (Global Exam Configuration)
 * รายวิชา: การประยุกต์ใช้งาน Internet of Things (ESP32 IoT Examination Suite)
 * กำหนด Google Sheet และการเชื่อมต่อทุกหน่วยแบบรวมศูนย์
 */
window.EXAM_CONFIG = {
    // 🔗 Google Sheet กลางที่ทุกแบบทดสอบจะส่งคะแนนไปรวมกัน (แยกตามแท็บของแต่ละหน่วย)
    googleSheetUrl: "https://docs.google.com/spreadsheets/d/1sZSBl5eu_7g8EsL7Qh3k1Uokpe4KYkgw9RE23jnq-hY/edit",
    googleSheetId: "1sZSBl5eu_7g8EsL7Qh3k1Uokpe4KYkgw9RE23jnq-hY",

    // 🚀 Google Apps Script Web App URL (ได้จากการ Deploy Web App บน Google Sheet ดังกล่าว)
    // สำหรับให้นักเรียนที่ทำแบบทดสอบบน Netlify / Cloud สามารถส่งคะแนนเข้า Google Sheet ได้โดยตรง
    gasWebAppUrl: "https://script.google.com/macros/s/AKfycbwQ7mPb4rS0zDnvBSkCBwulnSpeuV9k_CT6vCbm3bg9vXxwYi43gFvWM-Fi4NpHaFto/exec",

    // 📑 รายชื่อแท็บแยกของแต่ละหน่วยที่จะถูกสร้างขึ้นใน Google Sheet เดียวกัน
    sheetTabs: {
        "exam_wifi": "Unit1_WiFi_ESP32",
        "exam_websocket": "Unit2_WebSocket_ESP32",
        "exam_digitalpin_digitalsensor": "Unit3_DigitalPin_Sensor",
        "exam_analogpin_analogsensor": "Unit4_AnalogPin_ADC",
        "Install_Setting": "Unit5_IDE_PlatformIO",
        "exam_display": "Unit6_OLED_LCD_I2C",
        "exam_webserver": "Unit7_WebServer_LittleFS",
        "exam_mqtt": "Unit8_MQTT_Protocol",
        "exam_iot_system": "Unit_IoT_System",
        "cheatLogs": "Cheat_Logs"
    },

    // 🔒 รหัสผ่านสำหรับเข้าสู่ส่วนของครูผู้สอน
    teacherPin: "1234"
};

// ซิงค์การตั้งค่าล่าสุดจาก localStorage (หากครูผู้สอนมีการแก้ไขที่หน้า Dashboard)
(function syncConfigWithLocalStorage() {
    if (typeof localStorage === 'undefined') return;
    
    var savedSheetUrl = localStorage.getItem('teacher_global_sheet_url');
    var savedSheetId = localStorage.getItem('teacher_global_sheet_id');
    var savedGasUrl = localStorage.getItem('gas_webapp_url');

    if (savedSheetUrl) window.EXAM_CONFIG.googleSheetUrl = savedSheetUrl;
    if (savedSheetId) window.EXAM_CONFIG.googleSheetId = savedSheetId;
    if (savedGasUrl) window.EXAM_CONFIG.gasWebAppUrl = savedGasUrl;
})();
