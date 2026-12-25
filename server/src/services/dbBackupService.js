const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const db = require('../config/db');
const { logAction } = require('../utils/auditLogger');

const SQLITE_HEADER = Buffer.from('SQLite format 3\0', 'ascii');
const REQUIRED_TABLES = [
  'faculties',
  'users',
  'surveys',
  'questions',
  'survey_responses',
  'answers'
];
const TABLES_INSERT_ORDER = [
  'faculties',
  'users',
  'surveys',
  'survey_targets',
  'questions',
  'question_options',
  'survey_responses',
  'answers',
  'audit_logs',
  'email_reminders',
  'job_runs',
  'system_errors'
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function escapeSqlPath(filePath) {
  return String(filePath).replace(/'/g, "''");
}

function safeUnlink(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (_) {
    // Bỏ qua lỗi dọn file tạm
  }
}

function buildBackupFilename() {
  const now = new Date();
  const stamp =
    `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}_` +
    `${pad2(now.getHours())}${pad2(now.getMinutes())}`;
  return `dlu_survey_backup_${stamp}.db`;
}

function getTableColumns(schemaName, tableName) {
  const rows = db.query(`PRAGMA ${schemaName}.table_info("${tableName}")`);
  return rows.map((r) => r.name);
}

class DbBackupService {
  /**
   * Xuất ảnh chụp nhất quán (consistent snapshot) của CSDL SQLite hiện tại qua VACUUM INTO
   */
  createBackupBuffer() {
    const tmpPath = path.join(
      os.tmpdir(),
      `dlu_backup_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.db`
    );

    try {
      db.exec(`VACUUM INTO '${escapeSqlPath(tmpPath)}';`);
      const buffer = fs.readFileSync(tmpPath);
      return {
        buffer,
        filename: buildBackupFilename()
      };
    } finally {
      safeUnlink(tmpPath);
    }
  }

  /**
   * Khôi phục toàn bộ CSDL SQLite từ file .db tải lên trong 1 transaction nguyên tử
   */
  restoreFromBuffer(buffer, actorUser = null) {
    if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 16) {
      throw { statusCode: 400, message: 'File không phải cơ sở dữ liệu SQLite (.db) hợp lệ.' };
    }
    if (!buffer.subarray(0, 16).equals(SQLITE_HEADER)) {
      throw { statusCode: 400, message: 'File không phải cơ sở dữ liệu SQLite (.db) hợp lệ.' };
    }

    const tmpPath = path.join(
      os.tmpdir(),
      `dlu_restore_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.db`
    );

    let attached = false;
    try {
      fs.writeFileSync(tmpPath, buffer);
      db.exec('PRAGMA foreign_keys = OFF;');
      db.exec(`ATTACH DATABASE '${escapeSqlPath(tmpPath)}' AS restore_src;`);
      attached = true;

      let srcTables;
      try {
        srcTables = new Set(
          db.query("SELECT name FROM restore_src.sqlite_master WHERE type = 'table'").map((r) => r.name)
        );
      } catch (_) {
        throw { statusCode: 400, message: 'Không thể đọc cấu trúc file SQLite (.db). File có thể bị hỏng.' };
      }

      const missingTables = REQUIRED_TABLES.filter((tbl) => !srcTables.has(tbl));
      if (missingTables.length > 0) {
        throw {
          statusCode: 400,
          message: `File sao lưu thiếu các bảng bắt buộc: ${missingTables.join(', ')}.`
        };
      }

      const activeAdminRow = db.get(
        "SELECT COUNT(*) as cnt FROM restore_src.users WHERE role = 'ADMIN' AND is_active = 1"
      );
      if (!activeAdminRow || Number(activeAdminRow.cnt) < 1) {
        throw {
          statusCode: 400,
          message: 'File sao lưu không có tài khoản Quản trị viên (ADMIN) đang hoạt động nào.'
        };
      }

      const mainTables = new Set(
        db.query("SELECT name FROM main.sqlite_master WHERE type = 'table'").map((r) => r.name)
      );

      db.transaction((tx) => {
        // Xóa dữ liệu cũ theo thứ tự phụ thuộc ngược
        for (const tbl of [...TABLES_INSERT_ORDER].reverse()) {
          if (mainTables.has(tbl)) {
            tx.exec(`DELETE FROM main."${tbl}";`);
          }
        }

        // Chép dữ liệu từ file sao lưu theo thứ tự bảng cha -> con
        for (const tbl of TABLES_INSERT_ORDER) {
          if (!mainTables.has(tbl) || !srcTables.has(tbl)) continue;
          const mainCols = getTableColumns('main', tbl);
          const srcColsSet = new Set(getTableColumns('restore_src', tbl));
          const commonCols = mainCols.filter((c) => srcColsSet.has(c));
          if (commonCols.length === 0) continue;

          const colList = commonCols.map((c) => `"${c}"`).join(', ');
          tx.exec(`INSERT INTO main."${tbl}" (${colList}) SELECT ${colList} FROM restore_src."${tbl}";`);
        }

        // Đồng bộ bộ đếm autoincrement nếu tồn tại sqlite_sequence ở cả 2 DB
        if (mainTables.has('sqlite_sequence') && srcTables.has('sqlite_sequence')) {
          tx.exec('DELETE FROM main.sqlite_sequence;');
          tx.exec('INSERT INTO main.sqlite_sequence (name, seq) SELECT name, seq FROM restore_src.sqlite_sequence;');
        }
      });
    } finally {
      if (attached) {
        try {
          db.exec('DETACH DATABASE restore_src;');
        } catch (_) {
          // Bỏ qua nếu đã detach
        }
      }
      try {
        db.exec('PRAGMA foreign_keys = ON;');
      } catch (_) {
        // Bỏ qua
      }
      safeUnlink(tmpPath);
    }

    const usersCount = Number(db.get('SELECT COUNT(*) as cnt FROM users')?.cnt || 0);
    const studentsCount = Number(db.get("SELECT COUNT(*) as cnt FROM users WHERE role = 'STUDENT'")?.cnt || 0);
    const surveysCount = Number(db.get('SELECT COUNT(*) as cnt FROM surveys')?.cnt || 0);
    const responsesCount = Number(db.get('SELECT COUNT(*) as cnt FROM survey_responses')?.cnt || 0);

    logAction(
      actorUser?.id || null,
      'RESTORE_DATABASE',
      'SYSTEM',
      null,
      `Khôi phục CSDL SQLite từ file sao lưu: ${usersCount} người dùng (${studentsCount} SV), ${surveysCount} khảo sát, ${responsesCount} phản hồi`
    );

    return {
      users: usersCount,
      students: studentsCount,
      surveys: surveysCount,
      responses: responsesCount
    };
  }
}

module.exports = new DbBackupService();
