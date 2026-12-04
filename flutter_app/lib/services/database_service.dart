import 'dart:convert';
import 'package:path/path.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:sqflite/sqflite.dart';
import '../models/dhikr_models.dart';

class DatabaseService {
  static final DatabaseService instance = DatabaseService._();
  DatabaseService._();

  Database? _db;

  Future<Database> get database async {
    if (_db != null) return _db!;
    final dbPath = await getDatabasesPath();
    final path = join(dbPath, 'dhikri_local.db');
    _db = await openDatabase(
      path,
      version: 2,
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE favorites (
            dhikr_id TEXT PRIMARY KEY
          )
        ''');
        await db.execute('''
          CREATE TABLE daily_stats (
            date_key TEXT PRIMARY KEY,
            dhikr_count INTEGER NOT NULL DEFAULT 0,
            tasbih_count INTEGER NOT NULL DEFAULT 0
          )
        ''');
        await db.execute('''
          CREATE TABLE daily_schedules (
            id TEXT PRIMARY KEY,
            label TEXT NOT NULL,
            time TEXT NOT NULL,
            category_id TEXT NOT NULL,
            enabled INTEGER NOT NULL DEFAULT 1
          )
        ''');
        await db.execute('''
          CREATE TABLE recent_notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            dhikr_id TEXT NOT NULL,
            sent_at INTEGER NOT NULL
          )
        ''');
        await db.execute('''
          CREATE TABLE custom_adhkar (
            id TEXT PRIMARY KEY,
            category_id TEXT NOT NULL,
            title TEXT NOT NULL,
            text TEXT NOT NULL,
            repeat_count INTEGER NOT NULL DEFAULT 1,
            source TEXT NOT NULL,
            created_at INTEGER NOT NULL
          )
        ''');

        await db.insert('daily_schedules', {
          'id': 'sched_morning',
          'label': 'موعد أذكار الصباح',
          'time': '05:30',
          'category_id': 'morning',
          'enabled': 1,
        });
        await db.insert('daily_schedules', {
          'id': 'sched_evening',
          'label': 'موعد أذكار المساء',
          'time': '17:00',
          'category_id': 'evening',
          'enabled': 1,
        });
        await db.insert('daily_schedules', {
          'id': 'sched_sleep',
          'label': 'موعد أذكار النوم',
          'time': '22:00',
          'category_id': 'sleep',
          'enabled': 1,
        });
      },
      onUpgrade: (db, oldVersion, newVersion) async {
        if (oldVersion < 2) {
          await db.execute('''
            CREATE TABLE IF NOT EXISTS custom_adhkar (
              id TEXT PRIMARY KEY,
              category_id TEXT NOT NULL,
              title TEXT NOT NULL,
              text TEXT NOT NULL,
              repeat_count INTEGER NOT NULL DEFAULT 1,
              source TEXT NOT NULL,
              created_at INTEGER NOT NULL
            )
          ''');
        }
      },
    );
    return _db!;
  }

  static String todayKey() {
    final now = DateTime.now();
    return '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  Future<DhikriSettings> loadSettings() async {
    final prefs = await SharedPreferences.getInstance();
    final catsJson = prefs.getString('allowed_categories');
    final categories = catsJson != null
        ? List<String>.from(jsonDecode(catsJson) as List)
        : const ['general', 'morning', 'evening', 'after_prayer'];

    return DhikriSettings(
      isDarkMode: prefs.getBool('is_dark_mode') ?? false,
      fontSize: prefs.getDouble('font_size') ?? 20.0,
      notificationsEnabled: prefs.getBool('notifications_enabled') ?? true,
      intervalMinutes: prefs.getInt('interval_minutes') ?? 30,
      activeStartTime: prefs.getString('active_start_time') ?? '05:00',
      activeEndTime: prefs.getString('active_end_time') ?? '22:30',
      quietStartTime: prefs.getString('quiet_start_time') ?? '23:00',
      quietEndTime: prefs.getString('quiet_end_time') ?? '04:30',
      soundEnabled: prefs.getBool('sound_enabled') ?? true,
      allowedCategories: categories,
    );
  }

  Future<void> saveSettings(DhikriSettings s) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('is_dark_mode', s.isDarkMode);
    await prefs.setDouble('font_size', s.fontSize);
    await prefs.setBool('notifications_enabled', s.notificationsEnabled);
    await prefs.setInt('interval_minutes', s.intervalMinutes);
    await prefs.setString('active_start_time', s.activeStartTime);
    await prefs.setString('active_end_time', s.activeEndTime);
    await prefs.setString('quiet_start_time', s.quietStartTime);
    await prefs.setString('quiet_end_time', s.quietEndTime);
    await prefs.setBool('sound_enabled', s.soundEnabled);
    await prefs.setString('allowed_categories', jsonEncode(s.allowedCategories));
  }

  Future<Set<String>> getFavorites() async {
    final db = await database;
    final rows = await db.query('favorites');
    return rows.map((r) => r['dhikr_id'] as String).toSet();
  }

  Future<void> toggleFavorite(String dhikrId) async {
    final db = await database;
    final existing = await db.query('favorites', where: 'dhikr_id = ?', whereArgs: [dhikrId]);
    if (existing.isEmpty) {
      await db.insert('favorites', {'dhikr_id': dhikrId});
    } else {
      await db.delete('favorites', where: 'dhikr_id = ?', whereArgs: [dhikrId]);
    }
  }

  Future<void> incrementTodayDhikr() async {
    final db = await database;
    final key = todayKey();
    await db.rawInsert('''
      INSERT INTO daily_stats (date_key, dhikr_count, tasbih_count)
      VALUES (?, 1, 0)
      ON CONFLICT(date_key) DO UPDATE SET dhikr_count = dhikr_count + 1
    ''', [key]);
  }

  Future<void> incrementTodayTasbih() async {
    final db = await database;
    final key = todayKey();
    await db.rawInsert('''
      INSERT INTO daily_stats (date_key, dhikr_count, tasbih_count)
      VALUES (?, 0, 1)
      ON CONFLICT(date_key) DO UPDATE SET tasbih_count = tasbih_count + 1
    ''', [key]);

    final prefs = await SharedPreferences.getInstance();
    final session = prefs.getInt('tasbih_session') ?? 0;
    final lifetime = prefs.getInt('tasbih_lifetime') ?? 0;
    await prefs.setInt('tasbih_session', session + 1);
    await prefs.setInt('tasbih_lifetime', lifetime + 1);
  }

  Future<Map<String, int>> getTasbihState() async {
    final prefs = await SharedPreferences.getInstance();
    return {
      'session': prefs.getInt('tasbih_session') ?? 0,
      'lifetime': prefs.getInt('tasbih_lifetime') ?? 0,
      'goal': prefs.getInt('tasbih_goal') ?? 33,
      'presetIndex': prefs.getInt('tasbih_preset_index') ?? 0,
    };
  }

  Future<void> resetTasbihSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt('tasbih_session', 0);
  }

  Future<void> setTasbihGoal(int goal) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt('tasbih_goal', goal);
  }

  Future<void> setTasbihPresetIndex(int idx) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt('tasbih_preset_index', idx);
  }

  Future<Map<String, int>> getTodayStats() async {
    final db = await database;
    final rows = await db.query('daily_stats', where: 'date_key = ?', whereArgs: [todayKey()]);
    if (rows.isEmpty) return {'dhikr': 0, 'tasbih': 0};
    return {
      'dhikr': rows.first['dhikr_count'] as int,
      'tasbih': rows.first['tasbih_count'] as int,
    };
  }

  Future<List<Map<String, dynamic>>> getLast7DaysStats() async {
    final db = await database;
    return db.query('daily_stats', orderBy: 'date_key DESC', limit: 7);
  }

  Future<void> resetAllStats() async {
    final db = await database;
    await db.delete('daily_stats');
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt('tasbih_session', 0);
    await prefs.setInt('tasbih_lifetime', 0);
  }

  Future<List<DailyScheduleSlot>> getSchedules() async {
    final db = await database;
    final rows = await db.query('daily_schedules');
    return rows.map(DailyScheduleSlot.fromMap).toList();
  }

  Future<void> saveSchedule(DailyScheduleSlot slot) async {
    final db = await database;
    await db.insert(
      'daily_schedules',
      slot.toMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<void> deleteSchedule(String id) async {
    final db = await database;
    await db.delete('daily_schedules', where: 'id = ?', whereArgs: [id]);
  }

  Future<List<String>> getRecentNotifiedIds() async {
    final db = await database;
    final rows = await db.query('recent_notifications', orderBy: 'id DESC', limit: 10);
    return rows.map((r) => r['dhikr_id'] as String).toList();
  }

  Future<void> recordNotifiedId(String dhikrId) async {
    final db = await database;
    await db.insert('recent_notifications', {
      'dhikr_id': dhikrId,
      'sent_at': DateTime.now().millisecondsSinceEpoch,
    });
  }

  Future<List<DhikrItem>> getCustomAdhkar() async {
    final db = await database;
    final rows = await db.query('custom_adhkar', orderBy: 'created_at DESC');
    return rows
        .map((r) => DhikrItem(
              id: r['id'] as String,
              categoryId: r['category_id'] as String,
              title: r['title'] as String,
              text: r['text'] as String,
              repeat: r['repeat_count'] as int,
              source: r['source'] as String,
              isShortForNotification: (r['text'] as String).length <= 160,
              isCustom: true,
            ))
        .toList();
  }

  Future<void> insertCustomDhikr(DhikrItem item) async {
    final db = await database;
    await db.insert(
      'custom_adhkar',
      {
        'id': item.id,
        'category_id': item.categoryId,
        'title': item.title,
        'text': item.text,
        'repeat_count': item.repeat,
        'source': item.source,
        'created_at': DateTime.now().millisecondsSinceEpoch,
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<void> deleteCustomDhikr(String id) async {
    final db = await database;
    await db.delete('custom_adhkar', where: 'id = ?', whereArgs: [id]);
  }
}
