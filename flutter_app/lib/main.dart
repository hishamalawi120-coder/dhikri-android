import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:hijri/hijri_calendar.dart';
import 'package:share_plus/share_plus.dart';
import 'data/adhkar_seed.dart';
import 'models/dhikr_models.dart';
import 'services/database_service.dart';
import 'services/notification_service.dart';
import 'theme/app_theme.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await NotificationService.instance.init();
  final settings = await DatabaseService.instance.loadSettings();
  await NotificationService.instance.rescheduleAll(settings);
  runApp(DhikriApp(initialSettings: settings));
}

class DhikriApp extends StatefulWidget {
  final DhikriSettings initialSettings;
  const DhikriApp({super.key, required this.initialSettings});

  @override
  State<DhikriApp> createState() => _DhikriAppState();
}

class _DhikriAppState extends State<DhikriApp> {
  late DhikriSettings _settings;
  int _currentTab = 0;
  String _selectedCategory = 'morning';
  String _searchQuery = '';
  Set<String> _favorites = {};
  Map<String, int> _todayStats = {'dhikr': 0, 'tasbih': 0};
  Map<String, int> _tasbihState = {'session': 0, 'lifetime': 0, 'goal': 33, 'presetIndex': 0};
  List<DailyScheduleSlot> _schedules = [];
  List<Map<String, dynamic>> _weeklyStats = [];
  List<DhikrItem> _customAdhkar = [];
  final Map<String, int> _dhikrTapProgress = {};
  final GlobalKey<NavigatorState> _navKey = GlobalKey<NavigatorState>();

  @override
  void initState() {
    super.initState();
    _settings = widget.initialSettings;
    _loadAllData();
    NotificationService.instance.requestPermissions();

    NotificationService.instance.onSelectDhikr = _handleOpenDhikrById;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      final initialId = NotificationService.instance.consumeInitialLaunchDhikrId();
      if (initialId != null) {
        _handleOpenDhikrById(initialId);
      }
    });
  }

  void _handleOpenDhikrById(String dhikrId) {
    final allItems = [..._customAdhkar, ...kAdhkarItems];
    final item = allItems.firstWhere(
      (d) => d.id == dhikrId,
      orElse: () => kAdhkarItems.first,
    );
    _openDhikrDialog(item);
  }

  Future<void> _loadAllData() async {
    final favs = await DatabaseService.instance.getFavorites();
    final today = await DatabaseService.instance.getTodayStats();
    final tasbih = await DatabaseService.instance.getTasbihState();
    final schedules = await DatabaseService.instance.getSchedules();
    final weekly = await DatabaseService.instance.getLast7DaysStats();
    final customItems = await DatabaseService.instance.getCustomAdhkar();
    if (!mounted) return;
    setState(() {
      _favorites = favs;
      _todayStats = today;
      _tasbihState = tasbih;
      _schedules = schedules;
      _weeklyStats = weekly;
      _customAdhkar = customItems;
    });
  }

  Future<void> _updateSettings(DhikriSettings updated) async {
    setState(() => _settings = updated);
    await DatabaseService.instance.saveSettings(updated);
    await NotificationService.instance.rescheduleAll(updated);
  }

  Future<String?> _pickTimeHHMM(String initialHHMM) async {
    final parts = initialHHMM.split(':');
    final initial = TimeOfDay(
      hour: int.tryParse(parts[0]) ?? 8,
      minute: int.tryParse(parts[1]) ?? 0,
    );
    final ctx = _navKey.currentContext ?? context;
    final picked = await showTimePicker(context: ctx, initialTime: initial);
    if (picked == null) return null;
    final h = picked.hour.toString().padLeft(2, '0');
    final m = picked.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }

  void _openDhikrDialog(DhikrItem item) {
    final ctx = _navKey.currentContext;
    if (ctx == null) return;
    showDialog(
      context: ctx,
      builder: (context) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: Text(item.title),
          content: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  item.text,
                  style: TextStyle(fontSize: _settings.fontSize, height: 1.9),
                ),
                const SizedBox(height: 12),
                Text(
                  'المصدر: ${item.source}',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
                if (item.benefit != null) ...[
                  const SizedBox(height: 6),
                  Text(
                    'الفضل: ${item.benefit}',
                    style: TextStyle(
                      fontSize: 12,
                      color: AppTheme.goldAccent,
                    ),
                  ),
                ],
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Share.share('${item.text}\nالمصدر: ${item.source}'),
              child: const Text('مشاركة'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('إغلاق'),
            ),
            FilledButton(
              onPressed: () async {
                await DatabaseService.instance.incrementTodayDhikr();
                await _loadAllData();
                if (context.mounted) Navigator.pop(context);
              },
              child: const Text('تمت القراءة'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openAddDhikrDialog() async {
    final ctx = _navKey.currentContext ?? context;
    final titleController = TextEditingController();
    final textController = TextEditingController();
    final repeatController = TextEditingController(text: '1');
    final sourceController = TextEditingController();
    var selectedCat = kAdhkarCategories.any((c) => c.id == _selectedCategory)
        ? _selectedCategory
        : 'general';
    String? errorMsg;

    await showDialog<void>(
      context: ctx,
      builder: (dialogCtx) => StatefulBuilder(
        builder: (dialogCtx, setDialogState) => Directionality(
          textDirection: TextDirection.rtl,
          child: AlertDialog(
            title: const Text('إضافة ذكر جديد'),
            content: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextField(
                    controller: titleController,
                    decoration: const InputDecoration(
                      labelText: 'عنوان الذكر (اختياري)',
                      hintText: 'مثال: دعاء قضاء الحاجة',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: textController,
                    maxLines: 3,
                    decoration: InputDecoration(
                      labelText: 'نص الذكر *',
                      hintText: 'اكتب الذكر أو الدعاء هنا...',
                      border: const OutlineInputBorder(),
                      errorText: errorMsg,
                    ),
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    value: selectedCat,
                    decoration: const InputDecoration(
                      labelText: 'التصنيف',
                      border: OutlineInputBorder(),
                    ),
                    items: kAdhkarCategories
                        .map((c) => DropdownMenuItem(value: c.id, child: Text(c.title)))
                        .toList(),
                    onChanged: (val) {
                      if (val != null) {
                        setDialogState(() => selectedCat = val);
                      }
                    },
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: repeatController,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'عدد مرات التكرار',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: sourceController,
                    decoration: const InputDecoration(
                      labelText: 'المصدر أو ملاحظة (اختياري)',
                      hintText: 'مثال: ذكر مضاف شخصياً',
                      border: OutlineInputBorder(),
                    ),
                  ),
                ],
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(dialogCtx),
                child: const Text('إلغاء'),
              ),
              FilledButton.icon(
                icon: const Icon(Icons.add),
                label: const Text('إضافة الذكر'),
                onPressed: () async {
                  final text = textController.text.trim();
                  if (text.isEmpty) {
                    setDialogState(() => errorMsg = 'يرجى كتابة نص الذكر أولاً');
                    return;
                  }
                  final title = titleController.text.trim().isEmpty
                      ? 'ذكر مضاف'
                      : titleController.text.trim();
                  final source = sourceController.text.trim().isEmpty
                      ? 'مضاف من المستخدم'
                      : sourceController.text.trim();
                  final repeat = (int.tryParse(repeatController.text.trim()) ?? 1).clamp(1, 1000);

                  final newItem = DhikrItem(
                    id: 'custom_${DateTime.now().millisecondsSinceEpoch}',
                    categoryId: selectedCat,
                    title: title,
                    text: text,
                    repeat: repeat,
                    source: source,
                    isShortForNotification: text.length <= 160,
                    isCustom: true,
                  );

                  await DatabaseService.instance.insertCustomDhikr(newItem);
                  await _loadAllData();
                  if (mounted && _currentTab == 1) {
                    setState(() {
                      _selectedCategory = selectedCat;
                      _searchQuery = '';
                    });
                  }
                  if (dialogCtx.mounted) {
                    Navigator.pop(dialogCtx);
                  }
                  if (ctx.mounted) {
                    ScaffoldMessenger.of(ctx).showSnackBar(
                      const SnackBar(content: Text('تمت إضافة الذكر وظهوره على الشاشة')),
                    );
                  }
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _deleteCustomDhikr(String id) async {
    await DatabaseService.instance.deleteCustomDhikr(id);
    await _loadAllData();
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      navigatorKey: _navKey,
      debugShowCheckedModeBanner: false,
      title: 'ذِكري – Dhikri',
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: AppTheme.lightTheme(),
      darkTheme: AppTheme.darkTheme(),
      themeMode: _settings.isDarkMode ? ThemeMode.dark : ThemeMode.light,
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(
          appBar: AppBar(
            title: const Text('ذِكري', style: TextStyle(fontWeight: FontWeight.bold)),
            actions: [
              IconButton(
                icon: Icon(_settings.isDarkMode ? Icons.light_mode : Icons.dark_mode),
                onPressed: () => _updateSettings(
                  _settings.copyWith(isDarkMode: !_settings.isDarkMode),
                ),
              ),
            ],
          ),
          body: IndexedStack(
            index: _currentTab,
            children: [
              _buildHomeTab(),
              _buildLibraryTab(),
              _buildTasbihTab(),
              _buildStatsTab(),
              _buildSettingsTab(),
            ],
          ),
          bottomNavigationBar: NavigationBar(
            selectedIndex: _currentTab,
            onDestinationSelected: (idx) => setState(() => _currentTab = idx),
            destinations: const [
              NavigationDestination(icon: Icon(Icons.home_outlined), label: 'الرئيسية'),
              NavigationDestination(icon: Icon(Icons.menu_book_outlined), label: 'الأذكار'),
              NavigationDestination(icon: Icon(Icons.radio_button_checked), label: 'المسبحة'),
              NavigationDestination(icon: Icon(Icons.bar_chart_outlined), label: 'إنجازي'),
              NavigationDestination(icon: Icon(Icons.settings_outlined), label: 'الإعدادات'),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHomeTab() {
    HijriCalendar.setLocal('ar');
    final hijri = HijriCalendar.now();
    final now = DateTime.now();
    final dailyDhikr = kAdhkarItems[now.day % kAdhkarItems.length];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${hijri.toFormat("dd MMMM yyyy")} هـ  ·  ${now.day}/${now.month}/${now.year} م',
                    style: const TextStyle(color: AppTheme.goldAccent, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'طاب يومك بذكر الله',
                    style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            FilledButton.icon(
              icon: const Icon(Icons.add),
              label: const Text('إضافة ذكر'),
              onPressed: _openAddDhikrDialog,
            ),
          ],
        ),
        const SizedBox(height: 16),
        Card(
          color: AppTheme.emeraldPrimary,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'الذكر اليومي المميز · ${dailyDhikr.title}',
                  style: const TextStyle(color: AppTheme.goldAccent, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 12),
                Text(
                  dailyDhikr.text,
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: _settings.fontSize,
                    height: 1.9,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  'المصدر: ${dailyDhikr.source}',
                  style: const TextStyle(color: Colors.white70, fontSize: 12),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('أذكار اليوم'),
                      const SizedBox(height: 6),
                      Text(
                        '${_todayStats['dhikr'] ?? 0}',
                        style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('تسبيحات اليوم'),
                      const SizedBox(height: 6),
                      Text(
                        '${_todayStats['tasbih'] ?? 0}',
                        style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            _quickShortcut('أذكار الصباح', () {
              setState(() {
                _selectedCategory = 'morning';
                _currentTab = 1;
              });
            }),
            _quickShortcut('أذكار المساء', () {
              setState(() {
                _selectedCategory = 'evening';
                _currentTab = 1;
              });
            }),
            _quickShortcut('أذكار بعد الصلاة', () {
              setState(() {
                _selectedCategory = 'after_prayer';
                _currentTab = 1;
              });
            }),
            _quickShortcut('أذكار النوم', () {
              setState(() {
                _selectedCategory = 'sleep';
                _currentTab = 1;
              });
            }),
            _quickShortcut('أذكار الاستيقاظ', () {
              setState(() {
                _selectedCategory = 'wakeup';
                _currentTab = 1;
              });
            }),
            _quickShortcut('المسبحة الإلكترونية', () => setState(() => _currentTab = 2)),
          ],
        ),
        if (_customAdhkar.isNotEmpty) ...[
          const SizedBox(height: 20),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'أذكاري المضافة (${_customAdhkar.length})',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              TextButton.icon(
                icon: const Icon(Icons.add, size: 18),
                label: const Text('إضافة ذكر'),
                onPressed: _openAddDhikrDialog,
              ),
            ],
          ),
          const SizedBox(height: 8),
          ..._customAdhkar.map(_buildDhikrCard),
        ],
      ],
    );
  }

  Widget _buildDhikrCard(DhikrItem dhikr) {
    final count = _dhikrTapProgress[dhikr.id] ?? 0;
    final isFav = _favorites.contains(dhikr.id);
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    dhikr.title,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                  ),
                ),
                IconButton(
                  icon: Icon(
                    isFav ? Icons.favorite : Icons.favorite_border,
                    color: isFav ? AppTheme.goldAccent : null,
                  ),
                  onPressed: () async {
                    await DatabaseService.instance.toggleFavorite(dhikr.id);
                    await _loadAllData();
                  },
                ),
                IconButton(
                  icon: const Icon(Icons.share_outlined),
                  onPressed: () => Share.share('${dhikr.text}\nالمصدر: ${dhikr.source}'),
                ),
                if (dhikr.isCustom)
                  IconButton(
                    icon: const Icon(Icons.delete_outline),
                    tooltip: 'حذف الذكر',
                    onPressed: () => _deleteCustomDhikr(dhikr.id),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Text(dhikr.text, style: TextStyle(fontSize: _settings.fontSize, height: 1.9)),
            const SizedBox(height: 10),
            Text('المصدر: ${dhikr.source}', style: const TextStyle(fontSize: 12)),
            if (dhikr.benefit != null) ...[
              const SizedBox(height: 4),
              Text(
                'الفضل: ${dhikr.benefit}',
                style: const TextStyle(fontSize: 12, color: AppTheme.goldAccent),
              ),
            ],
            const SizedBox(height: 12),
            FilledButton(
              onPressed: () async {
                final next = count + 1;
                setState(() => _dhikrTapProgress[dhikr.id] = next);
                if (next >= dhikr.repeat) {
                  await DatabaseService.instance.incrementTodayDhikr();
                  await _loadAllData();
                }
              },
              child: Text(
                count >= dhikr.repeat ? 'تم الإتمام ✓' : 'تسجيل ($count / ${dhikr.repeat})',
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _quickShortcut(String label, VoidCallback onTap) {
    return ActionChip(
      label: Text(label),
      onPressed: onTap,
    );
  }

  Widget _buildLibraryTab() {
    final normalized = _searchQuery.trim();
    final allItems = [..._customAdhkar, ...kAdhkarItems];
    final items = allItems.where((d) {
      if (normalized.isNotEmpty) {
        return d.title.contains(normalized) ||
            d.text.contains(normalized) ||
            d.source.contains(normalized);
      }
      if (_selectedCategory == 'favorites') {
        return _favorites.contains(d.id);
      }
      return d.categoryId == _selectedCategory;
    }).toList();

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  decoration: const InputDecoration(
                    hintText: 'ابحث في الأذكار...',
                    prefixIcon: Icon(Icons.search),
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  onChanged: (val) => setState(() => _searchQuery = val),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton.icon(
                icon: const Icon(Icons.add),
                label: const Text('إضافة ذكر'),
                onPressed: _openAddDhikrDialog,
              ),
            ],
          ),
        ),
        if (normalized.isEmpty)
          SizedBox(
            height: 54,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              itemCount: kAdhkarCategories.length + 1,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (context, idx) {
                if (idx == kAdhkarCategories.length) {
                  return ChoiceChip(
                    label: Text('المفضلة (${_favorites.length})'),
                    selected: _selectedCategory == 'favorites',
                    onSelected: (_) => setState(() => _selectedCategory = 'favorites'),
                  );
                }
                final cat = kAdhkarCategories[idx];
                return ChoiceChip(
                  label: Text(cat.title),
                  selected: cat.id == _selectedCategory,
                  onSelected: (_) => setState(() => _selectedCategory = cat.id),
                );
              },
            ),
          ),
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: items.length,
            itemBuilder: (context, idx) => _buildDhikrCard(items[idx]),
          ),
        ),
      ],
    );
  }

  Widget _buildTasbihTab() {
    final presetIdx = (_tasbihState['presetIndex'] ?? 0).clamp(0, kTasbihPresets.length - 1);
    final session = _tasbihState['session'] ?? 0;
    final goal = _tasbihState['goal'] ?? 33;

    return Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        children: [
          DropdownButtonFormField<int>(
            value: presetIdx,
            decoration: const InputDecoration(labelText: 'صيغة التسبيح'),
            items: List.generate(
              kTasbihPresets.length,
              (i) => DropdownMenuItem(value: i, child: Text(kTasbihPresets[i])),
            ),
            onChanged: (val) async {
              if (val == null) return;
              await DatabaseService.instance.setTasbihPresetIndex(val);
              await _loadAllData();
            },
          ),
          const Spacer(),
          GestureDetector(
            onTap: () async {
              await DatabaseService.instance.incrementTodayTasbih();
              await _loadAllData();
            },
            child: Container(
              width: 220,
              height: 220,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppTheme.emeraldPrimary,
                border: Border.all(color: AppTheme.goldAccent, width: 4),
              ),
              alignment: Alignment.center,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(
                    '$session',
                    style: const TextStyle(
                      fontSize: 48,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                  const Text('اضغط للتسبيح', style: TextStyle(color: AppTheme.goldAccent)),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Text('الهدف اليومي: ${_todayStats['tasbih'] ?? 0} / $goal'),
          const Spacer(),
          Wrap(
            spacing: 12,
            alignment: WrapAlignment.center,
            children: [
              OutlinedButton.icon(
                icon: const Icon(Icons.refresh),
                label: const Text('إعادة التصفير'),
                onPressed: () {
                  showDialog(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      title: const Text('تأكيد التصفير'),
                      content: const Text('هل تريد تصفير عداد الجلسة الحالية؟'),
                      actions: [
                        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
                        FilledButton(
                          onPressed: () async {
                            await DatabaseService.instance.resetTasbihSession();
                            await _loadAllData();
                            if (ctx.mounted) Navigator.pop(ctx);
                          },
                          child: const Text('تصفير'),
                        ),
                      ],
                    ),
                  );
                },
              ),
              OutlinedButton.icon(
                icon: const Icon(Icons.flag_outlined),
                label: const Text('تحديد الهدف'),
                onPressed: () {
                  final controller = TextEditingController(text: '$goal');
                  showDialog(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      title: const Text('الهدف اليومي للتسبيح'),
                      content: TextField(
                        controller: controller,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(hintText: 'مثال: 100'),
                      ),
                      actions: [
                        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
                        FilledButton(
                          onPressed: () async {
                            final parsed = int.tryParse(controller.text.trim());
                            if (parsed != null && parsed >= 1) {
                              await DatabaseService.instance.setTasbihGoal(parsed);
                              await _loadAllData();
                            }
                            if (ctx.mounted) Navigator.pop(ctx);
                          },
                          child: const Text('حفظ'),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStatsTab() {
    final allItems = [..._customAdhkar, ...kAdhkarItems];
    final favItems = allItems.where((d) => _favorites.contains(d.id)).toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: ListTile(
            title: const Text('إجمالي التسبيحات الكلي'),
            trailing: Text(
              '${_tasbihState['lifetime'] ?? 0}',
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
          ),
        ),
        const SizedBox(height: 12),
        Text(
          'سجل الأيام الأخيرة (${_weeklyStats.length})',
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        ..._weeklyStats.map((row) => ListTile(
              title: Text(row['date_key'] as String),
              subtitle: Text('الأذكار: ${row['dhikr_count']} · التسبيح: ${row['tasbih_count']}'),
            )),
        const Divider(height: 28),
        Text('المفضلة (${favItems.length})', style: const TextStyle(fontWeight: FontWeight.bold)),
        ...favItems.map((d) => Card(
              child: ListTile(
                title: Text(d.title),
                subtitle: Text(d.text, maxLines: 2, overflow: TextOverflow.ellipsis),
                onTap: () => _openDhikrDialog(d),
              ),
            )),
        const SizedBox(height: 16),
        OutlinedButton(
          onPressed: () async {
            await DatabaseService.instance.resetAllStats();
            await _loadAllData();
          },
          child: const Text('إعادة ضبط الإحصائيات'),
        ),
      ],
    );
  }

  Widget _buildSettingsTab() {
    final presetIntervals = [15, 30, 60];
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        SwitchListTile(
          title: const Text('تفعيل الإشعارات التلقائية'),
          subtitle: Text('كل ${_settings.intervalMinutes} دقيقة مع احترام وقت النوم'),
          value: _settings.notificationsEnabled,
          onChanged: (v) => _updateSettings(_settings.copyWith(notificationsEnabled: v)),
        ),
        const SizedBox(height: 8),
        const Text('فترة التكرار (دقائق)', style: TextStyle(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          children: [
            ...presetIntervals.map((mins) => ChoiceChip(
                  label: Text('كل $mins دقيقة'),
                  selected: _settings.intervalMinutes == mins,
                  onSelected: (_) => _updateSettings(_settings.copyWith(intervalMinutes: mins)),
                )),
            ActionChip(
              label: Text(
                presetIntervals.contains(_settings.intervalMinutes)
                    ? 'فترة مخصصة'
                    : 'مخصص (${_settings.intervalMinutes} د)',
              ),
              onPressed: () async {
                final controller = TextEditingController(text: '${_settings.intervalMinutes}');
                final ctx = _navKey.currentContext ?? context;
                final customMins = await showDialog<int>(
                  context: ctx,
                  builder: (dCtx) => AlertDialog(
                    title: const Text('تخصيص فترة التكرار (بالدقائق)'),
                    content: TextField(
                      controller: controller,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(hintText: 'الحد الأدنى في الخلفية 15 دقيقة'),
                    ),
                    actions: [
                      TextButton(onPressed: () => Navigator.pop(dCtx), child: const Text('إلغاء')),
                      FilledButton(
                        onPressed: () {
                          final v = int.tryParse(controller.text.trim());
                          Navigator.pop(dCtx, v);
                        },
                        child: const Text('حفظ'),
                      ),
                    ],
                  ),
                );
                if (customMins != null && customMins >= 15 && customMins <= 240) {
                  await _updateSettings(_settings.copyWith(intervalMinutes: customMins));
                }
              },
            ),
          ],
        ),
        const Divider(height: 28),
        const Text('أوقات النشاط والهدوء (عدم الإزعاج أثناء النوم)',
            style: TextStyle(fontWeight: FontWeight.bold)),
        ListTile(
          title: const Text('بداية ونهاية التنبيهات'),
          subtitle: Text('من ${_settings.activeStartTime} إلى ${_settings.activeEndTime}'),
          trailing: Wrap(
            spacing: 4,
            children: [
              TextButton(
                onPressed: () async {
                  final t = await _pickTimeHHMM(_settings.activeStartTime);
                  if (t != null) await _updateSettings(_settings.copyWith(activeStartTime: t));
                },
                child: const Text('البداية'),
              ),
              TextButton(
                onPressed: () async {
                  final t = await _pickTimeHHMM(_settings.activeEndTime);
                  if (t != null) await _updateSettings(_settings.copyWith(activeEndTime: t));
                },
                child: const Text('النهاية'),
              ),
            ],
          ),
        ),
        ListTile(
          title: const Text('أوقات الهدوء والنوم'),
          subtitle: Text('من ${_settings.quietStartTime} إلى ${_settings.quietEndTime}'),
          trailing: Wrap(
            spacing: 4,
            children: [
              TextButton(
                onPressed: () async {
                  final t = await _pickTimeHHMM(_settings.quietStartTime);
                  if (t != null) await _updateSettings(_settings.copyWith(quietStartTime: t));
                },
                child: const Text('البداية'),
              ),
              TextButton(
                onPressed: () async {
                  final t = await _pickTimeHHMM(_settings.quietEndTime);
                  if (t != null) await _updateSettings(_settings.copyWith(quietEndTime: t));
                },
                child: const Text('النهاية'),
              ),
            ],
          ),
        ),
        const Divider(height: 28),
        const Text('تصنيفات الأذكار في الإشعارات', style: TextStyle(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          children: kAdhkarCategories.map((cat) {
            final selected = _settings.allowedCategories.contains(cat.id);
            return FilterChip(
              label: Text(cat.title),
              selected: selected,
              onSelected: (isSel) {
                final next = List<String>.from(_settings.allowedCategories);
                if (isSel && !next.contains(cat.id)) {
                  next.add(cat.id);
                } else if (!isSel && next.length > 1) {
                  next.remove(cat.id);
                }
                _updateSettings(_settings.copyWith(allowedCategories: next));
              },
            );
          }).toList(),
        ),
        const Divider(height: 28),
        SwitchListTile(
          title: const Text('صوت الإشعار'),
          value: _settings.soundEnabled,
          onChanged: (v) => _updateSettings(_settings.copyWith(soundEnabled: v)),
        ),
        SwitchListTile(
          title: const Text('الوضع الليلي'),
          value: _settings.isDarkMode,
          onChanged: (v) => _updateSettings(_settings.copyWith(isDarkMode: v)),
        ),
        ListTile(
          title: Text('حجم الخط (${_settings.fontSize.toInt()})'),
          subtitle: Slider(
            min: 16,
            max: 28,
            divisions: 4,
            value: _settings.fontSize,
            onChanged: (v) => _updateSettings(_settings.copyWith(fontSize: v)),
          ),
        ),
        const SizedBox(height: 8),
        FilledButton.icon(
          icon: const Icon(Icons.notifications_active),
          label: const Text('اختبار إشعار فوري'),
          onPressed: () =>
              NotificationService.instance.dispatchScheduledPeriodicDhikr(ignoreTimeWindow: true),
        ),
        const Divider(height: 28),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('المواعيد اليومية المجدولة', style: TextStyle(fontWeight: FontWeight.bold)),
            TextButton.icon(
              icon: const Icon(Icons.add),
              label: const Text('إضافة موعد'),
              onPressed: () async {
                final pickedTime = await _pickTimeHHMM('13:00');
                if (pickedTime == null) return;
                final newSlot = DailyScheduleSlot(
                  id: 'sched_${DateTime.now().millisecondsSinceEpoch}',
                  label: 'تذكير بذكر الله',
                  time: pickedTime,
                  categoryId: 'general',
                  enabled: true,
                );
                await DatabaseService.instance.saveSchedule(newSlot);
                await NotificationService.instance.rescheduleAll(_settings);
                await _loadAllData();
              },
            ),
          ],
        ),
        ..._schedules.map((slot) => ListTile(
              title: Text(slot.label),
              subtitle: Text(slot.time),
              onTap: () async {
                final newTime = await _pickTimeHHMM(slot.time);
                if (newTime == null) return;
                await DatabaseService.instance.saveSchedule(slot.copyWith(time: newTime));
                await NotificationService.instance.rescheduleAll(_settings);
                await _loadAllData();
              },
              trailing: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Switch(
                    value: slot.enabled,
                    onChanged: (v) async {
                      await DatabaseService.instance.saveSchedule(slot.copyWith(enabled: v));
                      await NotificationService.instance.rescheduleAll(_settings);
                      await _loadAllData();
                    },
                  ),
                  IconButton(
                    icon: const Icon(Icons.delete_outline),
                    onPressed: () async {
                      await DatabaseService.instance.deleteSchedule(slot.id);
                      await NotificationService.instance.rescheduleAll(_settings);
                      await _loadAllData();
                    },
                  ),
                ],
              ),
            )),
      ],
    );
  }
}
