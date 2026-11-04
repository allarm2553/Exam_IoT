// ==========================================
// แบบทดสอบเรื่อง ระบบ Internet of Things (IoT)
// Backend Google Apps Script (Code.gs)
// ==========================================

// 1. ฟังก์ชันเปิดหน้าเว็บข้อสอบเข้าคู่กับ Index.html
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
      .setTitle('แบบทดสอบ: ระบบ Internet of Things (IoT)')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
}

// ⚠️ เปลี่ยน ID ของ Google Sheets ของคุณตรงนี้ (คัดลอกมาจาก URL ของแผ่นงาน)
const SPREADSHEET_ID = "ใส่_ID_ของ_GOOGLE_SHEETS_ตรงนี้"; 

// 2. ฟังก์ชันตรวจสอบว่ารหัสนักเรียนเคยส่งข้อสอบแล้วหรือไม่ (เช็คแยกตามรอบ Pre-Test / Post-Test)
function checkStudentSubmitted(studentId, examMode) {
  try {
    if (!studentId || String(studentId).trim() === "") {
      return { submitted: false, hasPre: true };
    }
    var cleanId = String(studentId).trim();
    var mode = (examMode || "pre").toLowerCase() === "post" ? "post" : "pre";
    var modeLabel = mode === "pre" ? "ก่อนเรียน (Pre-Test)" : "หลังเรียน (Post-Test)";

    if (SPREADSHEET_ID && SPREADSHEET_ID !== "ใส่_ID_ของ_GOOGLE_SHEETS_ตรงนี้") {
      var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      var responseSheet = ss.getSheetByName("Responses");
      if (responseSheet) {
        var lastRow = responseSheet.getLastRow();
        if (lastRow > 1) {
          var data = responseSheet.getRange(2, 1, lastRow - 1, 6).getValues();
          var isSubmitted = false;
          var hasPre = false;
          for (var i = 0; i < data.length; i++) {
            var rowId = String(data[i][1]).trim();
            if (rowId === cleanId) {
              var rowMode = String(data[i][4]).trim();
              if (rowMode.indexOf(mode === "pre" ? "Pre" : "Post") !== -1) {
                isSubmitted = true;
              }
              if (rowMode.indexOf("Pre") !== -1) {
                hasPre = true;
              }
            }
          }
          if (isSubmitted) {
            return {
              submitted: true,
              hasPre: hasPre,
              message: "รหัสประจำตัว " + cleanId + " เคยส่งแบบทดสอบรอบ" + modeLabel + "ไปแล้ว"
            };
          }
          return {
            submitted: false,
            hasPre: mode === "pre" ? true : hasPre,
            message: (!hasPre && mode === "post") ? "⚠️ ยังไม่พบประวัติการทำแบบทดสอบรอบก่อนเรียน" : ""
          };
        }
      }
    }
    return { submitted: false, hasPre: true };
  } catch (e) {
    return { submitted: false, hasPre: true, error: e.toString() };
  }
}

// 3. ฟังก์ชันประมวลผลคำตอบและบันทึกคะแนน (รองรับ Pre-Test และ Post-Test)
function processQuiz(params) {
  try {
    var studentId = String(params.studentId || "").trim();
    var studentName = params.studentName || "ไม่ได้ระบุชื่อ";
    var studentRoom = params.studentRoom || "ไม่ได้ระบุห้อง";
    var examMode = (params.examMode || "pre").toLowerCase() === "post" ? "post" : "pre";
    var modeLabel = examMode === "pre" ? "ก่อนเรียน (Pre-Test)" : "หลังเรียน (Post-Test)";
    var timestamp = new Date();
    
    if (!studentId) {
      return { success: false, message: "กรุณาระบุรหัสประจำตัวผู้เข้าสอบ" };
    }

    // ตรวจสอบการส่งซ้ำในรอบปัจจุบัน
    var checkResult = checkStudentSubmitted(studentId, examMode);
    if (checkResult.submitted) {
      return {
        success: false,
        alreadySubmitted: true,
        message: checkResult.message
      };
    }

    // ==========================================
    // 🔑 เฉลยคำตอบ 15 ข้อ: ระบบ Internet of Things (IoT)
    // ==========================================
    var answerKeys = {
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
    };

    var score = 0;
    var totalQuestions = 15;
    var answersRow = [];

    for (var i = 0; i < totalQuestions; i++) {
      var key = "q_" + i;
      var userAnswer = params[key] || "ไม่ได้ตอบ";
      answersRow.push(userAnswer);
      if (userAnswer && answerKeys[key] && String(userAnswer).trim() === String(answerKeys[key]).trim()) {
        score++;
      }
    }

    var preScore = null;
    var diffScore = null;
    var gainPercent = null;

    if (SPREADSHEET_ID && SPREADSHEET_ID !== "ใส่_ID_ของ_GOOGLE_SHEETS_ตรงนี้") {
      var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      var responseSheet = ss.getSheetByName("Responses");
      
      // สร้างชีตหากยังไม่มี
      if (!responseSheet) {
        responseSheet = ss.insertSheet("Responses");
        var headers = ["Timestamp", "Student ID", "ชื่อ-นามสกุล", "ห้อง", "รอบการสอบ", "คะแนน", "คะแนนเต็ม", "คะแนนก่อนเรียน", "พัฒนาการ (+/-)", "ร้อยละพัฒนาการ (%)"];
        for (var h = 1; h <= totalQuestions; h++) {
          headers.push("ข้อ " + h);
        }
        responseSheet.appendRow(headers);
        responseSheet.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#e2e8f0");
      }

      // หากเป็นรอบ Post-Test ให้ค้นหาคะแนนรอบ Pre-Test ในชีตเพื่อคำนวณพัฒนาการ
      if (examMode === "post") {
        var lastRow = responseSheet.getLastRow();
        if (lastRow > 1) {
          var allData = responseSheet.getRange(2, 1, lastRow - 1, 7).getValues();
          for (var r = 0; r < allData.length; r++) {
            var rId = String(allData[r][1]).trim();
            var rMode = String(allData[r][4]).trim();
            if (rId === studentId && rMode.indexOf("Pre") !== -1) {
              preScore = Number(allData[r][5]);
              diffScore = score - preScore;
              var maxGain = totalQuestions - preScore;
              gainPercent = maxGain > 0 ? Math.round((diffScore / maxGain) * 100) : 100;
              break;
            }
          }
        }
      }

      var rowData = [
        timestamp,
        studentId,
        studentName,
        studentRoom,
        modeLabel,
        score,
        totalQuestions,
        preScore !== null ? preScore : "",
        diffScore !== null ? diffScore : "",
        gainPercent !== null ? gainPercent : ""
      ];
      rowData = rowData.concat(answersRow);
      responseSheet.appendRow(rowData);
    }

    return {
      success: true,
      score: score,
      total: totalQuestions,
      examMode: examMode,
      preScore: preScore,
      diffScore: diffScore,
      gainPercent: gainPercent,
      studentName: studentName,
      studentRoom: studentRoom
    };
  } catch (error) {
    return { success: false, message: error.toString() };
  }
}

// 4. บันทึกพฤติกรรมหลุดโฟกัส / ต้องสงสัย
function logSuspiciousBehavior(params) {
  try {
    if (SPREADSHEET_ID && SPREADSHEET_ID !== "ใส่_ID_ของ_GOOGLE_SHEETS_ตรงนี้") {
      var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
      var logSheet = ss.getSheetByName("Cheat_Logs");
      if (!logSheet) {
        logSheet = ss.insertSheet("Cheat_Logs");
        logSheet.appendRow(["วัน-เวลา", "หน่วยที่สอบ/โหมด", "รหัสประจำตัว", "ห้อง", "ชื่อ-นามสกุล", "พฤติกรรมที่ตรวจพบ", "จำนวนครั้งสะสม"]);
        logSheet.getRange(1, 1, 1, 7).setFontWeight("bold").setBackground("#fee2e2");
      }
      logSheet.appendRow([
        new Date(),
        "แบบทดสอบ: ระบบ Internet of Things (IoT) (" + (params.examMode === "post" ? "หลังเรียน" : "ก่อนเรียน") + ")",
        params.studentId || "ไม่ระบุ",
        params.studentRoom || "ไม่ระบุ",
        params.studentName || "ไม่ระบุ",
        params.actionType || "สลับหน้าจอ/เปิดแอปอื่น",
        params.count || 1
      ]);
    }
    return { success: true };
  } catch (e) {
    return { success: false, error: e.toString() };
  }
}

// 5. ฟังก์ชันรับคำตอบตอนกดส่งฟอร์มผ่าน POST Method
function doPost(e) {
  try {
    var contents = e.postData ? e.postData.contents : "";
    var data = contents ? JSON.parse(contents) : (e.parameter || {});

    if (data.action === "checkStudent") {
      var check = checkStudentSubmitted(data.studentId, data.examMode);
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
