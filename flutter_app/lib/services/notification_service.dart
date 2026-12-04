import 'dart:math';
import 'package:flutter/widgets.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_timezone/flutter_timezone.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:timezone/data/latest_all.dart' as tz;
import 'package:timezone/timezone.dart' as tz;
import 'package:workmanager/workmanager.dart';
import '../data/adhkar_seed.dart';
import '../models/dhikr_models.dart';
import 'database_service.dart';

const String kPeriodicDhikrTask = 'com.dhikri.periodic_reminder';

@pragma('vm:entry-point')
void callbackDispatcher() {
  Workmanager().executeTask((task, inputData) async {
    WidgetsFlutterBinding.ensureInitialized();
    if (task == kPeriodicDhikrTask) {
      await NotificationService.instance.init(isBackground: true);
      await NotificationService.instance.dispatchScheduledPeriodicDhikr();
    }
    return Future.value(true);
  });
}

class NotificationService {
  static final NotificationService instance = NotificationService._();
  NotificationService._();

  final FlutterLocalNotificationsPlugin _plugin = FlutterLocalNotificationsPlugin();
  Function(String dhikrId)? onSelectDhikr;
  String? _initialLaunchDhikrId;

  String? consumeInitialLaunchDhikrId() {
    final id = _initialLaunchDhikrId;
    _initialLaunchDhikrId = null;
    return id;
  }

  Future<void> init({bool isBackground = false}) async {
    tz.initializeTimeZones();
    try {
      final tzName = await FlutterTimezone.getLocalTimezone();
      tz.setLocalLocation(tz.getLocation(tzName));
    } catch (_) {}

    const androidInit = AndroidInitializationSettings('@drawable/ic_notification');
    const initSettings = InitializationSettings(android: androidInit);

    await _plugin.initialize(
      initSettings,
      onDidReceiveNotificationResponse: (details) {
        final payload = details.payload;
        if (payload != null && payload.isNotEmpty) {
          onSelectDhikr?.call(payload);
        }
      },
    );

    if (!isBackground) {
      final launchDetails = await _plugin.getNotificationAppLaunchDetails();
      if (launchDetails?.didNotificationLaunchApp == true) {
        final payload = launchDetails?.notificationResponse?.payload;
        if (payload != null && payload.isNotEmpty) {
          _initialLaunchDhikrId = payload;
        }
      }
      await Workmanager().initialize(callbackDispatcher, isInDebugMode: false);
    }
  }

  Future<bool> requestPermissions() async {
    final status = await Permission.notification.request();
    await Permission.scheduleExactAlarm.request();
    return status.isGranted;
  }

  bool _isInRange(int nowMins, int startMins, int endMins) {
    if (startMins == endMins) return false;
    if (startMins < endMins) {
      return nowMins >= startMins && nowMins < endMins;
    }
    return nowMins >= startMins || nowMins < endMins;
  }

  int _parseMinutes(String hhmm) {
    final parts = hhmm.split(':');
    return int.parse(parts[0]) * 60 + int.parse(parts[1]);
  }

  bool canNotifyNow(DhikriSettings s, DateTime now) {
    if (!s.notificationsEnabled) return false;
    final mins = now.hour * 60 + now.minute;
    final quietStart = _parseMinutes(s.quietStartTime);
    final quietEnd = _parseMinutes(s.quietEndTime);
    if (_isInRange(mins, quietStart, quietEnd)) return false;

    final activeStart = _parseMinutes(s.activeStartTime);
    final activeEnd = _parseMinutes(s.activeEndTime);
    return _isInRange(mins, activeStart, activeEnd);
  }

  Future<void> rescheduleAll(DhikriSettings settings) async {
    await Workmanager().cancelAll();
    await _plugin.cancelAll();

    if (!settings.notificationsEnabled) return;

    // 1. Register background WorkManager periodic task (minimum 15 mins on Android)
    final safeMinutes = settings.intervalMinutes < 15 ? 15 : settings.intervalMinutes;
    await Workmanager().registerPeriodicTask(
      'dhikri_periodic_worker',
      kPeriodicDhikrTask,
      frequency: Duration(minutes: safeMinutes),
      existingWorkPolicy: ExistingPeriodicWorkPolicy.update,
      constraints: Constraints(requiresBatteryNotLow: false),
    );

    // 2. Schedule exact daily alarms for user-defined slots
    final schedules = await DatabaseService.instance.getSchedules();
    for (int i = 0; i < schedules.length; i++) {
      final slot = schedules[i];
      if (!slot.enabled) continue;
      final parts = slot.time.split(':');
      final hour = int.parse(parts[0]);
      final minute = int.parse(parts[1]);

      final now = tz.TZDateTime.now(tz.local);
      var scheduled = tz.TZDateTime(tz.local, now.year, now.month, now.day, hour, minute);
      if (scheduled.isBefore(now)) {
        scheduled = scheduled.add(const Duration(days: 1));
      }

      final catItems = kAdhkarItems.where((d) => d.categoryId == slot.categoryId).toList();
      final dhikr = catItems.isNotEmpty ? catItems.first : kAdhkarItems.first;

      await _plugin.zonedSchedule(
        1000 + i,
        'ذِكري — ${slot.label}',
        dhikr.text,
        scheduled,
        NotificationDetails(
          android: AndroidNotificationDetails(
            'dhikri_daily_channel',
            'تنبيهات الأذكار اليومية',
            channelDescription: 'تذكير بمواعيد أذكار الصباح والمساء والنوم',
            icon: '@drawable/ic_notification',
            importance: Importance.high,
            priority: Priority.high,
            playSound: settings.soundEnabled,
            styleInformation: BigTextStyleInformation(dhikr.text),
          ),
        ),
        androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
        uiLocalNotificationDateInterpretation:
            UILocalNotificationDateInterpretation.absoluteTime,
        matchDateTimeComponents: DateTimeComponents.time,
        payload: dhikr.id,
      );
    }
  }

  Future<void> dispatchScheduledPeriodicDhikr({bool ignoreTimeWindow = false}) async {
    final settings = await DatabaseService.instance.loadSettings();
    if (!ignoreTimeWindow && !canNotifyNow(settings, DateTime.now())) {
      return;
    }

    final recentIds = await DatabaseService.instance.getRecentNotifiedIds();
    final customItems = await DatabaseService.instance.getCustomAdhkar();
    final allItems = [...customItems, ...kAdhkarItems];
    var pool = allItems
        .where((d) => settings.allowedCategories.contains(d.categoryId))
        .toList();
    if (pool.isEmpty) pool = allItems;

    final shortPool = pool.where((d) => d.isShortForNotification || d.isCustom).toList();
    final effective = shortPool.length >= 3 ? shortPool : pool;
    final nonRecent = effective.where((d) => !recentIds.contains(d.id)).toList();
    final candidates = nonRecent.isNotEmpty ? nonRecent : effective;
    final picked = candidates[Random().nextInt(candidates.length)];

    await DatabaseService.instance.recordNotifiedId(picked.id);

    await _plugin.show(
      DateTime.now().millisecondsSinceEpoch ~/ 1000,
      'ذِكري — ${picked.title}',
      picked.text,
      NotificationDetails(
        android: AndroidNotificationDetails(
          'dhikri_periodic_channel',
          'التذكير التلقائي بالأذكار',
          channelDescription: 'إشعارات متكررة لذكر الله طوال اليوم',
          icon: '@drawable/ic_notification',
          importance: Importance.high,
          priority: Priority.high,
          playSound: settings.soundEnabled,
          styleInformation: BigTextStyleInformation(picked.text),
        ),
      ),
      payload: picked.id,
    );
  }
}
