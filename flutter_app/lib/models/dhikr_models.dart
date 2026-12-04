class DhikrCategory {
  final String id;
  final String title;
  final String subtitle;

  const DhikrCategory({
    required this.id,
    required this.title,
    required this.subtitle,
  });
}

class DhikrItem {
  final String id;
  final String categoryId;
  final String title;
  final String text;
  final int repeat;
  final String source;
  final String? benefit;
  final bool isShortForNotification;
  final bool isCustom;

  const DhikrItem({
    required this.id,
    required this.categoryId,
    required this.title,
    required this.text,
    required this.repeat,
    required this.source,
    this.benefit,
    this.isShortForNotification = false,
    this.isCustom = false,
  });
}

class DailyScheduleSlot {
  final String id;
  final String label;
  final String time; // HH:mm
  final String categoryId;
  final bool enabled;

  const DailyScheduleSlot({
    required this.id,
    required this.label,
    required this.time,
    required this.categoryId,
    required this.enabled,
  });

  DailyScheduleSlot copyWith({
    String? label,
    String? time,
    String? categoryId,
    bool? enabled,
  }) {
    return DailyScheduleSlot(
      id: id,
      label: label ?? this.label,
      time: time ?? this.time,
      categoryId: categoryId ?? this.categoryId,
      enabled: enabled ?? this.enabled,
    );
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'label': label,
        'time': time,
        'category_id': categoryId,
        'enabled': enabled ? 1 : 0,
      };

  factory DailyScheduleSlot.fromMap(Map<String, dynamic> map) => DailyScheduleSlot(
        id: map['id'] as String,
        label: map['label'] as String,
        time: map['time'] as String,
        categoryId: map['category_id'] as String,
        enabled: (map['enabled'] as int) == 1,
      );
}

class DhikriSettings {
  final bool isDarkMode;
  final double fontSize;
  final bool notificationsEnabled;
  final int intervalMinutes;
  final String activeStartTime;
  final String activeEndTime;
  final String quietStartTime;
  final String quietEndTime;
  final bool soundEnabled;
  final List<String> allowedCategories;

  const DhikriSettings({
    this.isDarkMode = false,
    this.fontSize = 20.0,
    this.notificationsEnabled = true,
    this.intervalMinutes = 30,
    this.activeStartTime = '05:00',
    this.activeEndTime = '22:30',
    this.quietStartTime = '23:00',
    this.quietEndTime = '04:30',
    this.soundEnabled = true,
    this.allowedCategories = const ['general', 'morning', 'evening', 'after_prayer'],
  });

  DhikriSettings copyWith({
    bool? isDarkMode,
    double? fontSize,
    bool? notificationsEnabled,
    int? intervalMinutes,
    String? activeStartTime,
    String? activeEndTime,
    String? quietStartTime,
    String? quietEndTime,
    bool? soundEnabled,
    List<String>? allowedCategories,
  }) {
    return DhikriSettings(
      isDarkMode: isDarkMode ?? this.isDarkMode,
      fontSize: fontSize ?? this.fontSize,
      notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
      intervalMinutes: intervalMinutes ?? this.intervalMinutes,
      activeStartTime: activeStartTime ?? this.activeStartTime,
      activeEndTime: activeEndTime ?? this.activeEndTime,
      quietStartTime: quietStartTime ?? this.quietStartTime,
      quietEndTime: quietEndTime ?? this.quietEndTime,
      soundEnabled: soundEnabled ?? this.soundEnabled,
      allowedCategories: allowedCategories ?? this.allowedCategories,
    );
  }
}
